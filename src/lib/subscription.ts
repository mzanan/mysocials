import { eq } from 'drizzle-orm'

import { forUser } from '@/lib/db/scope'
import { profiles } from '@/lib/db/schema'
import { PLAN_LIMITS, type Plan, type PlanLimits } from '@/lib/plan/limits'

export type SubscriptionStatus =
  | 'active'
  | 'canceled'
  | 'past_due'
  | 'revoked'
  | null

export interface SubscriptionState {
  subscription_status: SubscriptionStatus
  subscription_current_period_end: Date | null
}

export function hasActiveSubscription(p: SubscriptionState): boolean {
  if (p.subscription_status === 'active') return true
  if (
    p.subscription_status === 'canceled' &&
    p.subscription_current_period_end &&
    p.subscription_current_period_end.getTime() > Date.now()
  ) {
    return true
  }
  return false
}

export function billingEnabled(): boolean {
  return Boolean(
    process.env.POLAR_PRODUCT_ID &&
      process.env.POLAR_ACCESS_TOKEN &&
      process.env.POLAR_WEBHOOK_SECRET,
  )
}

export function planFor(p: SubscriptionState): Plan {
  return !billingEnabled() || hasActiveSubscription(p) ? 'pro' : 'free'
}

export async function getUserPlan(userId: string): Promise<Plan> {
  const p = await forUser(userId).query.profiles.findFirst({
    where: eq(profiles.user_id, userId),
    columns: { subscription_status: true, subscription_current_period_end: true },
  })
  return p ? planFor(p) : 'free'
}

export async function getUserLimits(userId: string): Promise<{ plan: Plan; limits: PlanLimits }> {
  const plan = await getUserPlan(userId)
  return { plan, limits: PLAN_LIMITS[plan] }
}
