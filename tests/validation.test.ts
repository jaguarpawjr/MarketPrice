import { describe, expect, it } from 'vitest'
import { DAY } from '../src/domain/freshness'
import { findLikelyDuplicate, parsePrice, validateReport, type ReportFormValues } from '../src/domain/validation'
import { niceTicks } from '../src/lib/chartScale'
import { formatMinor, toGhanaInput } from '../src/lib/format'

const NOW = Date.parse('2026-12-27T12:00:00Z')
const valid: ReportFormValues = {
  commodityId: 'tomatoes', marketId: 'makola', price: '45.50', unitId: 'olonka',
  transactionType: 'retail', observedAt: '2026-12-27T09:30', notes: ' firm ',
}
const errorsFor = (changes: Partial<ReportFormValues>) => {
  const result = validateReport({ ...valid, ...changes }, NOW)
  return result.ok ? {} : result.errors
}

describe('parsePrice', () => {
  it.each([['45', 4500], ['45.5', 4550], ['1,250.50', 125050], ['.5', 50], ['19.99', 1999]])('reads %s', (raw, amountMinor) => {
    expect(parsePrice(raw)).toEqual({ amountMinor })
  })
  it.each(['', '0', '0.00', '-5', 'abc', '1e3', '4,5', '45.555', '100001', '$45'])('rejects "%s"', (raw) => {
    expect(parsePrice(raw)).toHaveProperty('error')
  })
})

describe('validateReport', () => {
  it('returns a typed report, reading the time as GMT', () => {
    expect(validateReport(valid, NOW)).toEqual({
      ok: true,
      report: {
        commodityId: 'tomatoes', marketId: 'makola', unitId: 'olonka', transactionType: 'retail',
        price: { amountMinor: 4550, currency: 'GHS' }, observedAt: '2026-12-27T09:30:00.000Z', notes: 'firm',
      },
    })
  })
  it('requires every field except notes', () => {
    const blank = { commodityId: '', marketId: '', price: '', unitId: '', transactionType: '', observedAt: '', notes: '' }
    expect(Object.keys(errorsFor(blank)).sort()).toEqual([
      'commodityId', 'marketId', 'observedAt', 'price', 'transactionType', 'unitId',
    ])
  })
  it('rejects units the commodity is not sold in', () => {
    expect(errorsFor({ commodityId: 'onions', unitId: 'crate' })).toHaveProperty('unitId')
  })
  it('rejects future and very old observations', () => {
    expect(errorsFor({ observedAt: '2026-12-27T12:01' })).toHaveProperty('observedAt')
    expect(errorsFor({ observedAt: toGhanaInput(NOW - 31 * DAY) })).toHaveProperty('observedAt')
  })
  it('limits notes', () => expect(errorsFor({ notes: 'x'.repeat(281) })).toHaveProperty('notes'))
})

it('spots a repeat of the same sighting, but not a different price', () => {
  const result = validateReport(valid, NOW)
  if (!result.ok) throw new Error('expected a valid report')
  const existing = {
    ...result.report, id: 'x', submittedAt: result.report.observedAt, status: 'pending' as const,
    contributor: { id: 'c', displayName: 'C' },
  }
  expect(findLikelyDuplicate(result.report, [existing])).toBe(existing)
  expect(findLikelyDuplicate({ ...result.report, price: { amountMinor: 1, currency: 'GHS' } }, [existing])).toBeUndefined()
})

it('formats cedis with the symbol and two decimals', () => {
  expect(formatMinor(15000)).toBe('GH₵\u00a0150.00')
  expect(formatMinor(125050)).toBe('GH₵\u00a01,250.50')
})

it.each([[3100, 5800], [100, 100], [170000, 212000]])('axis ticks cover %d to %d', (min, max) => {
  const ticks = niceTicks(min, max)
  expect(ticks[0]).toBeLessThanOrEqual(min)
  expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
  expect(ticks.length).toBeLessThanOrEqual(7)
})
