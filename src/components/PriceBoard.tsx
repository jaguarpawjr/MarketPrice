import { useState } from 'react'
import { Link } from 'react-router-dom'
import { COMMODITIES, commodityById, MARKETS, marketById, shortMarketName } from '../domain/catalog'
import { findExtremes, latestByMarket, rankOf, type MarketPrice, type PriceExtremes } from '../domain/prices'
import type { CommodityId, PriceBasis, TransactionType } from '../domain/types'
import { perUnit } from '../lib/format'
import { commodityLink, mapLink, reportLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { ChoiceGroup } from './ChoiceGroup'
import { CommodityPhoto } from './CommodityPhoto'
import { Price } from './Price'
import { FreshnessTag, RankTag, StatusTag } from './tags'

interface Column {
  id: CommodityId
  basis: PriceBasis
  prices: MarketPrice[]
  extremes: PriceExtremes | null
}

/** Latest price for every market and commodity: a grid on wide screens, one commodity at a time on phones. */
export function PriceBoard({ transactionType }: { transactionType: TransactionType }) {
  const { reports, now } = useReports()
  const columns: Column[] = COMMODITIES.map(({ id, boardUnit }) => {
    const basis = { unitId: boardUnit[transactionType], transactionType }
    const prices = latestByMarket(reports, id, basis, now)
    return { id, basis, prices, extremes: findExtremes(prices) }
  })
  return (
    <>
      <BoardTable columns={columns} />
      <BoardList columns={columns} />
      <p className="mt-3 text-sm text-muted">
        Lowest and highest count verified prices only, and leave out stale ones.{' '}
        <Link to="/guide" className="link">
          Why?
        </Link>
      </p>
    </>
  )
}

function BoardTable({ columns }: { columns: Column[] }) {
  return (
    <div className="panel hidden overflow-hidden md:block">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Latest reported price in each market</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="w-[22%] px-5 py-3 align-bottom text-sm font-semibold text-muted">
              Market
            </th>
            {columns.map(({ id, basis }, i) => (
              <th key={id} scope="col" className="border-l border-line px-5 py-4">
                <Link to={commodityLink(id, basis)} className="group flex items-center gap-3">
                  <span className="drop shrink-0" style={{ '--i': i }}>
                    <CommodityPhoto id={id} className="size-11 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 lg:size-18" />
                  </span>
                  <span>
                    <span className="display block text-2xl leading-7 group-hover:underline">{commodityById[id].name}</span>
                    <span className="text-sm font-normal text-muted">{perUnit(basis)}</span>
                  </span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MARKETS.map((market, row) => (
            <tr key={market.id} className="rise border-line not-last:border-b" style={{ '--i': row }}>
              <th scope="row" className="px-5 py-3 font-semibold">
                {shortMarketName(market.id)}
                <span className="block text-sm font-normal text-muted">
                  {market.city} ·{' '}
                  <Link to={mapLink(market.id)} className="link" aria-label={`${market.name} on the map`}>
                    Map
                  </Link>
                </span>
              </th>
              {columns.map((column) => (
                <td key={column.id} className="border-l border-line p-0">
                  <PriceCell column={column} price={column.prices[row]!} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BoardList({ columns }: { columns: Column[] }) {
  const [selected, setSelected] = useState<CommodityId>('tomatoes')
  const column = columns.find((c) => c.id === selected)!
  return (
    <div className="md:hidden">
      <ChoiceGroup
        legend="Commodity"
        hideLegend
        name="board-commodity"
        choices={COMMODITIES.map((c) => ({ value: c.id, label: (
            <>
              <CommodityPhoto id={c.id} className="-my-1 size-6" />
              {c.name}
            </>
          ) }))}
        value={selected}
        onChange={setSelected}
      />
      <div className="panel mt-3 overflow-hidden">
        <h2 className="flex items-center gap-2 border-b border-line px-4 py-3">
          <CommodityPhoto key={selected} id={selected} className="drop size-14" />
          <span className="display text-xl">{commodityById[selected].name}</span>
          <span className="text-sm font-normal text-muted">{perUnit(column.basis)}</span>
        </h2>
        <ul key={selected}>
          {column.prices.map((price, i) => (
            <li key={price.marketId} className="rise border-line not-last:border-b" style={{ '--i': i }}>
              <PriceCell column={column} price={price} showMarket />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

interface PriceCellProps {
  column: Column
  price: MarketPrice
  showMarket?: boolean
}

function PriceCell({ column, price, showMarket }: PriceCellProps) {
  const { now } = useReports()
  const { latest, freshness, marketId } = price
  const market = showMarket && (
    <span className="text-left">
      <span className="block font-semibold">{shortMarketName(marketId)}</span>
      <span className="text-sm text-muted">{marketById[marketId].city}</span>
    </span>
  )
  const layout = `flex h-full min-h-19 items-center justify-between gap-3 py-3 transition-colors hover:bg-wash focus-visible:-outline-offset-3 ${showMarket ? 'px-4 text-right' : 'px-5'}`

  if (!latest || !freshness) {
    return (
      <Link to={reportLink(column.id, column.basis, marketId)} className={layout}>
        {market}
        <span className="text-sm text-muted">
          No reports yet
          <span className="block font-medium text-board underline underline-offset-4">Add a price</span>
        </span>
      </Link>
    )
  }
  return (
    <Link to={commodityLink(column.id, column.basis, marketId)} className={layout}>
      {market}
      <span className={showMarket ? 'flex flex-col items-end gap-0.5' : 'flex flex-col gap-0.5'}>
        <span className={`flex flex-wrap items-center gap-x-2 ${showMarket ? 'justify-end' : ''}`}>
          {showMarket && <RankTag rank={rankOf(marketId, column.extremes)} />}
          <Price minor={latest.price.amountMinor} className={`text-2xl leading-7 ${freshness === 'stale' ? 'text-stale' : ''}`} />
          {!showMarket && <RankTag rank={rankOf(marketId, column.extremes)} />}
        </span>
        <span className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${showMarket ? 'justify-end' : ''}`}>
          <FreshnessTag freshness={freshness} observedAt={latest.observedAt} now={now} />
          {latest.status !== 'verified' && <StatusTag status={latest.status} />}
        </span>
      </span>
    </Link>
  )
}
