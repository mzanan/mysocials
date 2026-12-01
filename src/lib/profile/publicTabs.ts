import { applyPlanLimits } from '@/lib/plan/applyPlanLimits'
import type { PlanLimits } from '@/lib/plan/limits'
import type { LinkPublic, MediaPublic, TabPublic } from '@/types/profile'

export type PublicTabInput = {
  id: string
  label: string
  type: 'grid' | 'video'
  media: MediaPublic[]
  links: LinkPublic[]
}

export function buildPublicTabs(
  tabs: PublicTabInput[],
  globalLinks: LinkPublic[],
  limits: PlanLimits,
): TabPublic[] {
  const typed = tabs.map((t) => ({
    ...t,
    media: t.media.filter((m) => (t.type === 'video' ? m.kind === 'video' : m.kind === 'image')),
  }))
  return applyPlanLimits(typed, limits)
    .filter((t) => t.media.length > 0 || t.links.length > 0 || globalLinks.length > 0)
    .map((t) => ({
      id: t.id,
      label: t.label,
      type: t.type,
      media: t.media,
      links: [...globalLinks, ...t.links],
    }))
}
