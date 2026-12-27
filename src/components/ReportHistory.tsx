import { useState } from 'react'
import type { PriceReport } from '../domain/types'
import { formatDateTime, formatMoney } from '../lib/format'
import { StatusTag } from './tags'

const PREVIEW = 6

/** The chart's figures as a table, newest first. */
export function ReportHistory({ reports, caption }: { reports: PriceReport[]; caption: string }) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? reports : reports.slice(0, PREVIEW)
  return (
    <div className="panel overflow-hidden">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold sm:px-5">Observed</th>
            <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">Submitted</th>
            <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">Reported by</th>
            <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">Status</th>
            <th scope="col" className="px-4 py-2.5 text-right font-semibold sm:px-5">Price</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} className="border-line align-top not-last:border-b">
              <td className="px-4 py-3 sm:px-5">
                {formatDateTime(r.observedAt)}
                <span className="block text-sm text-muted md:hidden">
                  Submitted {formatDateTime(r.submittedAt)} by {r.contributor.displayName}
                </span>
                {r.notes && <span className="block text-sm break-words text-muted">{r.notes}</span>}
              </td>
              <td className="hidden px-4 py-3 text-muted md:table-cell">{formatDateTime(r.submittedAt)}</td>
              <td className="hidden px-4 py-3 md:table-cell">{r.contributor.displayName}</td>
              <td className="hidden px-4 py-3 md:table-cell">
                <StatusTag status={r.status} />
              </td>
              <td className="px-4 py-3 text-right sm:px-5">
                <span className="display figures text-lg whitespace-nowrap">{formatMoney(r.price)}</span>
                <span className="mt-1 block md:hidden">
                  <StatusTag status={r.status} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {reports.length > PREVIEW && (
        <button
          type="button"
          className="min-h-12 w-full cursor-pointer border-t border-line font-semibold text-board hover:bg-wash"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Show fewer' : `Show all ${reports.length} reports`}
        </button>
      )}
    </div>
  )
}
