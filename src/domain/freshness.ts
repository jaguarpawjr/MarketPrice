import type { Freshness } from './types'

export const HOUR = 3_600_000
export const DAY = 24 * HOUR

/**
 * Age limits, measured from when a price was OBSERVED, never when it was submitted.
 * Tomatoes and pepper are perishable and re-priced most days, so two days is
 * "recent" and anything past five is no longer a guide to today's price.
 * Product assumption: confirm with traders, possibly per commodity.
 */
export const RECENT_MAX_MS = 2 * DAY
export const AGING_MAX_MS = 5 * DAY

export function getFreshness(observedAt: string, now: number): Freshness {
  const age = now - Date.parse(observedAt)
  if (age <= RECENT_MAX_MS) return 'recent'
  if (age <= AGING_MAX_MS) return 'aging'
  return 'stale'
}
