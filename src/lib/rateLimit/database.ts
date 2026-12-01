import { countRateLimitHit } from '@/lib/db/authTables'

import { toDecision, windowCutoff, type RateLimitDecision, type RateLimitRule } from './window'

export async function consumeInDatabase(
  key: string,
  rule: RateLimitRule,
): Promise<RateLimitDecision> {
  const now = Date.now()
  const row = await countRateLimitHit(key, now, windowCutoff(now, rule))
  return toDecision(row.count, row.windowStart, now, rule)
}
