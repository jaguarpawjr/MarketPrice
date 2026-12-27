import type { Rank } from '../domain/prices'
import type { Freshness, ReportStatus } from '../domain/types'
import { formatAge, formatDateTime, STATUS_LABEL } from '../lib/format'

const FRESHNESS: Record<Freshness, { label: string; color: string; fill: string }> = {
  recent: { label: 'Recent', color: 'text-recent', fill: 'M6 1a5 5 0 1 0 0 10A5 5 0 0 0 6 1z' },
  aging: { label: 'Aging', color: 'text-aging', fill: 'M6 1a5 5 0 0 0 0 10z' },
  stale: { label: 'Stale', color: 'text-stale', fill: '' },
}

interface FreshnessTagProps {
  freshness: Freshness
  observedAt: string
  now: number
}

/** The dot empties as a price ages, so state never depends on color alone. */
export function FreshnessTag({ freshness, observedAt, now }: FreshnessTagProps) {
  const { label, color, fill } = FRESHNESS[freshness]
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-muted" title={`Observed ${formatDateTime(observedAt)} GMT`}>
      <FreshnessDot color={color} fill={fill} />
      <span>
        <span className="font-semibold text-ink">{label}</span> {formatAge(observedAt, now)}
      </span>
    </span>
  )
}

export function FreshnessLabel({ freshness }: { freshness: Freshness }) {
  const { label, color, fill } = FRESHNESS[freshness]
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold">
      <FreshnessDot color={color} fill={fill} />
      {label}
    </span>
  )
}

const FreshnessDot = ({ color, fill }: { color: string; fill: string }) => (
  <svg viewBox="0 0 12 12" className={`size-3 shrink-0 ${color}`} aria-hidden="true">
    <circle cx="6" cy="6" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d={fill} fill="currentColor" />
  </svg>
)

const STATUS_STYLE: Record<ReportStatus, string> = {
  verified: 'border-board/35 bg-wash text-board',
  pending: 'border-control border-dashed text-ink',
  unverified: 'border-line text-muted',
}

export const StatusTag = ({ status }: { status: ReportStatus }) => (
  <span className={`inline-block rounded border px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}>
    {STATUS_LABEL[status]}
  </span>
)

/** Deliberately the same color for both: a low price is good for a buyer, bad for a farmer. */
export function RankTag({ rank }: { rank: Rank }) {
  if (!rank) return null
  return (
    <span className="inline-flex items-center gap-1 rounded bg-wash px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-board-deep">
      <svg viewBox="0 0 8 8" className="size-2" aria-hidden="true">
        <path d={rank === 'lowest' ? 'M0 1h8L4 7.5z' : 'M0 7h8L4 .5z'} fill="currentColor" />
      </svg>
      {rank === 'lowest' ? 'Lowest' : 'Highest'}
    </span>
  )
}
