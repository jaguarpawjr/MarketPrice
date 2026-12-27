# MarketPrice

A frontend prototype for comparing trader-reported prices of tomatoes, onions and pepper across five
markets in Ghana. **All prices are illustrative sample data**, in Ghana cedis (GH₵ / GHS).

## Run it

```sh
npm install
npm run dev        # development server
npm run build      # type-check and production build
npm run lint
npm test           # domain, validation and sample-data tests
npm run test:e2e   # browser tests on desktop and phone sizes (needs Google Chrome)
```

`test:e2e` reuses anything already on port 4173, so rebuild first if you left a preview running.
Add `?mock=empty` or `?mock=error` to any URL to see those states.

## Structure

| Path | Holds |
| --- | --- |
| `src/domain` | Types, catalogue, and pure rules: comparability, latest price, lowest/highest, freshness, validation |
| `src/data` | `PriceReportRepository`, the only data interface, and its in-memory mock |
| `src/state` | One React context holding the reports, load status and a shared clock |
| `src/components`, `src/pages` | UI. View selections live in the URL, so views can be shared |

To connect a backend, implement `PriceReportRepository` over HTTP and pass it to `ReportsProvider` in
`src/main.tsx`.

## Rules to confirm

These are product assumptions, not confirmed requirements.

| Rule | Current choice | Where |
| --- | --- | --- |
| Freshness, from observation time | Recent up to 2 days, aging up to 5, then stale | `domain/freshness.ts` |
| Comparable prices | Same commodity, unit **and** sale type. No unit conversion | `domain/prices.ts` |
| Latest price | Newest observation, whatever its review status | `domain/prices.ts` |
| Lowest and highest | Stale prices left out unless the user includes them | `domain/prices.ts` |
| Units | Olonka and kg for all; crate for tomatoes; sack for onions and pepper | `domain/catalog.ts` |
| Verified / unverified | A reviewer found it believable / could not confirm it | `pages/GuidePage.tsx` |
| Submission limits | Up to GH₵ 100,000; observed in the last 30 days | `domain/validation.ts` |
| Kumasi markets | Kejetia and Kumasi Central are separate, as specified. Check they do not overlap in practice | `domain/catalog.ts` |

## What the prototype does not do

Submitted reports live in one browser tab and vanish on reload. There are no accounts, moderation, shared
storage, rate limits or server-side validation. The duplicate warning and idempotency key show the intended
behaviour only; a backend must enforce both.
