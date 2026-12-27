import { lazy, Suspense, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { DataBoundary } from '../components/DataBoundary'
import { Container, PageHeader } from '../components/Page'
import { CommodityPicker } from '../components/pickers'
import { Price } from '../components/Price'
import { FreshnessTag, StatusTag } from '../components/tags'
import { commodityById, isCommodityId, isMarketId, marketById, TRANSACTION_TYPES } from '../domain/catalog'
import { latestByMarket } from '../domain/prices'
import type { MarketId, MarketLocation } from '../domain/types'
import { formatBasis, formatMoney, perUnit } from '../lib/format'
import { commodityLink, reportLink } from '../lib/links'
import { usePageTitle } from '../lib/usePageTitle'
import { useQueryParams } from '../lib/useQueryParams'
import { useReports } from '../state/reportsContext'

/** The map library is only downloaded by people who open this page. */
const MarketMap = lazy(() => import('../components/MarketMap').then((m) => ({ default: m.MarketMap })))

export function MapPage() {
  usePageTitle('Market map')
  return (
    <Container>
      <PageHeader title="Find the markets">
        <p>See where each market is and its latest reported price. Choose a pin or a market to zoom in.</p>
      </PageHeader>
      <DataBoundary>
        <Markets />
      </DataBoundary>
    </Container>
  )
}

function Markets() {
  const { reports, locations, now } = useReports()
  const [params, update] = useQueryParams()
  const commodityParam = params.get('commodity')
  const commodityId = isCommodityId(commodityParam) ? commodityParam : 'tomatoes'
  const transactionType = params.get('type') === 'wholesale' ? 'wholesale' : 'retail'
  const marketParam = params.get('market')
  const selected = isMarketId(marketParam) ? marketParam : null
  const unitId = commodityById[commodityId].boardUnit[transactionType]
  const basis = useMemo(() => ({ unitId, transactionType }) as const, [unitId, transactionType])

  const prices = useMemo(() => latestByMarket(reports, commodityId, basis, now), [reports, commodityId, basis, now])
  const pins = useMemo(
    () =>
      locations.map((location) => {
        const latest = prices.find((p) => p.marketId === location.marketId)?.latest
        return { location, label: latest ? formatMoney(latest.price) : 'No reports yet' }
      }),
    [locations, prices],
  )
  const select = useCallback((id: MarketId | null) => update({ market: id }), [update])

  return (
    <>
      <div className="mb-5 flex flex-col gap-5 md:flex-row md:gap-10">
        <CommodityPicker value={commodityId} onChange={(id) => update({ commodity: id === 'tomatoes' ? null : id })} />
        <ChoiceGroup
          legend="Sale type"
          name="type"
          choices={TRANSACTION_TYPES.map((t) => ({ value: t.id, label: t.label }))}
          value={transactionType}
          onChange={(type) => update({ type: type === 'retail' ? null : type })}
        />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <Suspense fallback={<div role="status" className="panel h-[46vh] min-h-72 animate-pulse lg:h-[34rem]"><span className="sr-only">Loading the map</span></div>}>
          <MarketMap pins={pins} selected={selected} onSelect={select} />
        </Suspense>
        <section aria-labelledby="map-list-heading">
          <div className="mb-3 flex min-h-8 items-baseline justify-between gap-4">
            <h2 id="map-list-heading" className="display text-2xl">
              {commodityById[commodityId].name} <span className="text-muted">{perUnit(basis)}</span>
            </h2>
            {selected && (
              <button type="button" className="link cursor-pointer py-1 text-sm" onClick={() => select(null)}>
                Show all markets
              </button>
            )}
          </div>
          <ul className="panel overflow-hidden">
            {prices.map(({ marketId, latest, freshness }, i) => {
              const { name, city } = marketById[marketId]
              const location = locations.find((l) => l.marketId === marketId)
              const isSelected = marketId === selected
              return (
                <li key={marketId} data-place={marketId} className={`rise border-line not-last:border-b ${isSelected ? 'bg-wash' : ''}`} style={{ '--i': i }}>
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => select(isSelected ? null : marketId)}
                    className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-wash focus-visible:-outline-offset-3"
                  >
                    <span>
                      <span className="block font-semibold">{name}</span>
                      <span className="text-sm text-muted">{city}</span>
                    </span>
                    {latest ? (
                      <Price minor={latest.price.amountMinor} className={`text-xl ${freshness === 'stale' ? 'text-stale' : ''}`} />
                    ) : (
                      <span className="text-sm text-muted">No reports yet</span>
                    )}
                  </button>
                  {isSelected && (
                    <div className="rise flex flex-col gap-3 px-4 pb-4 text-sm">
                      {latest && freshness && (
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{formatBasis(basis)}</span>
                          <FreshnessTag freshness={freshness} observedAt={latest.observedAt} now={now} />
                          <StatusTag status={latest.status} />
                        </p>
                      )}
                      {location?.note && <p className="rounded-md bg-white p-3">{location.note}</p>}
                      <p className="flex flex-wrap gap-2">
                        {location && (
                          <a href={directionsLink(location)} target="_blank" rel="noreferrer" className="btn btn-board">
                            Directions<span className="sr-only"> to {name} in Google Maps, opens a new tab</span>
                          </a>
                        )}
                        <Link
                          to={latest ? commodityLink(commodityId, basis, marketId) : reportLink(commodityId, basis, marketId)}
                          className="btn btn-outline"
                        >
                          {latest ? 'See the trend' : 'Add a price'}
                        </Link>
                      </p>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-sm text-muted">
            Locations come from OpenStreetMap. Large markets have many entrances, so a pin marks the site and not a gate.
          </p>
        </section>
      </div>
    </>
  )
}

const directionsLink = ({ latitude, longitude }: MarketLocation) =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
