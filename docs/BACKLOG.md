# MarketPrice: Product Backlog

Backend hand-off, version 1.1, 27 December 2026. Read with the [PRD](PRD.md).

## How to use this backlog

- **Order is priority.** Work from the top. An item sits above another because it unblocks more, or removes more risk.
- **Size** is relative effort (S, M, L), not a time estimate. The delivery team should re-estimate.
- **Flags** mark what a prototype can fake and a backend cannot:
  **INT** data integrity · **PER** persistence · **CON** concurrency · **SEC** security and privacy
- **D1 to D8** are the open decisions in [PRD section 13](PRD.md#13-open-decisions).
- The PRD's [Definition of Done](PRD.md#definition-of-done) applies to every item.

## Ordered list

| Rank | ID | Item | Type | Size | Flags | Depends on |
|---|---|---|---|---|---|---|
| | | **Now: settle what we are building** | | | | |
| 1 | MP-01 | Interview traders and test the prototype | Research | M | | Access to traders |
| 2 | MP-02 | Settle the rules that shape the data | Decision | S | INT | MP-01. Closes D1 to D4 and D6 |
| 3 | MP-04 | Get data protection advice | Task | S | SEC | D6 |
| | | **Next: foundation for a closed pilot** | | | | |
| 4 | MP-05 | Agree the API contract | Task | M | INT | MP-02 |
| 5 | MP-06 | Create the database and its constraints | Task | M | INT, PER | MP-02, MP-05 |
| 6 | MP-07 | Set up environments, deployment and secrets | Task | M | SEC | None |
| 7 | MP-08 | Serve prices from the API | Story | M | PER | MP-05, MP-06, MP-07 |
| 8 | MP-09 | Sign in as a reporter | Story | L | SEC | MP-04, MP-07, D6 |
| 9 | MP-10 | Save a report permanently | Story | M | INT, PER, SEC | MP-06, MP-09 |
| 10 | MP-11 | Accept each submission exactly once | Task | M | INT, CON | MP-10 |
| 11 | MP-12 | Calculate the latest price safely | Task | M | INT, CON | MP-10, D2 |
| 12 | MP-13 | Review reports | Story | L | INT, CON, SEC | MP-09, MP-10, D3 |
| 13 | MP-14 | Keep an audit history | Task | M | INT, SEC | MP-10, MP-13 |
| 14 | MP-15 | Limit abuse of submissions | Task | M | SEC | MP-09, MP-10 |
| 15 | MP-16 | Flag unusual prices | Story | M | INT | MP-12, MP-13 |
| 16 | MP-17 | Back up and prove we can restore | Task | S | PER | MP-06, MP-07 |
| 17 | MP-18 | Monitor errors, coverage and review time | Task | M | | MP-08, MP-10 |
| 18 | MP-19 | Measure whether the product works | Task | S | SEC | MP-04, MP-08 |
| 19 | MP-20 | Security review before the pilot | Task | M | SEC | MP-08 to MP-17 |
| | | **Later: after the pilot proves value** | | | | |
| 20 | MP-21 | Use the app on a weak connection | Story | L | PER, CON | MP-11 |
| 21 | MP-22 | Correct or withdraw my report | Story | M | INT, CON | MP-13, MP-14 |
| 22 | MP-23 | Compare by estimated price per kilogram | Story | L | INT | D5, data licence |
| 23 | MP-24 | Compare cost including transport | Story | L | INT | MP-01, a data source |
| 24 | MP-25 | Get a price alert | Story | M | SEC | MP-09, MP-12 |
| 25 | MP-26 | Page and summarise long histories | Task | M | PER | MP-08, real volumes |
| 26 | MP-27 | Add a local language | Story | M | | MP-01, translator |
| 27 | MP-28 | Report and read by SMS or USSD | Story | L | SEC, INT | D8, a telecom partner |
| 28 | MP-29 | Finish cross-browser and assistive checks | Task | M | | Test devices |
| 29 | MP-30 | Small interface fixes | Task | S | | None |

**Done:** MP-03, say that prices exclude transport (27 December 2026). IDs are not reused.

**Critical path to the pilot:** MP-01 → MP-02 → MP-05 → MP-06 → MP-10 → MP-12 → MP-13 → MP-20. MP-07 and MP-30 can start today.

---

## What the prototype fakes

Each of these looks finished on screen. None is guaranteed.

The local backend in [`server`](../server) already covers parts of MP-05, MP-06, MP-08, MP-10 and MP-11. It checks every rule itself, sets the submission time and saves a retried request once. Check each item's list below before closing it.

| Looks like | What really happens | Real fix |
|---|---|---|
| Reports are saved | They are, but only in a local file with no backups | MP-10 |
| Duplicates are caught | The check covers only reports loaded in that browser, and users can override it | MP-11 |
| Reports are reviewed | Statuses are sample data | MP-13 |
| Reports have an author | Names are invented. New ones say "Guest" | MP-09 |
| It is ready for many users | It has no accounts or rate limits, and has only been used on one computer | MP-09, MP-12 |

---

## Item details: Now

### MP-01 Interview traders and test the prototype
We need to know whether real traders have this problem and understand the screens before paying for a backend.
- Interview 5 to 8 traders in at least two cities. Include people without smartphones.
- Run the clarity tests in PRD section 4 and record results against the targets.
- Confirm or correct the persona, units, freshness limits and willingness to report.
- **Blocker:** access to traders, and possibly an interpreter.

### MP-02 Settle the rules that shape the data `INT`
As the delivery team, we need D1, D2, D3, D4 and D6 decided, because changing them after launch means rewriting stored data.
- Each decision has an owner, a date and a written reason.
- The PRD's business rules are updated to match.

### MP-04 Get data protection advice `SEC`
Before collecting phone numbers or accounts, we need qualified advice on Act 843.
- Covers registration, lawful basis, consent wording, retention, deletion and hosting location.
- **Blocks** all collection of personal data.

## Item details: Next

### MP-05 Agree the API contract `INT`
The frontend and backend teams need one agreed contract. The starting point is `PriceReportRepository` in [`src/data/repository.ts`](../src/data/repository.ts) and the types in [`src/domain/types.ts`](../src/domain/types.ts).
- Covers listing, latest prices, submitting and errors, with field-level validation messages.
- Money is an integer in pesewas plus a currency. Times are ISO 8601 in UTC.
- The server owns the ID, submission time, status and contributor. It ignores those fields if a client sends them.
- Responses include server time, so freshness does not depend on the user's clock.

### MP-06 Create the database and its constraints `INT` `PER`
Bad data must be impossible to store, not just discouraged.
- Tables for markets, commodities, units, allowed commodity units, contributors, reports and review events.
- Required fields, foreign keys, positive price, GHS only, and observation time not after submission time.
- The allowed-units rule is enforced, so onions cannot be stored by the crate.
- Indexes support "latest by commodity, unit, sale type and market".
- Migrations run forwards and backwards. Sample data can never reach production.

### MP-07 Set up environments, deployment and secrets `SEC`
- Separate development, staging and production, with separate databases.
- Every change runs type-check, lint, tests and build before release.
- Secrets stay out of the repository and the browser bundle.

### MP-08 Serve prices from the API `PER`
As a buyer, I want prices that other traders reported, so I can compare real markets.
- An HTTP version of the repository replaces the mock with no changes to page components.
- Existing loading, empty and error states work against real failures and timeouts.
- `?mock=` scenarios and sample-data notices are removed from production, and "not official" notices stay.

### MP-09 Sign in as a reporter `SEC`
As a reporter, I want to prove who I am simply, so my reports are trusted and nobody can post as me.
- Reading prices needs no account.
- Reporter, reviewer and administrator roles are enforced on the server.
- Sign-in codes expire, are limited in number and never appear in logs.
- Phone numbers are never public.
- **Blocker:** MP-04, and the cost of an SMS provider.

### MP-10 Save a report permanently `INT` `PER` `SEC`
As a reporter, I want my report saved and visible to others, so my effort is useful.
- The server repeats every rule in [`src/domain/validation.ts`](../src/domain/validation.ts), using its own clock.
- Success is confirmed only after the database commits.
- Notes are treated as plain text wherever they appear.
- After reload, on another device, the report is still there.

### MP-11 Accept each submission exactly once `INT` `CON`
A retry on a bad connection must not create a second report.
- A unique database constraint covers contributor plus idempotency key.
- The same key with the same content returns the original report.
- **The same key with different content is rejected as a conflict.** The current form keeps its key if a user edits after a failure, so the frontend must issue a new key when content changes.
- Two identical requests sent at once create one report, proved by a test.
- Separate people reporting the same price are kept. They support each other and are not duplicates.

### MP-12 Calculate the latest price safely `INT` `CON`
As a buyer, I need the latest price to be right when many people report at once.
- Order is by observation time, then submission time, then ID, so ties always resolve the same way.
- A late report of an older sighting never replaces a newer price.
- If results are stored or cached, simultaneous writes cannot leave an older price in place.
- An unreviewed report can be the latest price but is never ranked (D2). Rejected reports are excluded from both.
- The lowest and highest rules match the existing unit tests.

### MP-13 Review reports `INT` `CON` `SEC`
As a reviewer, I want a queue of pending reports with context, so I can judge them quickly.
- Shows the report beside recent prices for the same market and unit.
- Decisions need a reason. Reviewers cannot review their own reports.
- If two reviewers act on one report, the second is told it has already been decided.
- Rejected reports leave public views but are not deleted.
- Verifying a report makes it rankable straight away. Slow review therefore means fewer usable comparisons.

### MP-14 Keep an audit history `INT` `SEC`
When a price is disputed, we must be able to show what happened.
- Every creation, status change and correction records who, when, before and after.
- Entries can be added but not edited by the application.
- Personal data in the history follows the retention rules from MP-04.

### MP-15 Limit abuse of submissions `SEC`
- Limits apply per account and per network address, with a clear message when reached.
- Administrators can suspend an account and hide its unreviewed reports.
- Shared mobile network addresses are allowed for, so real traders are not locked out.

### MP-16 Flag unusual prices `INT`
As a reviewer, I want unusual prices flagged, so mistakes and manipulation are seen first.
- Compares with recent reports for the same market, unit and sale type.
- Flags for review and never rejects automatically, because real prices do jump.
- Flagged reports move to the top of the review queue. They cannot be ranked until verified.
- Thresholds are set from pilot data.

### MP-17 Back up and prove we can restore `PER`
- Automatic encrypted backups, with an agreed limit on how much data may be lost.
- A restore is rehearsed before the pilot, and the time it took is recorded.

### MP-18 Monitor errors, coverage and review time
- Alerts for failed submissions, slow responses and a growing review queue.
- A daily view of which market and commodity pairs lack a recent price.
- Logs contain no phone numbers, sign-in codes or notes.

### MP-19 Measure whether the product works `SEC`
- Tracks the north star, coverage and return visits from PRD section 4.
- Collects the least data needed, with consent where advised.

### MP-20 Security review before the pilot `SEC`
- Covers sign-in, roles, input handling, rate limits, dependencies and data exposure in API responses.
- Tests that one reporter cannot change another's report or status.
- No high-severity finding is open when the pilot starts.

## Item details: Later

| ID | Story or task | Key acceptance points |
|---|---|---|
| MP-21 | As a trader with a weak signal, I want the last prices and my unsent report kept, so a dropped connection costs me nothing | Saved prices show their true age. Queued reports send once, using MP-11. The user sees what is unsent |
| MP-22 | As a reporter, I want to correct or withdraw a report, so a typing mistake does not mislead people | The original stays in the audit history. Edits return to review. An edit during review is detected |
| MP-23 | As a buyer, I want an estimated price per kilogram, so I can compare across units | Always labelled an estimate. The factor's source, region and version are stored. The original price is never overwritten |
| MP-24 | As a buyer, I want transport included, so I can see where buying is cheapest overall | Users can enter their own cost first. Any estimate shows its source and date |
| MP-25 | As a buyer, I want to know when a price passes my limit, so I do not have to keep checking | Opt-in, easy to stop, never triggered by a stale or flagged price |
| MP-26 | Load long histories in pages and draw charts from summaries | Charts and tables still agree. The prototype loads every report at once, which will not scale |
| MP-27 | As a trader, I want the app in a language I read comfortably | Chosen from interviews, translated by a person and tested with speakers |
| MP-28 | As a trader without a smartphone, I want to use SMS or USSD | Same validation, identity and duplicate rules as the app |
| MP-29 | Test Safari, Firefox, low-cost Android phones and screen readers | Findings fixed or logged. ESLint moves off unsupported version 9 when the accessibility plugin allows |
| MP-30 | Small interface fixes | The "Reported in other units" ranges say when they include stale prices. The Trends chart sits higher on phones |
