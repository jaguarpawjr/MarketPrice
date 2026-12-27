import { marketById, shortMarketName } from '../domain/catalog'
import type { MarketPrice } from '../domain/prices'
import type { MarketId, PriceReport } from '../domain/types'
import { formatMinor, formatMoney } from '../lib/format'
import { useReports } from '../state/reportsContext'
import { FreshnessTag } from './tags'

interface Props {
  prices: MarketPrice[]
  /** Reports in the selected period, for the range column. */
  periodReports: PriceReport[]
  selected: MarketId
  onSelect: (id: MarketId) => void
}

export function MarketBreakdown({ prices, periodReports, selected, onSelect }: Props) {
  const { now } = useReports()
  return (
    <div className="panel overflow-hidden">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Latest price by market. Choose a market to show it on the chart.</caption>
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold sm:px-5">Market</th>
            <th scope="col" className="px-4 py-2.5 text-right font-semibold">Latest</th>
            <th scope="col" className="hidden px-4 py-2.5 text-right font-semibold md:table-cell">Since previous report</th>
            <th scope="col" className="hidden px-4 py-2.5 text-right font-semibold md:table-cell">Range this period</th>
            <th scope="col" className="hidden px-5 py-2.5 font-semibold md:table-cell">Observed</th>
          </tr>
        </thead>
        <tbody>
          {prices.map(({ marketId, latest, previous, freshness }) => {
            const inPeriod = periodReports.filter((r) => r.marketId === marketId).map((r) => r.price.amountMinor)
            const observed = latest && freshness && (
              <FreshnessTag freshness={freshness} observedAt={latest.observedAt} now={now} />
            )
            return (
              <tr key={marketId} className={`border-line not-last:border-b ${marketId === selected ? 'bg-wash' : ''}`}>
                <th scope="row" className="px-4 py-2 font-normal sm:px-5">
                  <button
                    type="button"
                    disabled={!latest}
                    aria-pressed={marketId === selected}
                    onClick={() => onSelect(marketId)}
                    className="group min-h-11 cursor-pointer text-left disabled:cursor-default"
                  >
                    <span className="block font-semibold underline decoration-control/50 decoration-2 underline-offset-4 group-hover:decoration-board group-disabled:no-underline group-aria-pressed:decoration-board">
                      {shortMarketName(marketId)}
                    </span>
                    <span className="block pt-0.5 text-sm text-muted">{marketById[marketId].city}</span>
                  </button>
                </th>
                <td className="px-4 py-2 text-right">
                  {latest ? (
                    <span className={`display figures text-xl whitespace-nowrap ${freshness === 'stale' ? 'text-stale' : ''}`}>
                      {formatMoney(latest.price)}
                    </span>
                  ) : (
                    <span className="text-sm text-muted">No reports yet</span>
                  )}
                  <span className="block md:hidden">{observed}</span>
                </td>
                <td className="figures hidden px-4 py-2 text-right md:table-cell">
                  {latest && previous ? formatChange(latest.price.amountMinor - previous.price.amountMinor) : 'Not available'}
                </td>
                <td className="figures hidden px-4 py-2 text-right md:table-cell">
                  {inPeriod.length > 0
                    ? `${formatMinor(Math.min(...inPeriod))} to ${formatMinor(Math.max(...inPeriod))}`
                    : 'No reports'}
                </td>
                <td className="hidden px-5 py-2 md:table-cell">{observed}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function formatChange(minor: number) {
  if (minor === 0) return 'No change'
  return `${minor > 0 ? 'Up' : 'Down'} ${formatMinor(Math.abs(minor))}`
}
