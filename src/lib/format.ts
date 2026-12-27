import type { Money, PriceBasis, ReportStatus } from '../domain/types'
import { unitById } from '../domain/catalog'
import { DAY, HOUR } from '../domain/freshness'

/** Ghana is on GMT all year, so market times are formatted in Accra time wherever the reader is. */
const GHANA_TZ = 'Africa/Accra'

const amount = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const wholeAmount = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })

/** "GH₵ 1,250.00". The space is non-breaking so symbol and amount never split. */
export const formatMinor = (minor: number) => `GH₵\u00a0${amount.format(minor / 100)}`
export const formatMoney = (money: Money) => formatMinor(money.amountMinor)
/** Axis ticks only, where the axis title already names the currency. */
export const formatTick = (minor: number) => wholeAmount.format(minor / 100)

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: GHANA_TZ })
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: GHANA_TZ,
})

export const formatDate = (t: string | number) => dateFmt.format(new Date(t))
export const formatDateTime = (t: string | number) => dateTimeFmt.format(new Date(t))

export function formatAge(observedAt: string, now: number): string {
  const age = Math.max(0, now - Date.parse(observedAt))
  if (age < 60_000) return 'just now'
  if (age < HOUR) return `${Math.floor(age / 60_000)} min ago`
  if (age < DAY) return `${Math.floor(age / HOUR)} h ago`
  const days = Math.floor(age / DAY)
  return days === 1 ? '1 day ago' : `${days} days ago`
}

export const perUnit = (basis: Pick<PriceBasis, 'unitId'>) => `per ${unitById[basis.unitId].label}`
export const formatBasis = (basis: PriceBasis) => `${perUnit(basis)}, ${basis.transactionType}`

export const STATUS_LABEL: Record<ReportStatus, string> = {
  verified: 'Verified',
  pending: 'Pending review',
  unverified: 'Unverified',
}

/** <input type="datetime-local"> has no timezone; the form tells people it is Ghana time (GMT). */
export function parseGhanaInput(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null
  const t = Date.parse(`${value.slice(0, 16)}:00Z`)
  return Number.isNaN(t) ? null : t
}
export const toGhanaInput = (t: number) => new Date(t).toISOString().slice(0, 16)
