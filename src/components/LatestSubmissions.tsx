import { Link } from 'react-router-dom'
import { commodityById, marketById } from '../domain/catalog'
import { formatAge, formatBasis, formatMoney } from '../lib/format'
import { commodityLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { CommodityPhoto } from './CommodityPhoto'
import { StatusTag } from './tags'

const SHOWN = 6

export function LatestSubmissions() {
  const { reports, now } = useReports()
  const newest = [...reports].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt)).slice(0, SHOWN)
  return (
    <section aria-labelledby="latest-heading" className="reveal">
      <h2 id="latest-heading" className="display mb-3 text-2xl">
        Just submitted
      </h2>
      <ul className="panel">
        {newest.map((r) => (
          <li key={r.id} className="border-line not-last:border-b">
            <Link
              to={commodityLink(r.commodityId, r, r.marketId)}
              className="flex items-start gap-2 px-3 sm:gap-3 py-3 transition-colors hover:bg-wash sm:px-5"
            >
              <CommodityPhoto id={r.commodityId} className="size-9 sm:size-11" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {commodityById[r.commodityId].name}, {marketById[r.marketId].name}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  Observed {formatAge(r.observedAt, now)}, submitted {formatAge(r.submittedAt, now)}
                  <StatusTag status={r.status} />
                </span>
              </span>
              <span className="max-w-28 text-right sm:max-w-none">
                <span className="display figures block text-lg whitespace-nowrap">{formatMoney(r.price)}</span>
                <span className="block text-sm text-muted">{formatBasis(r)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
