import { mediaLimit, type PlanLimits } from './limits'

type LimitedTab<M> = { type: 'grid' | 'video'; media: M[] }

export function applyPlanLimits<M extends { kind: 'image' | 'video' }, T extends LimitedTab<M>>(
  tabs: T[],
  limits: PlanLimits,
): T[] {
  const kept = limits.tabs === null ? tabs : tabs.slice(0, limits.tabs)
  const used = { image: 0, video: 0 }
  return kept.map((t) => ({
    ...t,
    media: t.media.filter((m) => {
      if (used[m.kind] >= mediaLimit(limits, m.kind)) return false
      used[m.kind] += 1
      return true
    }),
  }))
}
