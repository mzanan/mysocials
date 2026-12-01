'use server'

import { randomUUID } from 'node:crypto'

import { and, eq, inArray } from 'drizzle-orm'
import sharp from 'sharp'

import { byPosition } from '@/lib/db/order'
import { forUser } from '@/lib/db/scope'
import { media } from '@/lib/db/schema'
import { toDashMedia } from '@/lib/media/toDashMedia'
import { storage } from '@/lib/storage'
import type { DashMedia } from '@/types/dashboard'
import { assertTabOwned, positionCase, requireUserId, revalidate, type Result } from './_helpers'

export async function deleteMedia(id: string): Promise<Result> {
  const uid = await requireUserId()
  const scope = forUser(uid)
  const row = await scope.query.media.findFirst({
    where: and(eq(media.id, id), eq(media.user_id, uid)),
  })
  if (!row) return { ok: false, error: 'Not found' }
  await Promise.all(
    [row.r2_key, row.poster_key].filter(Boolean).map((k) => storage.delete(k as string)),
  )
  await scope.delete(media, eq(media.id, id))
  revalidate()
  return { ok: true }
}

export async function listTabMedia(tabId: string): Promise<DashMedia[] | null> {
  const uid = await requireUserId()
  if (!(await assertTabOwned(tabId, uid))) return null
  const rows = await forUser(uid).query.media.findMany({
    where: and(eq(media.tab_id, tabId), eq(media.user_id, uid)),
    orderBy: byPosition,
  })
  return rows.map(toDashMedia)
}

export async function clearTabMedia(tabId: string, kind: 'image' | 'video'): Promise<Result> {
  const uid = await requireUserId()
  if (!(await assertTabOwned(tabId, uid))) return { ok: false, error: 'Tab not found' }
  const scope = forUser(uid)
  const rows = await scope.query.media.findMany({
    where: and(eq(media.tab_id, tabId), eq(media.kind, kind), eq(media.user_id, uid)),
  })
  if (rows.length === 0) return { ok: true }
  await Promise.all(
    rows.flatMap((r) =>
      [r.r2_key, r.poster_key].filter(Boolean).map((k) => storage.delete(k as string)),
    ),
  )
  await scope.delete(
    media,
    and(
      eq(media.tab_id, tabId),
      inArray(
        media.id,
        rows.map((r) => r.id),
      ),
    ),
  )
  revalidate()
  return { ok: true }
}

export async function rotateMedia(
  id: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const uid = await requireUserId()
  const scope = forUser(uid)
  const row = await scope.query.media.findFirst({
    where: and(eq(media.id, id), eq(media.user_id, uid)),
  })
  if (!row) return { ok: false, error: 'Not found' }
  if (row.kind !== 'image') return { ok: false, error: 'Only photos can be rotated' }

  const { data, info } = await sharp(await storage.get(row.r2_key))
    .rotate(90)
    .webp({ quality: 72 })
    .toBuffer({ resolveWithObject: true })

  const newKey = `media/${uid}/${row.tab_id}/${randomUUID()}.webp`
  await storage.put(newKey, data, 'image/webp')
  await storage.delete(row.r2_key).catch(() => {})

  const url = storage.publicUrl(newKey)
  await scope.update(
    media,
    { r2_key: newKey, url, width: info.width, height: info.height },
    eq(media.id, id),
  )
  return { ok: true, url }
}

export async function reorderMedia(tabId: string, orderedIds: string[]): Promise<Result> {
  const uid = await requireUserId()
  if (!(await assertTabOwned(tabId, uid))) return { ok: false, error: 'Tab not found' }
  if (orderedIds.length === 0) return { ok: true }
  await forUser(uid).update(
    media,
    { position: positionCase(media.id, media.position, orderedIds) },
    and(eq(media.tab_id, tabId), inArray(media.id, orderedIds)),
  )
  revalidate()
  return { ok: true }
}
