import { Link } from 'react-router-dom'
import { COMMODITIES, shortMarketName } from '../domain/catalog'
import { findExtremes, latestByMarket } from '../domain/prices'
import type { MarketId, TransactionType } from '../domain/types'
import { formatMinor, perUnit } from '../lib/format'
import { compareLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { CommodityIcon } from './icons'

const names = (ids: MarketId[]) => ids.map(shortMarketName).join(' and ')

/** How far apart current prices are, per commodity. Leads into the comparison view. */
export function PriceGaps({ transactionType }: { transactionType: TransactionType }) {
  const { reports, now } = useReports()
  return (
    <section aria-labelledby="gaps-heading">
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
                <CommodityIcon id={id} />
                <h3 className="font-semibold">{name}</h3>
                {extremes && (
                  <span className="ml-auto text-right">
                    <span className="display figures text-lg">{formatMinor(extremes.highMinor - extremes.lowMinor)}</span>{' '}
                    <span className="text-sm text-muted">{perUnit(basis)}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">
                {extremes
                  ? `Lowest in ${names(extremes.lowest)}, highest in ${names(extremes.highest)}.`
                  : 'Not enough current prices to compare.'}
              </p>
              <Link to={compareLink(id, basis)} className="link mt-1 inline-block py-1 text-sm">
                Compare {name.toLowerCase()}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
