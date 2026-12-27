/** Core entities. These mirror what an API would return: no UI concerns here. */

export type CommodityId = 'tomatoes' | 'onions' | 'pepper'
export type MarketId = 'makola' | 'kaneshie' | 'kejetia' | 'kumasi-central' | 'techiman'
export type UnitId = 'olonka' | 'crate' | 'sack' | 'kg'
export type TransactionType = 'retail' | 'wholesale'
export type ReportStatus = 'verified' | 'pending' | 'unverified'
export type Freshness = 'recent' | 'aging' | 'stale'

export interface Commodity {
  id: CommodityId
  name: string
  color: string
  /** Units this commodity is actually sold in. */
  units: UnitId[]
  /** The unit shown on the price board for each sale type. */
  boardUnit: Record<TransactionType, UnitId>
}

export interface Market {
  id: MarketId
  name: string
  city: string
}

/** Where a market is. Kept on the server, so a pin can be corrected without a new release. */
export interface MarketLocation {
  marketId: MarketId
  latitude: number
  longitude: number
  /** Something to know before travelling there. */
  note?: string
}

export interface Unit {
  id: UnitId
  /** Follows "per", e.g. "per olonka". */
  label: string
  description: string
}

/** Integer pesewas, so arithmetic never hits floating-point rounding. */
export interface Money {
  amountMinor: number
  currency: 'GHS'
}

export interface Contributor {
  id: string
  displayName: string
}

export interface PriceReport {
  id: string
  commodityId: CommodityId
  marketId: MarketId
  price: Money
  unitId: UnitId
  transactionType: TransactionType
  /** ISO 8601 UTC. When the contributor saw the price in the market. */
  observedAt: string
  /** ISO 8601 UTC. When the report reached MarketPrice. */
  submittedAt: string
  status: ReportStatus
  contributor: Contributor
  notes?: string
}

/** What the client sends. The server owns id, submittedAt, status and contributor. */
export interface NewPriceReport {
  /** Generated once per form, so a backend can drop retried requests. */
  idempotencyKey: string
  commodityId: CommodityId
  marketId: MarketId
  price: Money
  unitId: UnitId
  transactionType: TransactionType
  observedAt: string
  notes?: string
}

/**
 * The terms a price is quoted on. Two prices are comparable only when the
 * commodity and the whole basis match: a retail olonka is not a wholesale crate.
 */
export interface PriceBasis {
  unitId: UnitId
  transactionType: TransactionType
}
