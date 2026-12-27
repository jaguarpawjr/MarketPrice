import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataBoundary } from '../components/DataBoundary'
import { Container, PageHeader } from '../components/Page'
import { ReportConfirmation } from '../components/ReportConfirmation'
import { ReportForm } from '../components/ReportForm'
import { IS_DEMO } from '../data/httpRepository'
import type { PriceReport } from '../domain/types'
import { parseBasis } from '../lib/links'
import { usePageTitle } from '../lib/usePageTitle'

export function ReportPage() {
  usePageTitle('Report a price')
  const [params, setParams] = useSearchParams()
  const [submitted, setSubmitted] = useState<PriceReport | null>(null)
  const basis = parseBasis(params.get('basis'))

  const reportAnother = () => {
    setParams({}, { replace: true })
    setSubmitted(null)
  }

  return (
    <Container>
      <PageHeader title="Report a price">
        <p>Tell others what you saw in the market today or in the last few days.</p>
      </PageHeader>
      <div className="grid items-start gap-8 lg:grid-cols-[1.7fr_1fr]">
        <DataBoundary>
          {submitted ? (
            <ReportConfirmation report={submitted} onReportAnother={reportAnother} />
          ) : (
            <ReportForm
              onSubmitted={setSubmitted}
              initial={{
                commodityId: params.get('commodity') ?? '',
                marketId: params.get('market') ?? '',
                unitId: basis?.unitId ?? '',
                transactionType: basis?.transactionType ?? '',
              }}
            />
          )}
        </DataBoundary>
        <aside className="rounded-xl bg-sky p-5">
          <h2 className="display text-xl">What happens to your report</h2>
          <ul className="mt-2 flex flex-col gap-2">
            <li>It shows up straight away, marked as pending review.</li>
            <li>It counts as the latest price only if nobody has seen a newer one.</li>
            <li>It is not named lowest or highest until it is verified.</li>
            <li>
              {IS_DEMO
                ? 'This is a demo, so it is saved only in this browser. Nobody else can see it.'
                : 'It is saved, and everyone who uses this copy of MarketPrice can see it. Leave out names and phone numbers.'}
            </li>
          </ul>
        </aside>
      </div>
    </Container>
  )
}
