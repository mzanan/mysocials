'use server'

import { removeInstagramConnectionForUser } from '@/lib/ig/removeConnection'
import { requireUserId, revalidate, type Result } from './_helpers'

export async function disconnectInstagram(): Promise<Result> {
  const uid = await requireUserId()
  await removeInstagramConnectionForUser(uid)
  revalidate()
  return { ok: true }
}
