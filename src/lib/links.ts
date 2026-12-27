import { isTransactionType, isUnitId } from '../domain/catalog'
import { basisKey } from '../domain/prices'
import type { CommodityId, MarketId, PriceBasis } from '../domain/types'

/** URLs carry the view's selections, so any view can be shared or bookmarked. */
export function compareLink(commodityId: CommodityId, basis: PriceBasis) {
  return `/compare?${new URLSearchParams({ commodity: commodityId, basis: basisKey(basis) })}`
}

export function commodityLink(commodityId: CommodityId, basis?: PriceBasis, marketId?: MarketId) {
  const params = new URLSearchParams({ ...(basis && { basis: basisKey(basis) }), ...(marketId && { market: marketId }) })
  const query = params.toString()
  return `/commodities/${commodityId}${query && `?${query}`}`
}

export function reportLink(commodityId?: CommodityId, basis?: PriceBasis, marketId?: MarketId) {
  const params = new URLSearchParams({
    ...(commodityId && { commodity: commodityId }),
    ...(basis && { basis: basisKey(basis) }),
    ...(marketId && { market: marketId }),
  })
  const query = params.toString()
  return `/report${query && `?${query}`}`
}

export const mapLink = (marketId: MarketId) => `/map?${new URLSearchParams({ market: marketId })}`

export function parseBasis(value: string | null): PriceBasis | null {
  const [unitId, transactionType] = value?.split('-') ?? []
  return isUnitId(unitId) && isTransactionType(transactionType) ? { unitId, transactionType } : null
}
