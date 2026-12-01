import { eq, sql } from 'drizzle-orm'

import { db } from './index'
import { rate_limits, user } from './schema'

export async function userExistsWithEmail(email: string): Promise<boolean> {
  const rows = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1)
  return rows.length > 0
}

export async function countRateLimitHit(
  key: string,
  now: number,
  cutoff: number,
): Promise<{ count: number; windowStart: number }> {
  const expired = sql`${rate_limits.window_start} <= ${cutoff}`
  const [row] = await db
    .insert(rate_limits)
    .values({ key, count: 1, window_start: now })
    .onConflictDoUpdate({
      target: rate_limits.key,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${rate_limits.count} + 1 END`,
        window_start: sql`CASE WHEN ${expired} THEN ${now}::bigint ELSE ${rate_limits.window_start} END`,
      },
    })
    .returning({ count: rate_limits.count, windowStart: rate_limits.window_start })
  return row
}
