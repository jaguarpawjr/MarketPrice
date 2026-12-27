import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { COMMODITIES, commodityById, isCommodityId, isMarketId, isTransactionType, isUnitId, MARKETS, marketById, TRANSACTION_TYPES, unitById, UNITS } from '../domain/catalog'
import { latestByMarket } from '../domain/prices'
import type { PriceReport } from '../domain/types'
import { findLikelyDuplicate, MAX_NOTES, validateReport, type ReportErrors, type ReportField, type ReportFormValues } from '../domain/validation'
import { formatAge, formatMoney, perUnit, toGhanaInput } from '../lib/format'
import { useReports } from '../state/reportsContext'
import { ChoiceGroup, FieldError } from './ChoiceGroup'
import { CommodityPhoto } from './CommodityPhoto'

/** Visual order, used to send focus to the first problem. */
const FIELD_ORDER: ReportField[] = ['commodityId', 'marketId', 'unitId', 'transactionType', 'price', 'observedAt', 'notes']

interface Props {
  initial: Partial<ReportFormValues>
  onSubmitted: (report: PriceReport) => void
}

export function ReportForm({ initial, onSubmitted }: Props) {
  const { reports, submit } = useReports()
  const formRef = useRef<HTMLFormElement>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [errors, setErrors] = useState<ReportErrors>({})
  const [phase, setPhase] = useState<'editing' | 'duplicate' | 'sending' | 'failed'>('editing')
  const [values, setValues] = useState<ReportFormValues>({
    commodityId: '', marketId: '', price: '', unitId: '', transactionType: '', observedAt: '', notes: '', ...initial,
  })

  function set(field: ReportField, value: string) {
    // An edited report is a new report. Only an unchanged one may be retried under the same key.
    setIdempotencyKey(crypto.randomUUID())
    setValues((current) => {
      const next = { ...current, [field]: value }
      // A unit that the newly chosen commodity is not sold in must be picked again.
      if (field === 'commodityId' && isCommodityId(value) && isUnitId(next.unitId) && !commodityById[value].units.includes(next.unitId)) {
        next.unitId = ''
      }
      return next
    })
    setErrors((current) => ({ ...current, [field]: undefined }))
    setPhase('editing')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (phase === 'sending') return
    const result = validateReport(values, Date.now())
    if (!result.ok) {
      setErrors(result.errors)
      const first = FIELD_ORDER.find((f) => result.errors[f])
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setErrors({})
    if (phase !== 'duplicate' && findLikelyDuplicate(result.report, reports)) {
      setPhase('duplicate')
      return
    }
    setPhase('sending')
    try {
      onSubmitted(await submit({ ...result.report, idempotencyKey }))
    } catch {
      setPhase('failed')
    }
  }

  const units = isCommodityId(values.commodityId) ? commodityById[values.commodityId].units.map((id) => unitById[id]) : UNITS

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="panel flex flex-col gap-6 p-4 sm:p-6">
      <ChoiceGroup
        legend="Commodity"
        name="commodityId"
        choices={COMMODITIES.map((c) => ({ value: c.id, label: <><CommodityPhoto id={c.id} className="-my-1 size-6 sm:size-8" />{c.name}</> }))}
        value={isCommodityId(values.commodityId) ? values.commodityId : ''}
        onChange={(v) => set('commodityId', v)}
        error={errors.commodityId}
      />
      <Field id="marketId" label="Market" error={errors.marketId}>
        <select
          id="marketId"
          name="marketId"
          className="field"
          value={values.marketId}
          onChange={(e) => set('marketId', e.target.value)}
          {...describedBy('marketId', errors.marketId)}
        >
          <option value="">Choose a market</option>
          {MARKETS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}, {m.city}
            </option>
          ))}
        </select>
      </Field>
      <ChoiceGroup
        legend="The price is for one"
        name="unitId"
        choices={units.map((u) => ({ value: u.id, label: u.label }))}
        value={isUnitId(values.unitId) ? values.unitId : ''}
        onChange={(v) => set('unitId', v)}
        error={errors.unitId}
      />
      <ChoiceGroup
        legend="Sale type"
        name="transactionType"
        choices={TRANSACTION_TYPES.map((t) => ({ value: t.id, label: t.label, detail: t.description }))}
        value={isTransactionType(values.transactionType) ? values.transactionType : ''}
        onChange={(v) => set('transactionType', v)}
        error={errors.transactionType}
      />
      <Field id="price" label="Price in Ghana cedis" hint={<LatestComparable values={values} />} error={errors.price}>
        <div className="flex max-w-60 items-stretch">
          <span className="flex items-center rounded-l-md border border-r-0 border-control bg-wash px-3 font-semibold" aria-hidden="true">
            GH₵
          </span>
          <input
            id="price"
            name="price"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            className="field figures rounded-l-none"
            value={values.price}
            onChange={(e) => set('price', e.target.value)}
            {...describedBy('price', errors.price, true)}
          />
        </div>
      </Field>
      <Field
        id="observedAt"
        label="When did you see this price?"
        hint="Ghana time (GMT). This can be earlier than now."
        error={errors.observedAt}
      >
        <div className="flex flex-wrap gap-2">
          <input
            id="observedAt"
            name="observedAt"
            type="datetime-local"
            className="field max-w-60"
            value={values.observedAt}
            onChange={(e) => set('observedAt', e.target.value)}
            {...describedBy('observedAt', errors.observedAt, true)}
          />
          <button type="button" className="btn btn-outline" onClick={() => set('observedAt', toGhanaInput(Date.now()))}>
            Use current time
          </button>
        </div>
      </Field>
      <Field
        id="notes"
        label="Notes (optional)"
        hint={`Quality, size or anything that affects the price. ${values.notes.length} of ${MAX_NOTES} characters.`}
        error={errors.notes}
      >
        <textarea
          id="notes"
          name="notes"
          rows={3}
          className="field py-2"
          value={values.notes}
          onChange={(e) => set('notes', e.target.value)}
          {...describedBy('notes', errors.notes, true)}
        />
      </Field>

      <div>
        <div role="alert" className="not-empty:mb-4">
          {phase === 'duplicate' && (
            <p className="rounded-md bg-wash p-3">
              <strong>This price is already reported.</strong> Someone reported the same price in this market within an
              hour of that time. Submit again if yours is a separate sighting.
            </p>
          )}
          {phase === 'failed' && (
            <p className="rounded-md bg-danger-wash p-3">
              <strong>Your report was not sent.</strong> What you entered is still here. Try submitting again.
            </p>
          )}
        </div>
        <button type="submit" className="btn btn-board w-full sm:w-fit sm:px-8" disabled={phase === 'sending'}>
          {phase === 'sending' ? 'Submitting…' : phase === 'duplicate' ? 'Submit anyway' : 'Submit report'}
        </button>
      </div>
    </form>
  )
}

/** Shows the current price on the same terms, so a wrong unit or an extra zero stands out. */
function LatestComparable({ values }: { values: ReportFormValues }) {
  const { reports, now } = useReports()
  const { commodityId, marketId, unitId, transactionType } = values
  if (!isCommodityId(commodityId) || !isMarketId(marketId) || !isUnitId(unitId) || !isTransactionType(transactionType)) {
    return 'Enter the price for one unit, not the total you paid.'
  }
  const latest = latestByMarket(reports, commodityId, { unitId, transactionType }, now).find((p) => p.marketId === marketId)?.latest
  if (!latest) return `Yours will be the first ${transactionType} price ${perUnit({ unitId })} in ${marketById[marketId].name}.`
  return `Latest here: ${formatMoney(latest.price)} ${perUnit({ unitId })}, seen ${formatAge(latest.observedAt, now)}.`
}

function describedBy(id: string, error?: string, hasHint = false) {
  const ids = [hasHint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return { 'aria-invalid': error ? true : undefined, 'aria-describedby': ids || undefined }
}

interface FieldProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  children: ReactNode
}

function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}
