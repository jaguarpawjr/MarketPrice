# MarketPrice

A prototype for comparing trader-reported prices of tomatoes, onions and pepper across five
markets in Ghana. **All prices are illustrative sample data**, in Ghana cedis (GH₵ / GHS).

## Run it

```sh
npm install
npm run dev        # the site and its backend, with live reload
npm run build      # type-check and production build
npm run build:demo # the site alone, with built-in sample data, for hosts such as Vercel
npm start          # the built site and backend, at http://localhost:4173
npm run lint
npm test           # rules, sample data and backend tests
npm run test:e2e   # browser tests on desktop and phone sizes (needs Google Chrome)
```

Needs Node 24 or newer, which includes the SQLite database the backend uses.
Add `?mock=empty` or `?mock=error` to any URL to see those states.

## Documents

- [Product requirements](docs/PRD.md)
- [Product backlog](docs/BACKLOG.md)
- [Figma design](https://www.figma.com/design/ZaXHLHYwm3mKguCirt2j4r) and [how to update it](design/figma/README.md). Run the plugin once to bring it up to date

## Structure

| Path | Holds |
| --- | --- |
| `src/domain` | Types, catalogue, and pure rules: comparability, latest price, lowest/highest, freshness, validation |
| `src/data` | `PriceReportRepository`, the only data interface, with an HTTP and a demo version. Also the sample prices and market locations |
| `server` | The backend: API and SQLite database |
| `src/state` | One React context holding the reports, load status and a shared clock |
| `src/components`, `src/pages` | UI. View selections live in the URL, so views can be shared |

## Backend

| Request | Does |
| --- | --- |
| `GET /api/reports` | Lists every price report |
| `POST /api/reports` | Checks and saves a report. Sets its ID, time and status itself |
| `GET /api/markets` | Lists where each market is |

Data is kept in `data/marketprice.db`, which git ignores. Delete the file to start again. Submitted reports are
kept. Sample prices are replaced every 6 hours so that they stay recent.

`PORT`, `HOST` and `MARKETPRICE_DB` change the port, the address and the database file. By default only this
computer can connect. **There are no accounts or rate limits, so do not put it on the internet yet.**

Map pictures load from OpenStreetMap's free public server, which is fine for a prototype. Choose a paid or
self-hosted map provider before a public launch.

## Hosting on Vercel

`vercel.json` makes Vercel publish the demo version. It needs no backend: sample prices and market locations are
built into the site, and a submitted report is saved only in the browser that sent it. The backend cannot run
there as it is, because Vercel does not keep the SQLite file. Shared reports need a host with permanent storage
or a hosted database.

## Rules to confirm

These are product assumptions, not confirmed requirements.

| Rule | Current choice | Where |
| --- | --- | --- |
| Freshness, from observation time | Recent up to 2 days, aging up to 5, then stale | `domain/freshness.ts` |
| Comparable prices | Same commodity, unit **and** sale type. No unit conversion | `domain/prices.ts` |
| Latest price | Newest observation, whatever its review status | `domain/prices.ts` |
| Lowest and highest | Only verified, non-stale prices, unless the user includes the rest | `domain/prices.ts` |
| Units | Olonka and kg for all; crate for tomatoes; sack for onions and pepper | `domain/catalog.ts` |
| Verified / unverified | A reviewer found it believable / could not confirm it | `pages/GuidePage.tsx` |
| Submission limits | Up to GH₵ 100,000; observed in the last 30 days | `domain/validation.ts` |
| Kumasi markets | Kejetia and Kumasi Central are separate, as specified. Check they do not overlap in practice | `domain/catalog.ts` |

## What the prototype does not do

There are no accounts, moderation or rate limits. Anyone who can open the site can post a price, and it is shown
as "Guest" and pending review. The duplicate warning is a hint that people can override.
