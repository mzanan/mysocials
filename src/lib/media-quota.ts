import { and, eq, sql } from 'drizzle-orm'

import { db } from '@/lib/db'
import { media, tabs } from '@/lib/db/schema'
import { mediaLimit, mediaLimitMessage, type Plan, type PlanLimits } from '@/lib/plan/limits'
import { getUserLimits } from '@/lib/subscription'

export async function countUserMedia(
  userId: string,
  kind: 'image' | 'video',
): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(media)
    .innerJoin(tabs, eq(media.tab_id, tabs.id))
    .where(and(eq(tabs.user_id, userId), eq(media.kind, kind)))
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
