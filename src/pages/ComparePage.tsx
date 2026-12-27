import { ComparisonList } from '../components/ComparisonList'
import { DataBoundary } from '../components/DataBoundary'
import { EmptyState } from '../components/EmptyState'
import { OtherUnits } from '../components/OtherUnits'
import { Container, PageHeader } from '../components/Page'
import { BasisPicker, CommodityPicker } from '../components/pickers'
import { commodityById, isCommodityId, isMarketId, MARKETS, shortMarketName } from '../domain/catalog'
import { availableBases, basisKey, findExtremes, isRankable, latestByMarket, type PriceExtremes } from '../domain/prices'
import type { MarketId, PriceBasis } from '../domain/types'
import { formatBasis, formatMinor, perUnit } from '../lib/format'
import { parseBasis } from '../lib/links'
import { useQueryParams } from '../lib/useQueryParams'
import { usePageTitle } from '../lib/usePageTitle'
import { useReports } from '../state/reportsContext'

export function ComparePage() {
  usePageTitle('Compare markets')
  return (
    <Container>
      <PageHeader title="Compare markets">
        <p>See where the same commodity, in the same unit, is reported lowest and highest.</p>
      </PageHeader>
      <DataBoundary>
        <Comparison />
      </DataBoundary>
    </Container>
  )
}

function parseMarkets(value: string | null): MarketId[] {
  if (value === null) return MARKETS.map((m) => m.id)
  return value.split(',').filter(isMarketId)
}

function Comparison() {
  const { reports, now } = useReports()
  const [params, update] = useQueryParams()

  const commodityParam = params.get('commodity')
  const commodityId = isCommodityId(commodityParam) ? commodityParam : 'tomatoes'
  const bases = availableBases(reports, commodityId)
  const basis = parseBasis(params.get('basis')) ?? bases[0] ?? { unitId: 'olonka', transactionType: 'retail' }
  const markets = parseMarkets(params.get('markets'))
  const includeAll = params.get('all') === '1'

  const prices = latestByMarket(reports, commodityId, basis, now).filter((p) => markets.includes(p.marketId))
  const extremes = findExtremes(prices, includeAll)
  const reported = prices.filter((p) => p.latest)
  const hasUnranked = reported.some((p) => !isRankable(p))
  const selectBasis = (b: PriceBasis) => update({ basis: basisKey(b) })

  const toggleMarket = (id: MarketId) => {
    const next = MARKETS.map((m) => m.id).filter((m) => (m === id ? !markets.includes(m) : markets.includes(m)))
    update({ markets: next.length === MARKETS.length ? null : next.join(',') })
  }

  return (
    <>
      <div className="mb-6 grid gap-5 lg:grid-cols-[auto_1fr] lg:gap-x-10">
        <CommodityPicker value={commodityId} onChange={(id) => update({ commodity: id, basis: null })} />
        <BasisPicker bases={bases} value={basis} onChange={selectBasis} />
        <fieldset className="lg:col-span-2">
          <legend className="mb-1.5 font-semibold">Markets</legend>
          <div className="flex flex-wrap gap-x-5">
            {MARKETS.map((m) => (
              <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-board"
                  checked={markets.includes(m.id)}
                  onChange={() => toggleMarket(m.id)}
                />
                {shortMarketName(m.id)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {markets.length === 0 ? (
        <EmptyState title="No markets selected">
          <p>Tick at least two markets above to compare their prices.</p>
        </EmptyState>
      ) : reported.length === 0 ? (
        <EmptyState title="No prices to compare">
          <p>
            Nobody has reported {commodityById[commodityId].name.toLowerCase()} {formatBasis(basis)}, in these markets.
            Choose another unit or market.
          </p>
        </EmptyState>
      ) : (
        <>
          <Summary extremes={extremes} basis={basis} rankedCount={reported.filter((p) => includeAll || isRankable(p)).length} />
          {hasUnranked && (
            <label className="mb-3 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-board"
                checked={includeAll}
                onChange={() => update({ all: includeAll ? null : '1' })}
              />
              Also rank prices that are stale or not verified
            </label>
          )}
          <ComparisonList commodityId={commodityId} basis={basis} prices={prices} extremes={extremes} />
        </>
      )}
      <OtherUnits commodityId={commodityId} current={basis} bases={bases} onSelect={selectBasis} />
    </>
  )
}

interface SummaryProps {
  extremes: PriceExtremes | null
  basis: PriceBasis
  rankedCount: number
}

function Summary({ extremes, basis, rankedCount }: SummaryProps) {
  if (!extremes) {
    return (
      <p className="mb-3 text-lg" role="status">
        {rankedCount < 2
          ? 'There are not enough current, verified prices here to name a lowest and highest.'
          : 'All ranked prices are the same.'}
      </p>
    )
  }
  const names = (ids: MarketId[]) => ids.map(shortMarketName).join(' and ')
  return (
    <div className="mb-3 max-w-3xl" role="status">
      <p className="text-lg">
        <strong>{names(extremes.lowest)}</strong> is lowest at <strong>{formatMinor(extremes.lowMinor)}</strong>, and{' '}
        <strong>{names(extremes.highest)}</strong> is highest at <strong>{formatMinor(extremes.highMinor)}</strong>. The gap
        is <strong>{formatMinor(extremes.highMinor - extremes.lowMinor)}</strong> {perUnit(basis)}.
      </p>
      <p className="mt-1 text-muted">Transport is not included, so the lowest price may not be the cheapest option for you.</p>
    </div>
  )
}
