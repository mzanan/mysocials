export type Plan = 'free' | 'pro'

export interface PlanLimits {
  tabs: number | null
  images: number
  videos: number
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { tabs: 3, images: 30, videos: 2 },
  pro: { tabs: null, images: 60, videos: 6 },
}

export const PRO_PRICE = '$3/month'

export function atTabLimit(limits: PlanLimits, count: number): boolean {
  return limits.tabs !== null && count >= limits.tabs
}

export function mediaLimit(limits: PlanLimits, kind: 'image' | 'video'): number {
  return kind === 'video' ? limits.videos : limits.images
}

export function mediaLimitMessage(plan: Plan, kind: 'image' | 'video', used: number): string {
  const noun = kind === 'video' ? 'Video' : 'Photo'
  const cap = mediaLimit(PLAN_LIMITS[plan], kind)
  if (plan === 'free') {
    const proCap = mediaLimit(PLAN_LIMITS.pro, kind)
    return `${noun} limit reached (${used}/${cap}). Go Pro for up to ${proCap}.`
  }
  return `${noun} limit reached (${used}/${cap}). Delete some to add more.`
}

export function tabLimitMessage(limits: PlanLimits): string {
  return `The free plan includes ${limits.tabs} tabs. Go Pro for unlimited tabs.`
}
