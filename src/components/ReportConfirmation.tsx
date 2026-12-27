import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { commodityById, marketById } from '../domain/catalog'
import { latestByMarket } from '../domain/prices'
import type { PriceReport } from '../domain/types'
import { formatBasis, formatDateTime, formatMoney } from '../lib/format'
import { commodityLink, compareLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { LineIcon } from './icons'
import { StatusTag } from './tags'

export function ReportConfirmation({ report, onReportAnother }: { report: PriceReport; onReportAnother: () => void }) {
  const { reports, now } = useReports()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  const market = marketById[report.marketId]
  const latest = latestByMarket(reports, report.commodityId, report, now).find((p) => p.marketId === report.marketId)?.latest
  const isLatest = latest?.id === report.id

  const rows = [
    ['Commodity', commodityById[report.commodityId].name],
    ['Market', `${market.name}, ${market.city}`],
    ['Price', `${formatMoney(report.price)} ${formatBasis(report)}`],
    ['Observed', `${formatDateTime(report.observedAt)} GMT`],
    ['Submitted', `${formatDateTime(report.submittedAt)} GMT`],
    ...(report.notes ? [['Notes', report.notes]] : []),
  ] as [string, string][]

  return (
    <div className="panel p-4 sm:p-6">
      <h2 ref={headingRef} tabIndex={-1} className="display flex items-center gap-2 text-2xl">
        <LineIcon name="check" className="size-8 rounded-full bg-recent p-1.5 text-white" />
        Price report added
      </h2>
      <p className="mt-2 text-muted">
        {isLatest
          ? `It is now the latest price for ${market.name}.`
          : `${market.name} already has a more recent price, so yours is in the history and not shown as the latest.`}
      </p>
      <dl className="my-5 border-y border-line">
        {rows.map(([term, detail]) => (
          <div key={term} className="grid grid-cols-[7rem_1fr] gap-3 border-b border-line py-2.5">
            <dt className="text-muted">{term}</dt>
            <dd className="min-w-0 font-semibold break-words">{detail}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
          <dt className="text-muted">Status</dt>
          <dd>
            <StatusTag status={report.status} />
          </dd>
        </div>
      </dl>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link to={compareLink(report.commodityId, report)} className="btn btn-board">
          Compare markets
        </Link>
        <Link to={commodityLink(report.commodityId, report, report.marketId)} className="btn btn-outline">
          See the trend
        </Link>
        <button type="button" className="btn btn-outline" onClick={onReportAnother}>
          Report another price
        </button>
      </div>
    </div>
  )
}
