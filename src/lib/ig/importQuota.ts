import { randomUUID } from 'node:crypto'

import { sql } from 'drizzle-orm'

import { db } from '@/lib/db'

const STALE_JOB_MS = 10 * 60 * 1000

type ClaimResult = { ok: true; jobId: string } | { ok: false; message: string }

export async function claimImportJob(userId: string, tabId: string): Promise<ClaimResult> {
  const activeSince = new Date(Date.now() - STALE_JOB_MS).toISOString()
  const jobId = randomUUID()

  const inserted = (await db.all(sql`
    INSERT INTO import_jobs (id, user_id, tab_id, source, status)
    SELECT ${jobId}, ${userId}, ${tabId}, 'instagram', 'pending'
    WHERE NOT EXISTS (
      SELECT 1 FROM import_jobs
      WHERE user_id = ${userId}
        AND status IN ('pending', 'running', 'processing')
        AND updated_at >= ${activeSince}
    )
    RETURNING id
  `)) as { id: string }[]
  if (inserted.length > 0) return { ok: true, jobId }

  return { ok: false, message: 'An Instagram import is already running. Wait for it to finish.' }
}
