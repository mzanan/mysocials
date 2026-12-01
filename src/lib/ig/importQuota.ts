import { randomUUID } from 'node:crypto'

import { findActiveImportJobRow, insertImportJobIfIdle } from '@/lib/db/cappedWrites'

const STALE_JOB_MS = 10 * 60 * 1000

type ClaimResult = { ok: true; jobId: string } | { ok: false; message: string }

function activeSince(): string {
  return new Date(Date.now() - STALE_JOB_MS).toISOString()
}

export async function claimImportJob(userId: string, tabId: string): Promise<ClaimResult> {
  const jobId = randomUUID()
  if (await insertImportJobIfIdle(userId, tabId, jobId, activeSince())) return { ok: true, jobId }
  return { ok: false, message: 'An Instagram import is already running. Wait for it to finish.' }
}

export async function findActiveImportJob(
  userId: string,
): Promise<{ id: string; tabId: string } | null> {
  const row = await findActiveImportJobRow(userId, activeSince())
  return row ? { id: row.id, tabId: row.tab_id } : null
}
