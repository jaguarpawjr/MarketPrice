import { useState } from 'react'
import { Link } from 'react-router-dom'
import { COMMODITIES, commodityById, MARKETS, marketById, shortMarketName } from '../domain/catalog'
import { findExtremes, latestByMarket, rankOf, type MarketPrice, type PriceExtremes } from '../domain/prices'
import type { CommodityId, PriceBasis, TransactionType } from '../domain/types'
import { formatMoney, perUnit } from '../lib/format'
import { commodityLink, reportLink } from '../lib/links'
import { useReports } from '../state/reportsContext'
import { ChoiceGroup } from './ChoiceGroup'
import { CommodityIcon } from './icons'
import { FreshnessTag, RankTag } from './tags'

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
    </>
  )
}

function BoardTable({ columns }: { columns: Column[] }) {
  return (
    <div className="panel hidden overflow-hidden md:block">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Latest reported price in each market</caption>
        <thead>
          <tr className="border-b-2 border-ink">
            <th scope="col" className="w-[22%] px-5 py-3 align-bottom text-sm font-semibold text-muted">
              Market
            </th>
            {columns.map(({ id, basis }) => (
              <th key={id} scope="col" className="border-l border-line px-5 py-3 align-bottom">
                <Link to={commodityLink(id, basis)} className="group flex items-center gap-2">
                  <CommodityIcon id={id} />
                  <span className="display text-xl group-hover:underline">{commodityById[id].name}</span>
                </Link>
                <span className="text-sm font-normal text-muted">{perUnit(basis)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MARKETS.map((market, row) => (
            <tr key={market.id} className="border-line not-last:border-b">
              <th scope="row" className="px-5 py-3 font-semibold">
                {shortMarketName(market.id)}
                <span className="block text-sm font-normal text-muted">{market.city}</span>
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
    <div className="on-board md:hidden">
      <ChoiceGroup
        legend="Commodity"
        hideLegend
        onBoard
        name="board-commodity"
        choices={COMMODITIES.map((c) => ({ value: c.id, label: c.name }))}
        value={selected}
        onChange={setSelected}
      />
      <div className="panel mt-3 overflow-hidden">
        <h2 className="flex items-center gap-2 border-b-2 border-ink px-4 py-3">
          <CommodityIcon id={selected} />
          <span className="display text-xl">{commodityById[selected].name}</span>
          <span className="text-sm font-normal text-muted">{perUnit(column.basis)}</span>
        </h2>
        <ul>
          {column.prices.map((price) => (
            <li key={price.marketId} className="border-line not-last:border-b">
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
  const layout = `flex h-full min-h-19 items-center justify-between gap-3 py-3 hover:bg-wash/60 focus-visible:-outline-offset-3 ${showMarket ? 'px-4 text-right' : 'px-5'}`

  if (!latest || !freshness) {
    return (
      <Link to={reportLink(column.id, column.basis, marketId)} className={layout}>
        {market}
        <span className="text-sm text-muted">
          No reports yet
          <span className="block font-semibold text-board underline underline-offset-4">Add a price</span>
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
          <span className={`display figures text-[1.375rem] leading-7 whitespace-nowrap ${freshness === 'stale' ? 'text-stale' : ''}`}>
            {formatMoney(latest.price)}
          </span>
          {!showMarket && <RankTag rank={rankOf(marketId, column.extremes)} />}
        </span>
        <FreshnessTag freshness={freshness} observedAt={latest.observedAt} now={now} />
      </span>
    </Link>
  )
}
