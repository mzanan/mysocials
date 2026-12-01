import { findUserIdsForInstagramUser } from '@/lib/db/crossUser'
import { ig_connections, import_jobs } from '@/lib/db/schema'
import { forUser } from '@/lib/db/scope'

async function removeConnectionsForUsers(userIds: string[]): Promise<number> {
  for (const userId of userIds) {
    await forUser(userId).transaction(async (scope) => {
      await scope.delete(import_jobs)
      await scope.delete(ig_connections)
    })
  }
  return userIds.length
}

export function removeInstagramConnectionForUser(userId: string): Promise<number> {
  return removeConnectionsForUsers([userId])
}

export async function removeInstagramConnection(igUserId: string): Promise<number> {
  return removeConnectionsForUsers(await findUserIdsForInstagramUser(igUserId))
}
