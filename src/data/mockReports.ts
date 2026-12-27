import { DAY, HOUR } from '../domain/freshness'
import type {
  CommodityId,
  Contributor,
  MarketId,
  PriceReport,
  ReportStatus,
  TransactionType,
  UnitId,
} from '../domain/types'

/**
 * ILLUSTRATIVE SAMPLE DATA. These are not real market prices.
 *
 * Every price in the app, including charts, comes from the list built here.
 * Dates are relative to `now` so the demo always shows recent, aging and stale
 * reports; amounts are deterministic, so they are the same on every load.
 */

interface SampleSeries {
  commodityId: CommodityId
  unitId: UnitId
  transactionType: TransactionType
  /** Typical price in cedis, and the step traders would round to. */
  base: number
  roundTo: number
  /** Hours since the newest report, per market. A missing market has no reports. */
  latestAgeHours: Partial<Record<MarketId, number>>
}

/** Producer-side markets run cheaper than Accra in this sample. */
const MARKET_FACTOR: Record<MarketId, number> = {
  makola: 1.14,
  kaneshie: 1.07,
  kejetia: 0.98,
  'kumasi-central': 0.94,
  techiman: 0.78,
}

/** Slow swing over the 90 days: [amplitude, phase]. */
const SEASON: Record<CommodityId, [number, number]> = {
  tomatoes: [0.16, 0.4],
  onions: [0.09, 2.6],
  pepper: [0.13, 4.4],
}

const SERIES: SampleSeries[] = [
  {
    commodityId: 'tomatoes', unitId: 'olonka', transactionType: 'retail', base: 46, roundTo: 1,
    latestAgeHours: { makola: 3, kaneshie: 7, kejetia: 5, 'kumasi-central': 74, techiman: 20 },
  },
  {
    commodityId: 'tomatoes', unitId: 'crate', transactionType: 'wholesale', base: 1850, roundTo: 10,
    latestAgeHours: { makola: 6, kaneshie: 24, kejetia: 9, 'kumasi-central': 190, techiman: 4 },
  },
  {
    commodityId: 'tomatoes', unitId: 'kg', transactionType: 'retail', base: 17, roundTo: 0.5,
    latestAgeHours: { makola: 12, kaneshie: 80, kejetia: 27 },
  },
  {
    commodityId: 'onions', unitId: 'olonka', transactionType: 'retail', base: 52, roundTo: 1,
    latestAgeHours: { makola: 8, kaneshie: 26, kejetia: 88, 'kumasi-central': 11, techiman: 160 },
  },
  {
    commodityId: 'onions', unitId: 'sack', transactionType: 'wholesale', base: 1420, roundTo: 10,
    latestAgeHours: { makola: 10, kaneshie: 70, kejetia: 14, 'kumasi-central': 26, techiman: 22 },
  },
  {
    commodityId: 'onions', unitId: 'kg', transactionType: 'retail', base: 21, roundTo: 0.5,
    latestAgeHours: { makola: 27, kaneshie: 9 },
  },
  {
    commodityId: 'pepper', unitId: 'olonka', transactionType: 'retail', base: 64, roundTo: 1,
    latestAgeHours: { makola: 4, kaneshie: 13, kejetia: 24, 'kumasi-central': 6, techiman: 76 },
  },
  {
    commodityId: 'pepper', unitId: 'sack', transactionType: 'wholesale', base: 980, roundTo: 10,
    latestAgeHours: { makola: 15, kejetia: 66, 'kumasi-central': 25, techiman: 8 },
  },
  {
    commodityId: 'pepper', unitId: 'kg', transactionType: 'retail', base: 34, roundTo: 0.5,
    latestAgeHours: { makola: 18 },
  },
]

const CONTRIBUTORS: Contributor[] = [
  { id: 'c-01', displayName: 'Ama K.' },
  { id: 'c-02', displayName: 'Yaw B.' },
  { id: 'c-03', displayName: 'Efua D.' },
  { id: 'c-04', displayName: 'Ibrahim S.' },
  { id: 'c-05', displayName: 'Akosua M.' },
  { id: 'c-06', displayName: 'Kwame T.' },
]

const NOTES = ['Morning price, before the rush.', 'Good quality, firm.', 'Price came down after a truck arrived.']

const HISTORY_DAYS = 90

/** Small seeded generator (mulberry32), so sample amounts never change between loads. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Markets trade 06:00 to 18:00 GMT; pull night-time stamps back into the last trading afternoon. */
function toTradingHours(t: number, spread: number): number {
  const hour = new Date(t).getUTCHours()
  if (hour >= 6 && hour < 18) return t
  return t - ((hour < 6 ? hour + 7 : hour - 17) + spread * 5) * HOUR
}

/** Only a market's newest report can still be waiting for review, and only if it is fresh. */
function pickStatus(roll: number, isNewest: boolean, ageHours: number): ReportStatus {
  if (isNewest && ageHours <= 5) return 'pending'
  return roll < 0.85 ? 'verified' : 'unverified'
}

export function createMockReports(now: number): PriceReport[] {
  return SERIES.flatMap((series, seriesIndex) =>
    Object.entries(series.latestAgeHours).flatMap(([market, ageHours], marketIndex) => {
      const marketId = market as MarketId
      const random = createRandom(seriesIndex * 100 + marketIndex + 7)
      const [amplitude, phase] = SEASON[series.commodityId]
      const reports: PriceReport[] = []

      let ageMs = ageHours * HOUR
      for (let i = 0; ageMs < HISTORY_DAYS * DAY; i++) {
        const observed = toTradingHours(now - ageMs, random())
        const season = 1 + amplitude * Math.sin(phase + (ageMs / DAY / HISTORY_DAYS) * Math.PI * 2)
        const noise = 1 + (random() - 0.5) * 0.09
        const cedis =
          Math.round((series.base * MARKET_FACTOR[marketId] * season * noise) / series.roundTo) * series.roundTo
        const submitted = Math.min(observed + (10 + random() * 170) * 60_000, now - 5 * 60_000)
        const note = random() < 0.15 ? NOTES[Math.floor(random() * NOTES.length)] : undefined

        reports.push({
          id: `r-${seriesIndex}-${marketId}-${i}`,
          commodityId: series.commodityId,
          marketId,
          unitId: series.unitId,
          transactionType: series.transactionType,
          price: { amountMinor: Math.round(cedis * 100), currency: 'GHS' },
          observedAt: new Date(observed).toISOString(),
          submittedAt: new Date(submitted).toISOString(),
          status: pickStatus(random(), i === 0, ageHours),
          contributor: CONTRIBUTORS[Math.floor(random() * CONTRIBUTORS.length)]!,
          ...(note && { notes: note }),
        })
        ageMs += (1.6 + random() * 1.6) * DAY
      }
      return reports
    }),
  )
}
