import type { ReactNode } from 'react'
import { Container, PageHeader } from '../components/Page'
import { FreshnessLabel, StatusTag } from '../components/tags'
import { UNITS } from '../domain/catalog'
import { AGING_MAX_MS, DAY, RECENT_MAX_MS } from '../domain/freshness'
import { usePageTitle } from '../lib/usePageTitle'

const recentDays = RECENT_MAX_MS / DAY
const agingDays = AGING_MAX_MS / DAY

const COMMONS = 'https://commons.wikimedia.org/wiki/File:'
const PHOTO_CREDITS = [
  { title: 'Tomato', author: 'Willis Lam', page: `${COMMONS}Tomato_(41282993051).jpg`, license: 'CC BY-SA 2.0', licensePage: 'https://creativecommons.org/licenses/by-sa/2.0' },
  { title: 'Red Onion on White', author: 'Colin', page: `${COMMONS}Red_Onion_on_White.JPG`, license: 'CC BY-SA 3.0', licensePage: 'https://creativecommons.org/licenses/by-sa/3.0' },
  { title: 'A Scotch Bonnet', author: 'Thegeeb', page: `${COMMONS}A_Scotch_Bonnet.jpg`, license: 'CC BY-SA 4.0', licensePage: 'https://creativecommons.org/licenses/by-sa/4.0' },
]

export function GuidePage() {
  usePageTitle('How to read these prices')
  return (
    <Container>
      <PageHeader title="How to read these prices">
        <p>
          Prices on MarketPrice are what traders say they saw. They are not set or checked by any government body or
          market authority.
        </p>
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-2">
        <GuideSection
          title="How fresh is it?"
          intro="Freshness counts from when the price was observed in the market, not from when it was submitted."
          rows={[
            [<FreshnessLabel key="r" freshness="recent" />, `Observed in the last ${recentDays} days.`],
            [<FreshnessLabel key="a" freshness="aging" />, `Observed ${recentDays} to ${agingDays} days ago. Confirm before you travel.`],
            [
              <FreshnessLabel key="s" freshness="stale" />,
              `Observed more than ${agingDays} days ago. Not named lowest or highest unless you choose to include it.`,
            ],
          ]}
        />
        <GuideSection
          title="Has anyone checked it?"
          intro="Status tells you whether a report has been reviewed. In this prototype, statuses are sample data."
          rows={[
            [<StatusTag key="v" status="verified" />, 'A reviewer found the report believable. It can be named lowest or highest, but it is still not an official price.'],
            [<StatusTag key="p" status="pending" />, 'New, and waiting for review. It shows as the latest price, but is not named lowest or highest.'],
            [<StatusTag key="u" status="unverified" />, 'Reviewed, but nobody could confirm it. It is not named lowest or highest.'],
          ]}
        />
        <GuideSection
          title="What is the price for?"
          intro="We only rank prices for the same unit and the same sale type. Sizes vary between sellers, so we do not convert one unit into another."
          rows={UNITS.map((u) => [<strong key={u.id} className="capitalize">{u.label}</strong>, u.description])}
        />
        <GuideSection
          title="What does the latest price tell me?"
          intro="The latest price is the one observed most recently. If someone reports an older price today, it joins the history and does not replace a newer one."
          rows={[
            [<strong key="t">Transport</strong>, 'Never included. Add your own transport cost before choosing a market.'],
            [<strong key="o">Observed</strong>, 'When the trader saw the price in the market.'],
            [<strong key="s">Submitted</strong>, 'When they sent the report to MarketPrice.'],
          ]}
        />
      </div>
      <p className="mt-10 text-sm text-muted">
        Photos, with backgrounds removed: {PHOTO_CREDITS.map(({ title, author, page, license, licensePage }, i) => (
          <span key={title}>
            {i > 0 && ', '}
            <a href={page} className="link">{title}</a> by {author} (<a href={licensePage} className="link">{license}</a>)
          </span>
        ))}
        . Market locations © <a href="https://www.openstreetmap.org/copyright" className="link">OpenStreetMap contributors</a>.
      </p>
    </Container>
  )
}

function GuideSection({ title, intro, rows }: { title: string; intro: string; rows: [ReactNode, string][] }) {
  return (
    <section>
      <h2 className="display text-2xl">{title}</h2>
      <p className="mt-1 mb-3 text-muted">{intro}</p>
      <dl className="panel">
        {rows.map(([term, detail]) => (
          <div key={detail} className="grid grid-cols-[8.5rem_1fr] gap-3 border-line px-4 py-3 not-last:border-b">
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
