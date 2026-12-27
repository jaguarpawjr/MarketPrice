import { Link } from 'react-router-dom'
import { COMMODITIES, shortMarketName } from '../domain/catalog'
import { findExtremes, latestByMarket } from '../domain/prices'
import type { MarketId, TransactionType } from '../domain/types'
import { perUnit } from '../lib/format'
import { compareLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { CommodityPhoto } from './CommodityPhoto'
import { Price } from './Price'

const names = (ids: MarketId[]) => ids.map(shortMarketName).join(' and ')

/** How far apart current prices are, per commodity. Leads into the comparison view. */
export function PriceGaps({ transactionType }: { transactionType: TransactionType }) {
  const { reports, now } = useReports()
  return (
    <section aria-labelledby="gaps-heading" className="reveal">
      <h2 id="gaps-heading" className="display mb-3 text-2xl">
        Gap between markets
      </h2>
      <ul className="panel">
        {COMMODITIES.map(({ id, name, boardUnit }) => {
          const basis = { unitId: boardUnit[transactionType], transactionType }
          const extremes = findExtremes(latestByMarket(reports, id, basis, now))
          return (
            <li key={id} className="border-line px-4 py-4 not-last:border-b sm:px-5">
              <div className="flex items-center gap-2">
                <CommodityPhoto id={id} className="size-10" />
                <h3 className="font-semibold">{name}</h3>
                {extremes && (
                  <span className="ml-auto text-right">
                    <Price minor={extremes.highMinor - extremes.lowMinor} className="text-xl" />{' '}
                    <span className="text-sm text-muted">{perUnit(basis)}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">
                {extremes
                  ? `Lowest in ${names(extremes.lowest)}, highest in ${names(extremes.highest)}.`
                  : 'Not enough current, verified prices to compare.'}
              </p>
              <Link to={compareLink(id, basis)} className="link mt-1 inline-block py-1 text-sm">
                Compare {name.toLowerCase()}
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-sm text-muted">Transport is not included in any price.</p>
    </section>
  )
}
