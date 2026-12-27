import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { DataBoundary } from '../components/DataBoundary'
import { EmptyState } from '../components/EmptyState'
import { CommodityPhoto } from '../components/CommodityPhoto'
import { MarketBreakdown } from '../components/MarketBreakdown'
import { Container } from '../components/Page'
import { BasisPicker, CommodityPicker } from '../components/pickers'
import { Price } from '../components/Price'
import { ReportHistory } from '../components/ReportHistory'
import { FreshnessTag, StatusTag } from '../components/tags'
import { TrendChart } from '../components/TrendChart'
import { commodityById, isCommodityId, isMarketId, marketById } from '../domain/catalog'
import { DAY, getFreshness } from '../domain/freshness'
import { availableBases, basisKey, latestByMarket, selectReports } from '../domain/prices'
import type { CommodityId, PriceReport } from '../domain/types'
import { formatBasis, formatDateTime } from '../lib/format'
import { compareLink, mapLink, parseBasis, reportLink } from '../lib/links'
import { useQueryParams } from '../lib/useQueryParams'
import { usePageTitle } from '../lib/usePageTitle'
import { useReports } from '../state/reportsContext'
import { NotFoundPage } from './NotFoundPage'

const PERIODS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
] as const

export function CommodityPage() {
  const { commodityId } = useParams()
  return isCommodityId(commodityId) ? <CommodityView commodityId={commodityId} /> : <NotFoundPage />
}

function CommodityView({ commodityId }: { commodityId: CommodityId }) {
  const { name } = commodityById[commodityId]
  const navigate = useNavigate()
  usePageTitle(`${name} prices and trends`)
  return (
    <Container>
      <div className="flex flex-col gap-5 pt-8 pb-6 md:flex-row md:items-end md:justify-between">
        <h1 className="display flex items-center gap-3 text-4xl sm:text-5xl">
          <CommodityPhoto key={commodityId} id={commodityId} className="drop size-16 sm:size-24" />
          {name}
        </h1>
        <CommodityPicker value={commodityId} onChange={(id) => navigate(`/commodities/${id}`)} />
      </div>
      <DataBoundary>
        <CommodityDetails commodityId={commodityId} />
      </DataBoundary>
    </Container>
  )
}

function CommodityDetails({ commodityId }: { commodityId: CommodityId }) {
  const { reports, now } = useReports()
  const [params, update] = useQueryParams()

  const bases = availableBases(reports, commodityId)
  const basis = parseBasis(params.get('basis')) ?? bases[0] ?? { unitId: 'olonka', transactionType: 'retail' }
  const period = PERIODS.find((p) => p.value === params.get('days'))?.value ?? '30'
  const start = now - Number(period) * DAY

  const all = selectReports(reports, commodityId, basis)
  const marketParam = params.get('market')
  const market = isMarketId(marketParam) ? marketParam : (all[0]?.marketId ?? 'makola')
  const prices = latestByMarket(reports, commodityId, basis, now)
  const latest = prices.find((p) => p.marketId === market)?.latest
  const inPeriod = all.filter((r) => Date.parse(r.observedAt) >= start)
  const marketInPeriod = inPeriod.filter((r) => r.marketId === market)
  const marketName = marketById[market].name

  return (
    <>
      <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:gap-10">
        <BasisPicker bases={bases} value={basis} onChange={(b) => update({ basis: basisKey(b) })} />
        <ChoiceGroup
          legend="Period"
          name="days"
          choices={[...PERIODS]}
          value={period}
          onChange={(days) => update({ days })}
        />
      </div>

      {all.length === 0 ? (
        <EmptyState title="No reports in this unit">
          <p>
            Nobody has reported {commodityById[commodityId].name.toLowerCase()} {formatBasis(basis)}.{' '}
            <Link to={reportLink(commodityId, basis)} className="link">
              Report a price
            </Link>
          </p>
        </EmptyState>
      ) : (
        <>
          <section className="panel p-4 sm:p-6" aria-label={`Price trend in ${marketName}`}>
            <LatestPrice report={latest} now={now} marketName={marketName} />
            {inPeriod.length > 0 ? (
              <TrendChart
                commodityId={commodityId}
                basis={basis}
                reports={inPeriod}
                focusMarket={market}
                start={start}
                end={now}
              />
            ) : (
              <p className="py-10 text-muted">No reports in this period. Choose a longer one.</p>
            )}
            {inPeriod.length > 0 && marketInPeriod.length === 0 && (
              <p className="mt-2 text-sm text-muted">
                {marketName} has no reports in this period, so only other markets are drawn.
              </p>
            )}
          </section>

          <section aria-labelledby="markets-heading" className="reveal mt-10">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 id="markets-heading" className="display text-2xl">
                By market
              </h2>
              <Link to={compareLink(commodityId, basis)} className="link py-1">
                Compare side by side
              </Link>
            </div>
            <MarketBreakdown
              prices={prices}
              periodReports={inPeriod}
              selected={market}
              onSelect={(id) => update({ market: id })}
            />
          </section>

          {marketInPeriod.length > 0 && (
            <section aria-labelledby="history-heading" className="reveal mt-10">
              <h2 id="history-heading" className="display mb-3 text-2xl">
                Reports from {marketName}, last {period} days
              </h2>
              <ReportHistory
                key={`${market}-${basisKey(basis)}-${period}`}
                reports={marketInPeriod}
                caption={`Prices ${formatBasis(basis)}`}
              />
            </section>
          )}
        </>
      )}
    </>
  )
}

interface LatestPriceProps {
  report: PriceReport | null | undefined
  now: number
  marketName: string
}

function LatestPrice({ report, now, marketName }: LatestPriceProps) {
  if (!report) return <p className="mb-6 text-muted">{marketName} has no reports in this unit yet.</p>
  return (
    <div className="mb-6">
      <h2 className="font-semibold">Latest reported price, {marketName}</h2>
      <p className="my-1 flex flex-wrap items-baseline gap-x-3">
        <Price minor={report.price.amountMinor} className="text-4xl sm:text-5xl" testId="latest-price" />
        <span className="text-lg text-muted">{formatBasis(report)}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <FreshnessTag freshness={getFreshness(report.observedAt, now)} observedAt={report.observedAt} now={now} />
        <StatusTag status={report.status} />
        <span className="text-sm text-muted">
          Observed {formatDateTime(report.observedAt)}, submitted {formatDateTime(report.submittedAt)}
        </span>
        <Link to={mapLink(report.marketId)} className="link py-1 text-sm">
          See {marketName} on the map
        </Link>
      </div>
    </div>
  )
}
