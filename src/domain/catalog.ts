import type { Commodity, CommodityId, Market, MarketId, TransactionType, Unit, UnitId } from './types'

export const COMMODITIES: Commodity[] = [
  { id: 'tomatoes', name: 'Tomatoes', color: '#c8321f', units: ['olonka', 'crate', 'kg'], boardUnit: { retail: 'olonka', wholesale: 'crate' } },
  { id: 'onions', name: 'Onions', color: '#7a3b8f', units: ['olonka', 'sack', 'kg'], boardUnit: { retail: 'olonka', wholesale: 'sack' } },
  { id: 'pepper', name: 'Pepper', color: '#3f7d20', units: ['olonka', 'sack', 'kg'], boardUnit: { retail: 'olonka', wholesale: 'sack' } },
]

export const MARKETS: Market[] = [
  { id: 'makola', name: 'Makola Market', city: 'Accra' },
  { id: 'kaneshie', name: 'Kaneshie Market', city: 'Accra' },
  { id: 'kejetia', name: 'Kejetia Market', city: 'Kumasi' },
  { id: 'kumasi-central', name: 'Kumasi Central Market', city: 'Kumasi' },
  { id: 'techiman', name: 'Techiman Market', city: 'Techiman' },
]

export const UNITS: Unit[] = [
  { id: 'olonka', label: 'olonka', description: 'The standard market measuring tin, sold level or heaped.' },
  { id: 'crate', label: 'crate', description: 'A large wooden tomato crate, as loaded on trucks.' },
  { id: 'sack', label: 'sack', description: 'A full jute or mesh sack, as sold by wholesalers.' },
  { id: 'kg', label: 'kg', description: 'Weighed on a scale.' },
]

export const TRANSACTION_TYPES: { id: TransactionType; label: string; description: string }[] = [
  { id: 'retail', label: 'Retail', description: 'Small quantities, for home use' },
  { id: 'wholesale', label: 'Wholesale', description: 'Bulk quantities, for resale' },
]

function indexById<K extends string, T extends { id: K }>(items: T[]): Record<K, T> {
  return Object.fromEntries(items.map((item) => [item.id, item])) as Record<K, T>
}

export const commodityById = indexById<CommodityId, Commodity>(COMMODITIES)
export const marketById = indexById<MarketId, Market>(MARKETS)
export const unitById = indexById<UnitId, Unit>(UNITS)

/** "Makola Market" is "Makola" wherever the column already says it is a market. */
export const shortMarketName = (id: MarketId) => marketById[id].name.replace(/ Market$/, '')

export const isCommodityId = (v: unknown): v is CommodityId => COMMODITIES.some((c) => c.id === v)
export const isMarketId = (v: unknown): v is MarketId => MARKETS.some((m) => m.id === v)
export const isUnitId = (v: unknown): v is UnitId => UNITS.some((u) => u.id === v)
export const isTransactionType = (v: unknown): v is TransactionType => v === 'retail' || v === 'wholesale'
