import { describe, expect, it } from 'vitest'
import { DAY } from '../src/domain/freshness'
import { availableBases, findExtremes, latestByMarket, selectReports } from '../src/domain/prices'
import type { PriceReport } from '../src/domain/types'

const NOW = Date.parse('2026-12-27T12:00:00Z')
const RETAIL_OLONKA = { unitId: 'olonka', transactionType: 'retail' } as const

let nextId = 0
function report(overrides: Partial<PriceReport> & { cedis?: number; ageDays?: number }): PriceReport {
  const { cedis = 40, ageDays = 0, ...rest } = overrides
  const observedAt = new Date(NOW - ageDays * DAY).toISOString()
  return {
    id: `t${nextId++}`, commodityId: 'tomatoes', marketId: 'makola', ...RETAIL_OLONKA,
    price: { amountMinor: cedis * 100, currency: 'GHS' }, observedAt, submittedAt: observedAt,
    status: 'verified', contributor: { id: 'c', displayName: 'C' }, ...rest,
  }
}
const extremes = (reports: PriceReport[], includeAll = false) =>
  findExtremes(latestByMarket(reports, 'tomatoes', RETAIL_OLONKA, NOW), includeAll)

describe('comparability', () => {
  it('never mixes units, sale types or commodities', () => {
    const match = report({})
    const mixed = [match, report({ unitId: 'crate' }), report({ transactionType: 'wholesale' }), report({ commodityId: 'onions' })]
    expect(selectReports(mixed, 'tomatoes', RETAIL_OLONKA)).toEqual([match])
    expect(availableBases(mixed, 'tomatoes')).toHaveLength(3)
  })
})

describe('latest price', () => {
  it('goes by observation time, not submission time', () => {
    const newer = report({ ageDays: 1, cedis: 50 })
    const backdated = report({ ageDays: 3, cedis: 20, submittedAt: new Date(NOW).toISOString() })
    const makola = latestByMarket([backdated, newer], 'tomatoes', RETAIL_OLONKA, NOW)[0]!
    expect(makola.latest).toBe(newer)
    expect(makola.previous).toBe(backdated)
  })
})

describe('lowest and highest', () => {
  const makola = report({ marketId: 'makola', cedis: 50 })
  const kejetia = report({ marketId: 'kejetia', cedis: 40 })
  const staleLow = report({ marketId: 'techiman', cedis: 10, ageDays: 9 })

  it('finds both ends', () => {
    expect(extremes([makola, kejetia])).toMatchObject({ lowMinor: 4000, highMinor: 5000, lowest: ['kejetia'], highest: ['makola'] })
  })
  it('leaves stale prices out unless asked', () => {
    expect(extremes([makola, kejetia, staleLow])?.lowest).toEqual(['kejetia'])
    expect(extremes([makola, kejetia, staleLow], true)?.lowest).toEqual(['techiman'])
  })
  it.each(['pending', 'unverified'] as const)('leaves %s prices out unless asked', (status) => {
    const low = report({ marketId: 'techiman', cedis: 10, status })
    expect(extremes([makola, kejetia, low])?.lowest).toEqual(['kejetia'])
    expect(extremes([makola, kejetia, low], true)?.lowest).toEqual(['techiman'])
  })
  it('does not fall back to an older verified price when the latest is unreviewed', () => {
    const pending = report({ marketId: 'kejetia', cedis: 45, status: 'pending' })
    const olderVerified = report({ marketId: 'kejetia', cedis: 40, ageDays: 1 })
    expect(extremes([makola, pending, olderVerified])).toBeNull()
  })
  it('names every market in a tie', () => {
    const tie = report({ marketId: 'kaneshie', cedis: 40 })
    expect(extremes([makola, kejetia, tie])?.lowest).toEqual(['kaneshie', 'kejetia'])
  })
  it('returns nothing for one price or equal prices', () => {
    expect(extremes([makola])).toBeNull()
    expect(extremes([makola, report({ marketId: 'kejetia', cedis: 50 })])).toBeNull()
  })
})
