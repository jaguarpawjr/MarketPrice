import { basisKey, latestByMarket, sameBasis } from '../domain/prices'
import type { CommodityId, PriceBasis } from '../domain/types'
import { unitById } from '../domain/catalog'
import { formatMinor } from '../lib/format'
import { useReports } from '../state/reportsContext'

interface Props {
  commodityId: CommodityId
  current: PriceBasis
  bases: PriceBasis[]
  onSelect: (basis: PriceBasis) => void
}

/** Prices on other terms, kept apart because there is no reliable conversion between them. */
export function OtherUnits({ commodityId, current, bases, onSelect }: Props) {
  const { reports, now } = useReports()
  const others = bases.filter((b) => !sameBasis(b, current))
  if (others.length === 0) return null
  return (
    <section aria-labelledby="other-units" className="mt-10">
      <h2 id="other-units" className="display text-2xl">
        Reported in other units
      </h2>
      <p className="mt-1 mb-3 max-w-2xl text-muted">
        These are not ranked against the prices above. How much fits in an olonka, crate or sack varies, so we do not
        convert between them.
      </p>
      <ul className="panel">
        {others.map((basis) => {
          const minors = latestByMarket(reports, commodityId, basis, now).flatMap((p) =>
            p.latest ? [p.latest.price.amountMinor] : [],
          )
          const low = Math.min(...minors)
          const high = Math.max(...minors)
          return (
            <li key={basisKey(basis)} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-line px-4 py-3 not-last:border-b sm:px-5">
              <span className="w-44 font-semibold">
                One {unitById[basis.unitId].label}, {basis.transactionType}
              </span>
              <span className="figures">{low === high ? formatMinor(low) : `${formatMinor(low)} to ${formatMinor(high)}`}</span>
              <span className="text-sm text-muted">
                {minors.length} {minors.length === 1 ? 'market' : 'markets'}
              </span>
              <button type="button" className="link ml-auto cursor-pointer py-2" onClick={() => onSelect(basis)}>
                Compare these
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
