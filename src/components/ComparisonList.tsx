import { Link } from 'react-router-dom'
import { commodityById, marketById, shortMarketName } from '../domain/catalog'
import { rankOf, type MarketPrice, type PriceExtremes } from '../domain/prices'
import type { CommodityId, PriceBasis } from '../domain/types'
import { formatDateTime, perUnit } from '../lib/format'
import { commodityLink, reportLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { Price } from './Price'
import { FreshnessTag, RankTag, StatusTag } from './tags'

interface Props {
  commodityId: CommodityId
  basis: PriceBasis
  prices: MarketPrice[]
  extremes: PriceExtremes | null
}

/** Markets from cheapest to dearest. Bars start at zero, so their lengths are honest. */
export function ComparisonList({ commodityId, basis, prices, extremes }: Props) {
  const { now } = useReports()
  const max = Math.max(...prices.map((p) => p.latest?.price.amountMinor ?? 0))
  const sorted = [...prices].sort(
    (a, b) => (a.latest?.price.amountMinor ?? Infinity) - (b.latest?.price.amountMinor ?? Infinity),
  )

  return (
    <ol className="panel" aria-label="Prices by market, lowest first">
      {sorted.map(({ marketId, latest, freshness }, i) => (
        <li
          key={marketId}
          data-market={marketId}
          className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-line px-4 py-4 not-last:border-b sm:px-5 md:grid-cols-[12rem_1fr_9rem_10rem]"
        >
          <div>
            <span className="flex flex-wrap items-center gap-x-2">
              <Link to={commodityLink(commodityId, basis, marketId)} className="font-semibold hover:underline">
                {shortMarketName(marketId)}
              </Link>
              <RankTag rank={rankOf(marketId, extremes)} />
            </span>
            <span className="block text-sm text-muted">{marketById[marketId].city}</span>
          </div>
          {latest && freshness ? (
            <>
              <div className="text-right md:order-3">
                <Price minor={latest.price.amountMinor} className={`block text-2xl leading-7 ${freshness === 'stale' ? 'text-stale' : ''}`} />
                <span className="text-sm text-muted">{perUnit(basis)}</span>
              </div>
              {/* Nothing else may share this track, or it would squeeze the bar out of proportion. */}
              <div className="col-span-2 md:order-2 md:col-span-1">
                <div
                  data-bar
                  className="grow-in h-6 rounded-r-md transition-[width] duration-500"
                  style={{
                    '--i': i,
                    width: `${(latest.price.amountMinor / max) * 100}%`,
                    backgroundColor: commodityById[commodityId].color,
                    opacity: freshness === 'stale' ? 0.3 : 1,
                  }}
                />
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:order-4 md:col-span-1 md:block">
                <FreshnessTag freshness={freshness} observedAt={latest.observedAt} now={now} />
                <span className="text-sm text-muted md:block">{formatDateTime(latest.observedAt)}</span>
                <span className="md:mt-1 md:block">
                  <StatusTag status={latest.status} />
                </span>
              </div>
            </>
          ) : (
            <div className="text-right text-sm text-muted md:col-span-3 md:text-left">
              No reports yet.{' '}
              <Link to={reportLink(commodityId, basis, marketId)} className="link">
                Add a price
              </Link>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
