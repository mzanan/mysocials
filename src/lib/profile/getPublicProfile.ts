import { eq, sql, type SQL } from 'drizzle-orm'

import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { buildPublicTabs } from '@/lib/profile/publicTabs'
import { PLAN_LIMITS } from '@/lib/plan/limits'
import { planFor } from '@/lib/subscription'
import type { LinkPublic, ProfilePublic } from '@/types/profile'

type LinkRow = { title: string; url: string; icon: string | null; icon_url: string | null }

function toLinkPublic(l: LinkRow): LinkPublic {
  return { title: l.title, url: l.url, icon: l.icon, iconUrl: l.icon_url }
}

function findProfileRow(where: SQL) {
  return db.query.profiles.findFirst({
    where,
    with: {
      tabs: {
        orderBy: (t, { asc }) => [asc(t.position)],
        with: {
          media: { orderBy: (m, { asc }) => [asc(m.position)] },
          links: { orderBy: (l, { asc }) => [asc(l.position)] },
        },
      },
      links: { orderBy: (l, { asc }) => [asc(l.position)] },
    },
  })
}

type ProfileRow = NonNullable<Awaited<ReturnType<typeof findProfileRow>>>

function toPublicProfile(row: ProfileRow): ProfilePublic {
  const plan = planFor(row)
  const globalLinks: LinkPublic[] = row.links.filter((l) => l.tab_id === null).map(toLinkPublic)

  const tabs = buildPublicTabs(
    row.tabs.map((t) => ({
      id: t.id,
      label: t.label,
      type: t.type,
      media: t.media.map((m) => ({
        url: m.url,
        posterUrl: m.poster_url,
        kind: m.kind,
        width: m.width,
        height: m.height,
      })),
      links: t.links.map(toLinkPublic),
    })),
    globalLinks,
    PLAN_LIMITS[plan],
  )

  return {
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    accent: row.accent,
    theme: row.theme,
    hideFromSearch: row.hide_from_search,
    showBranding: plan === 'free',
    tabs,
  }
}

export async function getPublicProfileByUsername(username: string): Promise<ProfilePublic | null> {
  const row = await findProfileRow(sql`lower(${profiles.username}) = ${username.toLowerCase()}`)
  if (!row || !row.published) return null
  return toPublicProfile(row)
}

export async function getPreviewProfileForUser(
  userId: string,
): Promise<ProfilePublic | null> {
  const row = await findProfileRow(eq(profiles.user_id, userId))
  if (!row) return null
  return toPublicProfile(row)
}
