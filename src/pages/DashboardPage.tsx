import { Link } from 'react-router-dom'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { DataBoundary } from '../components/DataBoundary'
import { EmptyState } from '../components/EmptyState'
import { LatestSubmissions } from '../components/LatestSubmissions'
import { Container } from '../components/Page'
import { PriceBoard } from '../components/PriceBoard'
import { PriceGaps } from '../components/PriceGaps'
import { TRANSACTION_TYPES } from '../domain/catalog'
import { useQueryParams } from '../lib/useQueryParams'
import { usePageTitle } from '../lib/usePageTitle'
import { useReports } from '../state/reportsContext'

export function DashboardPage() {
  usePageTitle('Latest reported prices')
  const { status, reports } = useReports()
  const [params, update] = useQueryParams()
  const transactionType = params.get('type') === 'wholesale' ? 'wholesale' : 'retail'

  return (
    <>
      <div className="bg-linear-to-b from-sky to-ground pt-6 pb-24 md:pt-8">
        <Container className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="display text-3xl sm:text-4xl">Latest prices from the market</h1>
            <p className="mt-2 max-w-xl text-muted">
              Reported by traders in Accra, Kumasi and Techiman. These are not official prices.
            </p>
          </div>
          <div className="shrink-0">
            <ChoiceGroup
              legend="Sale type"
              hideLegend
              name="type"
              choices={TRANSACTION_TYPES.map((t) => ({ value: t.id, label: t.label }))}
              value={transactionType}
              onChange={(type) => update({ type: type === 'retail' ? null : type })}
            />
          </div>
        </Container>
      </div>
      <Container className="-mt-18">
        <DataBoundary>
          {status === 'ready' && reports.length === 0 ? (
            <EmptyState title="No prices reported yet">
              <p>Reports appear here as soon as someone adds one.</p>
              <Link to="/report" className="btn btn-board mt-4">
                Report a price
              </Link>
            </EmptyState>
          ) : (
            <>
              <PriceBoard transactionType={transactionType} />
              <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
                <LatestSubmissions />
                <PriceGaps transactionType={transactionType} />
              </div>
            </>
          )}
        </DataBoundary>
      </Container>
    </>
  )
}
