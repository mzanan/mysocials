import { sql } from 'drizzle-orm'

import { db } from './index'
import { databaseForUser, enterUserContext } from './userContext'

export type CappedImage = { id: string; kind: 'image'; url: string; poster_url: string | null }

export type CappedVideo = {
  id: string
  tab_id: string
  kind: 'video'
  r2_key: string
  url: string
  width: number | null
  height: number | null
  poster_key: string | null
  poster_url: string | null
  position: number
  created_at: string
}

type ImageRow = {
  id: string
  userId: string
  tabId: string
  key: string
  url: string
  width: number
  height: number
  position: number | null
  maxImages: number
}

type VideoRow = {
  id: string
  userId: string
  tabId: string
  clipKey: string
  url: string
  posterKey: string | null
  posterUrl: string | null
  width: number | null
  height: number | null
  maxVideos: number
}

function locked<R>(userId: string, run: (execute: typeof db.execute) => Promise<R>): Promise<R> {
  return db.transaction(async (tx) => {
    await enterUserContext(tx, userId)
    return run(tx.execute.bind(tx) as typeof db.execute)
  })
}

export function insertImageWithinCap(row: ImageRow): Promise<CappedImage | null> {
  return locked(row.userId, async (execute) => {
    const result = await execute<CappedImage>(sql`
      INSERT INTO media (id, user_id, tab_id, kind, r2_key, url, width, height, position)
      SELECT ${row.id}, ${row.userId}, ${row.tabId}, 'image', ${row.key}, ${row.url},
        ${row.width}::integer, ${row.height}::integer,
        coalesce(${row.position}::integer, (SELECT coalesce(max(position), -1) + 1 FROM media WHERE tab_id = ${row.tabId}))
      WHERE (SELECT count(*) FROM media WHERE user_id = ${row.userId} AND kind = 'image') < ${row.maxImages}
      RETURNING id, kind, url, poster_url
    `)
    return result.rows[0] ?? null
  })
}

export function insertVideoRowWithinCap(row: VideoRow): Promise<CappedVideo | null> {
  return locked(row.userId, async (execute) => {
    const result = await execute<CappedVideo>(sql`
      INSERT INTO media (id, user_id, tab_id, kind, r2_key, url, width, height, poster_key, poster_url, position)
      SELECT ${row.id}, ${row.userId}, ${row.tabId}, 'video', ${row.clipKey}, ${row.url},
        ${row.width}::integer, ${row.height}::integer, ${row.posterKey}, ${row.posterUrl},
        (SELECT coalesce(max(position), -1) + 1 FROM media WHERE tab_id = ${row.tabId})
      WHERE (SELECT count(*) FROM media WHERE user_id = ${row.userId} AND kind = 'video') < ${row.maxVideos}
      RETURNING id, tab_id, kind, r2_key, url, width, height, poster_key, poster_url, position, created_at
    `)
    return result.rows[0] ?? null
  })
}

export function insertImportJobIfIdle(
  userId: string,
  tabId: string,
  jobId: string,
  activeSince: string,
): Promise<boolean> {
  return locked(userId, async (execute) => {
    const result = await execute<{ id: string }>(sql`
      INSERT INTO import_jobs (id, user_id, tab_id, source, status)
      SELECT ${jobId}, ${userId}, ${tabId}, 'instagram', 'pending'
      WHERE NOT EXISTS (
        SELECT 1 FROM import_jobs
        WHERE user_id = ${userId}
          AND status IN ('pending', 'running', 'processing')
          AND updated_at >= ${activeSince}
      )
      RETURNING id
    `)
    return result.rows.length > 0
  })
}

export async function findActiveImportJobRow(
  userId: string,
  activeSince: string,
): Promise<{ id: string; tab_id: string } | null> {
  const result = await databaseForUser(userId).execute<{ id: string; tab_id: string }>(sql`
    SELECT id, tab_id FROM import_jobs
    WHERE user_id = ${userId}
      AND status IN ('pending', 'running', 'processing')
      AND updated_at >= ${activeSince}
    ORDER BY created_at DESC
    LIMIT 1
  `)
  return result.rows[0] ?? null
}
