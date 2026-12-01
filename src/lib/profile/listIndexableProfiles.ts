import { and, eq } from 'drizzle-orm'

import { publishedReader } from '@/lib/db/crossUser'
import { profiles } from '@/lib/db/schema'

export async function listIndexableProfiles() {
  const rows = await publishedReader().query.profiles.findMany({
    columns: { username: true, updated_at: true },
    where: and(eq(profiles.published, true), eq(profiles.hide_from_search, false)),
  })
  return rows.map((row) => ({ username: row.username, updatedAt: row.updated_at }))
}
