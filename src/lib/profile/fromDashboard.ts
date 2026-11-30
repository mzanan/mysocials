import type { DashboardData, DashLink, DashTab } from '@/types/dashboard'
import type { LinkPublic, ProfilePublic } from '@/types/profile'
import { PLAN_LIMITS } from '@/lib/plan/limits'
import { buildPublicTabs } from './publicTabs'

export const PREVIEW_UPDATE_MESSAGE = 'livemural-preview-update'
export const PREVIEW_READY_MESSAGE = 'livemural-preview-ready'
export const PREVIEW_PING_MESSAGE = 'livemural-preview-ping'

function toLinkPublic(l: DashLink): LinkPublic {
  return { title: l.title, url: l.url, icon: l.icon, iconUrl: null }
}

export function dashboardToPublicProfile(
  data: DashboardData,
  tabs: DashTab[],
  links: DashLink[],
): ProfilePublic {
  const globalLinks = links.filter((l) => l.tabId === null).map(toLinkPublic)
  return {
    username: data.username,
    displayName: data.displayName,
    avatarUrl: data.avatarUrl,
    bio: data.bio,
    accent: data.accent,
    theme: data.theme,
    hideFromSearch: data.hideFromSearch,
    showBranding: data.plan === 'free',
    tabs: buildPublicTabs(
      tabs.map((t) => ({
        id: t.id,
        label: t.label,
        type: t.type,
        media: t.media.map((m) => ({ url: m.url, posterUrl: m.posterUrl, kind: m.kind })),
        links: links.filter((l) => l.tabId === t.id).map(toLinkPublic),
      })),
      globalLinks,
      PLAN_LIMITS[data.plan],
    ),
  }
}

export function postPreviewProfile(target: Window | null | undefined, profile: ProfilePublic) {
  target?.postMessage({ type: PREVIEW_UPDATE_MESSAGE, profile }, window.location.origin)
}
