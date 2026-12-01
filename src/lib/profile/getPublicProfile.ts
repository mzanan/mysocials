import { eq, sql, type SQL } from 'drizzle-orm'

import { publishedReader } from '@/lib/db/crossUser'
import { byPosition } from '@/lib/db/order'
import { forUser } from '@/lib/db/scope'
import { profiles } from '@/lib/db/schema'
import { buildPublicTabs } from '@/lib/profile/publicTabs'
import { USERNAME_RE } from '@/lib/profile/username'
import { PLAN_LIMITS } from '@/lib/plan/limits'
import { planFor } from '@/lib/subscription'
import type { LinkPublic, ProfilePublic } from '@/types/profile'

type LinkRow = { title: string; url: string; icon: string | null; icon_url: string | null }

function toLinkPublic(l: LinkRow): LinkPublic {
  return { title: l.title, url: l.url, icon: l.icon, iconUrl: l.icon_url }
}

type ProfileQuery = ReturnType<typeof publishedReader>['query']

function findProfileRow(reader: ProfileQuery, where: SQL) {
  return reader.profiles.findFirst({
    where,
    with: {
      tabs: {
        orderBy: byPosition,
        with: {
          media: { orderBy: byPosition },
          links: { orderBy: byPosition },
        },
      },
      links: { orderBy: byPosition },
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
  if (!USERNAME_RE.test(username.toLowerCase())) return null
  const row = await findProfileRow(
    publishedReader().query,
    sql`lower(${profiles.username}) = ${username.toLowerCase()}`,
  )
  if (!row || !row.published) return null
  return toPublicProfile(row)
}

export async function getPreviewProfileForUser(
  userId: string,
): Promise<ProfilePublic | null> {
  const row = await findProfileRow(forUser(userId).query, eq(profiles.user_id, userId))
  if (!row) return null
  return toPublicProfile(row)
}
