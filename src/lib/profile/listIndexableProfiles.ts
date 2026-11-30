import { and, eq } from 'drizzle-orm'

import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'

export async function listIndexableProfiles() {
  return db
    .select({ username: profiles.username, updatedAt: profiles.updated_at })
    .from(profiles)
    .where(and(eq(profiles.published, true), eq(profiles.hide_from_search, false)))
}
