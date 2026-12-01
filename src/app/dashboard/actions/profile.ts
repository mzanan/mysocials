'use server'

import { z } from 'zod'

import { forUser } from '@/lib/db/scope'
import { profiles } from '@/lib/db/schema'
import { isUsernameAvailable } from '@/lib/profile/username'
import { DEFAULT_PROFILE_THEME, THEME_VALUES } from '@/lib/appearance'
import { requireUserId, revalidate, type Result } from './_helpers'

const profileSchema = z.object({
  displayName: z.string().trim().max(60).nullable(),
  bio: z.string().trim().max(280).nullable(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color'),
  theme: z.enum(THEME_VALUES).default(DEFAULT_PROFILE_THEME),
})

const searchVisibilitySchema = z.boolean()

export async function updateProfile(input: z.infer<typeof profileSchema>): Promise<Result> {
  const uid = await requireUserId()
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  await forUser(uid).update(profiles, {
    display_name: parsed.data.displayName || null,
    bio: parsed.data.bio || null,
    accent: parsed.data.accent,
    theme: parsed.data.theme,
  })
  revalidate()
  return { ok: true }
}

export async function updateSearchVisibility(hidden: boolean): Promise<Result> {
  const uid = await requireUserId()
  const parsed = searchVisibilitySchema.safeParse(hidden)
  if (!parsed.success) return { ok: false, error: 'Invalid value' }
  await forUser(uid).update(profiles, { hide_from_search: parsed.data })
  revalidate()
  return { ok: true }
}

export async function updateUsername(username: string): Promise<Result> {
  const uid = await requireUserId()
  const lower = username.trim().toLowerCase()
  if (!(await isUsernameAvailable(lower, uid))) {
    return { ok: false, error: 'Username is taken or invalid' }
  }
  await forUser(uid).update(profiles, { username: lower })
  revalidate()
  return { ok: true }
}
