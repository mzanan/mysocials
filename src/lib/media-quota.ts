import { eq, sql } from 'drizzle-orm'

import { media } from '@/lib/db/schema'
import { forUser } from '@/lib/db/scope'
import { mediaLimit, mediaLimitMessage, type Plan, type PlanLimits } from '@/lib/plan/limits'
import { getUserLimits } from '@/lib/subscription'

export async function countUserMedia(
  userId: string,
  kind: 'image' | 'video',
): Promise<number> {
  const [row] = await forUser(userId)
    .select({ n: sql<number>`count(*)` })
    .from(media, eq(media.kind, kind))
  return Number(row?.n ?? 0)
}

type QuotaCheck =
  | { ok: true; plan: Plan; limits: PlanLimits }
  | { ok: false; plan: Plan; limits: PlanLimits; message: string }

export async function checkMediaQuota(userId: string, kind: 'image' | 'video'): Promise<QuotaCheck> {
  const [used, { plan, limits }] = await Promise.all([
    countUserMedia(userId, kind),
    getUserLimits(userId),
  ])
  if (used >= mediaLimit(limits, kind)) {
    return { ok: false, plan, limits, message: mediaLimitMessage(plan, kind, used) }
  }
  return { ok: true, plan, limits }
}
