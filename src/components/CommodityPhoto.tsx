import onions from '../assets/produce/onions.webp'
import pepper from '../assets/produce/pepper.webp'
import tomatoes from '../assets/produce/tomatoes.webp'
import type { CommodityId } from '../domain/types'

const PHOTOS: Record<CommodityId, string> = { tomatoes, onions, pepper }

/** Decorative: the commodity's name is always written beside it. Photo credits are on the guide page. */
export const CommodityPhoto = ({ id, className = 'size-8' }: { id: CommodityId; className?: string }) => (
  <img src={PHOTOS[id]} alt="" width="384" height="384" draggable={false} className={`shrink-0 object-contain ${className}`} />
)
