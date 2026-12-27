import { COMMODITIES, unitById } from '../domain/catalog'
import { basisKey, sameBasis } from '../domain/prices'
import type { CommodityId, PriceBasis } from '../domain/types'
import { parseBasis } from '../lib/links'
import { ChoiceGroup } from './ChoiceGroup'
import { CommodityPhoto } from './CommodityPhoto'

const TYPE_LABEL = { retail: 'Retail', wholesale: 'Wholesale' } as const

interface CommodityPickerProps {
  value: CommodityId
  onChange: (id: CommodityId) => void
}

export const CommodityPicker = ({ value, onChange }: CommodityPickerProps) => (
  <ChoiceGroup
    legend="Commodity"
    name="commodity"
    choices={COMMODITIES.map((c) => ({ value: c.id, label: (
        <>
          <CommodityPhoto id={c.id} className="-my-1 size-6 sm:size-8" />
          {c.name}
        </>
      ) }))}
    value={value}
    onChange={onChange}
  />
)

interface BasisPickerProps {
  bases: PriceBasis[]
  value: PriceBasis
  onChange: (basis: PriceBasis) => void
}

/** Unit and sale type are one choice because prices only compare when both match. */
export function BasisPicker({ bases, value, onChange }: BasisPickerProps) {
  const shown = bases.some((b) => sameBasis(b, value)) ? bases : [...bases, value]
  return (
    <ChoiceGroup
      legend="Price for"
      name="basis"
      choices={shown.map((b) => ({
        value: basisKey(b),
        label: `One ${unitById[b.unitId].label}`,
        detail: TYPE_LABEL[b.transactionType],
      }))}
      value={basisKey(value)}
      onChange={(key) => {
        const next = parseBasis(key)
        if (next) onChange(next)
      }}
    />
  )
}
