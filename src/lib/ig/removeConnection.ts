import { eq, inArray } from 'drizzle-orm'

import { db } from '@/lib/db'
import { ig_connections, import_jobs } from '@/lib/db/schema'

async function removeConnectionsForUsers(userIds: string[]): Promise<number> {
  if (userIds.length === 0) return 0
  await db.delete(import_jobs).where(inArray(import_jobs.user_id, userIds))
  await db.delete(ig_connections).where(inArray(ig_connections.user_id, userIds))
  return userIds.length
}

export function removeInstagramConnectionForUser(userId: string): Promise<number> {
  return removeConnectionsForUsers([userId])
}

export async function removeInstagramConnection(igUserId: string): Promise<number> {
  const rows = await db
    .select({ userId: ig_connections.user_id })
    .from(ig_connections)
    .where(eq(ig_connections.ig_user_id, igUserId))
  return removeConnectionsForUsers(rows.map((r) => r.userId))
}
