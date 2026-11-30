'use server'

import { eq } from 'drizzle-orm'

import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { requireUserId, revalidate, type Result } from './_helpers'

export async function setPublished(published: boolean): Promise<Result> {
  const uid = await requireUserId()
  await db.update(profiles).set({ published }).where(eq(profiles.user_id, uid))
  revalidate()
  return { ok: true }
}
