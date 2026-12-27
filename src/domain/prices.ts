import { MARKETS, TRANSACTION_TYPES, UNITS } from './catalog'
import { getFreshness } from './freshness'
import type { CommodityId, Freshness, MarketId, PriceBasis, PriceReport } from './types'

export const basisKey = (b: PriceBasis) => `${b.unitId}-${b.transactionType}`
export const sameBasis = (a: PriceBasis, b: PriceBasis) => basisKey(a) === basisKey(b)

/** Newest observation first; a later submission breaks ties. */
export function byNewestObserved(a: PriceReport, b: PriceReport): number {
  return (
    Date.parse(b.observedAt) - Date.parse(a.observedAt) || Date.parse(b.submittedAt) - Date.parse(a.submittedAt)
  )
}

/** The only way views obtain prices to compare, so mixed units cannot slip in. */
export function selectReports(reports: PriceReport[], commodityId: CommodityId, basis: PriceBasis): PriceReport[] {
  return reports.filter((r) => r.commodityId === commodityId && sameBasis(r, basis)).sort(byNewestObserved)
}

/** Every basis with at least one report for this commodity, in catalogue order. */
export function availableBases(reports: PriceReport[], commodityId: CommodityId): PriceBasis[] {
  const present = new Set(reports.filter((r) => r.commodityId === commodityId).map(basisKey))
  return TRANSACTION_TYPES.flatMap((t) => UNITS.map((u) => ({ unitId: u.id, transactionType: t.id }))).filter((b) =>
    present.has(basisKey(b)),
  )
}

export interface MarketPrice {
  marketId: MarketId
  latest: PriceReport | null
  /** The report before the latest one, for showing the change. */
  previous: PriceReport | null
  freshness: Freshness | null
}

export function latestByMarket(
  reports: PriceReport[],
  commodityId: CommodityId,
  basis: PriceBasis,
  now: number,
): MarketPrice[] {
  const matching = selectReports(reports, commodityId, basis)
  return MARKETS.map(({ id }) => {
    const [latest = null, previous = null] = matching.filter((r) => r.marketId === id)
    return { marketId: id, latest, previous, freshness: latest && getFreshness(latest.observedAt, now) }
  })
}

export interface PriceExtremes {
  lowMinor: number
  highMinor: number
  lowest: MarketId[]
  highest: MarketId[]
}

/**
 * Whether a market's latest price may be named lowest or highest. A week-old low, or
 * one nobody has confirmed, could send a buyer to the wrong market.
 */
export const isRankable = (p: MarketPrice) => p.latest?.status === 'verified' && p.freshness !== 'stale'

/**
 * Lowest and highest among rankable prices, or among all of them when asked.
 * Returns null when there are fewer than two prices, or when they are all equal.
 */
export function findExtremes(prices: MarketPrice[], includeAll = false): PriceExtremes | null {
  const ranked = prices.flatMap((p) =>
    p.latest && (includeAll || isRankable(p))
      ? [{ marketId: p.marketId, minor: p.latest.price.amountMinor }]
      : [],
  )
  if (ranked.length < 2) return null
  const lowMinor = Math.min(...ranked.map((r) => r.minor))
  const highMinor = Math.max(...ranked.map((r) => r.minor))
  if (lowMinor === highMinor) return null
  return {
    lowMinor,
    highMinor,
    lowest: ranked.filter((r) => r.minor === lowMinor).map((r) => r.marketId),
    highest: ranked.filter((r) => r.minor === highMinor).map((r) => r.marketId),
  }
}

export type Rank = 'lowest' | 'highest' | null

export function rankOf(marketId: MarketId, extremes: PriceExtremes | null): Rank {
  if (extremes?.lowest.includes(marketId)) return 'lowest'
  if (extremes?.highest.includes(marketId)) return 'highest'
  return null
}
