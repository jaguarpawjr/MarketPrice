import { commodityById, isCommodityId, isMarketId, isTransactionType, isUnitId } from './catalog'
import { DAY } from './freshness'
import type { NewPriceReport, PriceReport } from './types'
import { parseGhanaInput } from '../lib/format'

/** Raw form state: every field is a string until it has been validated. */
export interface ReportFormValues {
  commodityId: string
  marketId: string
  price: string
  unitId: string
  transactionType: string
  observedAt: string
  notes: string
}

export type ReportField = keyof ReportFormValues
export type ReportErrors = Partial<Record<ReportField, string>>

export const MAX_PRICE_GHS = 100_000
export const MAX_REPORT_AGE_DAYS = 30
export const MAX_NOTES = 280

export type ValidationResult =
  | { ok: true; report: Omit<NewPriceReport, 'idempotencyKey'> }
  | { ok: false; errors: ReportErrors }

/** Accepts "1,250.50" as well as "1250.5". Returns integer pesewas, or an error. */
export function parsePrice(raw: string): { amountMinor: number } | { error: string } {
  const text = raw.trim()
  if (!text) return { error: 'Enter the price in Ghana cedis.' }
  if (/^-/.test(text)) return { error: 'Price must be more than zero.' }
  const plain = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(text) ? text.replaceAll(',', '') : text
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(plain)) return { error: 'Use numbers only, such as 45 or 45.50.' }
  const [whole = '', fraction = ''] = plain.split('.')
  if (fraction.length > 2) return { error: 'Use at most two decimal places, such as 45.50.' }
  const amountMinor = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'))
  if (amountMinor <= 0) return { error: 'Price must be more than zero.' }
  if (amountMinor > MAX_PRICE_GHS * 100) {
    return { error: `Price must be GH₵ ${MAX_PRICE_GHS.toLocaleString('en-GH')} or less. Check for extra digits.` }
  }
  return { amountMinor }
}

export function validateReport(values: ReportFormValues, now: number): ValidationResult {
  const errors: ReportErrors = {}
  const { commodityId, marketId, unitId, transactionType } = values

  if (!isCommodityId(commodityId)) errors.commodityId = 'Choose a commodity.'
  if (!isMarketId(marketId)) errors.marketId = 'Choose the market where you saw this price.'
  if (!isUnitId(unitId)) errors.unitId = 'Choose what the price is for, such as one olonka.'
  else if (isCommodityId(commodityId) && !commodityById[commodityId].units.includes(unitId)) {
    errors.unitId = `This unit is not used for ${commodityById[commodityId].name.toLowerCase()}. Choose another.`
  }
  if (!isTransactionType(transactionType)) errors.transactionType = 'Choose retail or wholesale.'

  const price = parsePrice(values.price)
  if ('error' in price) errors.price = price.error

  const observed = parseGhanaInput(values.observedAt)
  if (observed === null) errors.observedAt = 'Enter the date and time you saw this price.'
  else if (observed > now) errors.observedAt = 'This time is in the future. Enter when you saw the price.'
  else if (observed < now - MAX_REPORT_AGE_DAYS * DAY) {
    errors.observedAt = `Reports must be from the last ${MAX_REPORT_AGE_DAYS} days.`
  }

  const notes = values.notes.trim()
  if (notes.length > MAX_NOTES) errors.notes = `Keep notes to ${MAX_NOTES} characters or fewer.`

  // The guards repeat here so TypeScript narrows each field without casts.
  if (
    Object.keys(errors).length > 0 ||
    !isCommodityId(commodityId) ||
    !isMarketId(marketId) ||
    !isUnitId(unitId) ||
    !isTransactionType(transactionType) ||
    'error' in price ||
    observed === null
  ) {
    return { ok: false, errors }
  }
  return {
    ok: true,
    report: {
      commodityId,
      marketId,
      unitId,
      transactionType,
      price: { amountMinor: price.amountMinor, currency: 'GHS' },
      observedAt: new Date(observed).toISOString(),
      ...(notes && { notes }),
    },
  }
}

const DUPLICATE_WINDOW_MS = 60 * 60 * 1000

/** Same market, same terms, same price, observed within an hour. A hint, not a guarantee. */
export function findLikelyDuplicate(
  report: Omit<NewPriceReport, 'idempotencyKey'>,
  existing: PriceReport[],
): PriceReport | undefined {
  return existing.find(
    (r) =>
      r.commodityId === report.commodityId &&
      r.marketId === report.marketId &&
      r.unitId === report.unitId &&
      r.transactionType === report.transactionType &&
      r.price.amountMinor === report.price.amountMinor &&
      Math.abs(Date.parse(r.observedAt) - Date.parse(report.observedAt)) <= DUPLICATE_WINDOW_MS,
  )
}
