'use server'

import { forUser } from '@/lib/db/scope'
import { profiles } from '@/lib/db/schema'
import { requireUserId, revalidate, type Result } from './_helpers'

export async function setPublished(published: boolean): Promise<Result> {
  const uid = await requireUserId()
  await forUser(uid).update(profiles, { published })
  revalidate()
  return { ok: true }
}
