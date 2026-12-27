import { describe, expect, it } from 'vitest'
import { createMockReports } from '../src/data/mockReports'
import { COMMODITIES, commodityById, isMarketId, MARKETS } from '../src/domain/catalog'
import { DAY, getFreshness, HOUR } from '../src/domain/freshness'
import { availableBases, latestByMarket } from '../src/domain/prices'

// Several load times, including the middle of the night.
const TIMES = ['2026-12-27T14:30:00Z', '2026-12-27T00:05:00Z', '2026-06-01T05:59:00Z', '2026-03-03T23:10:00Z'].map(Date.parse)

describe.each(TIMES)('sample data loaded at %d', (now) => {
  const reports = createMockReports(now)

  it('gives every report a complete, valid set of fields', () => {
    expect(new Set(reports.map((r) => r.id)).size).toBe(reports.length)
    for (const r of reports) {
      expect(isMarketId(r.marketId)).toBe(true)
      expect(commodityById[r.commodityId].units).toContain(r.unitId)
      expect(r.price.currency).toBe('GHS')
      expect(Number.isInteger(r.price.amountMinor) && r.price.amountMinor > 0).toBe(true)
      expect(Date.parse(r.observedAt)).toBeLessThanOrEqual(Date.parse(r.submittedAt))
      expect(Date.parse(r.submittedAt)).toBeLessThanOrEqual(now)
      const hour = new Date(r.observedAt).getUTCHours()
      expect(hour >= 6 && hour < 18).toBe(true)
    }
  })

  it('covers all commodities and markets, and shows every freshness state', () => {
    const states = new Set<string>()
    for (const c of COMMODITIES) {
      const seen = new Set(reports.filter((r) => r.commodityId === c.id).map((r) => r.marketId))
      expect(seen.size).toBe(MARKETS.length)
      for (const basis of availableBases(reports, c.id))
        for (const p of latestByMarket(reports, c.id, basis, now)) if (p.freshness) states.add(p.freshness)
    }
    expect([...states].sort()).toEqual(['aging', 'recent', 'stale'])
  })

  it('never has two reports for one market and basis at the same moment', () => {
    const keys = reports.map((r) => [r.commodityId, r.marketId, r.unitId, r.transactionType, r.observedAt].join())
    expect(new Set(keys).size).toBe(keys.length)
  })
})

it('produces the same amounts on every load', () => {
  const amounts = (t: number) => createMockReports(t).map((r) => r.price.amountMinor)
  expect(amounts(TIMES[0]!)).toEqual(amounts(TIMES[0]! + 3 * HOUR))
})

it('switches freshness exactly at the documented limits', () => {
  const now = TIMES[0]!
  const at = (age: number) => getFreshness(new Date(now - age).toISOString(), now)
  expect([at(0), at(2 * DAY), at(2 * DAY + 1), at(5 * DAY), at(5 * DAY + 1)]).toEqual([
    'recent', 'recent', 'aging', 'aging', 'stale',
  ])
})
