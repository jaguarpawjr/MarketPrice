# MarketPrice: Product Requirements Document

| | |
|---|---|
| **Status** | Draft for review |
| **Version** | 1.2, 27 December 2026 |
| **Stage** | Prototype complete, with a small local backend |
| **Companion document** | [Product backlog](BACKLOG.md) |

**Contents:** [Summary](#summary) · [1 Overview](#1-overview) · [2 Problem](#2-problem-statement) · [3 Target user](#3-target-user) · [4 Goals and metrics](#4-goals-and-success-metrics) · [5 Scope](#5-scope) · [6 Requirements](#6-key-requirements-and-user-stories) · [7 Flows and screens](#7-user-flows-and-key-screens) · [8 Business rules](#8-business-rules) · [9 Assumptions and data](#9-assumptions-and-data-sources) · [10 Risks](#10-risks) · [11 Quality requirements](#11-quality-requirements) · [12 Release plan](#12-release-plan) · [13 Open decisions](#13-open-decisions) · [14 Sources](#14-sources)

---

## Summary

**The problem.** Traders who restock perishable produce must choose a market before they know its prices. What they hear is scattered, quickly out of date and quoted in units that do not match.

**The user.** Abena, a tomato retailer at Kaneshie Market in Accra, who decides the evening before whether to buy locally or join an order from Techiman. She is a fictional persona and has not been checked with real traders.

**The product.** MarketPrice compares trader-reported prices for tomatoes, onions and pepper across five Ghanaian markets. Three rules make a comparison trustworthy:

1. Only prices in the same unit and sale type are compared.
2. Every latest price shows how old it is.
3. Only verified, current prices are named lowest or highest, unless the user chooses otherwise.

**What exists.** A working, tested prototype with a small backend that saves reports and holds market locations. The starting prices are sample data. There are no accounts and no real review process.

**What success looks like.** In testing, 80% of traders find the lowest current crate price unaided in under 60 seconds. In a pilot, usable comparisons grow every week.

**Biggest risks**

| Risk | Position |
|---|---|
| Traders may not report prices, or may not need this | Untested. Interviews come first |
| False prices posted to move the market | Unverified prices are not ranked. Identity and review still to be built |
| The lowest price is not the cheapest once transport is added | The app says so. Transport costs are not calculated |

**What we need next.** Interview 5 to 8 traders, then settle the [open decisions](#13-open-decisions). Work towards a public service should wait for both. The order of work is in the [backlog](BACKLOG.md).

---

## 1. Overview

MarketPrice shows what traders report paying for tomatoes, onions and pepper in five major Ghanaian markets, and how old each report is. A buyer can compare markets on the same unit and sale type before committing money to a trip or a supplier.

We are building it because prices differ between markets and change quickly, while the usual way to find out is a phone call to someone who may not know, or may have a reason not to say. The first release is a prototype with sample data. Its job is to test whether the comparison is clear and believable before anyone pays for a public service.

## 2. Problem statement

**A trader who restocks perishable produce has to choose a market before knowing the prices there.** If the choice is wrong, the cost shows up as a thinner margin or as stock that spoils.

Three things make this hard:

1. **Prices are scattered.** They pass through calls and personal contacts, so what a trader knows depends on who they know.
2. **Prices go out of date.** Tomatoes do not keep. Estimates of tomato losses after harvest run from 20 to 65 percent of production [1], so traders cannot wait for a better price, and last week's price is a poor guide.
3. **Prices are quoted in units that do not match.** Produce sells by the olonka, crate and sack. Ghana Statistical Service found in 2026 that the same unit often has a different weight in different regions [2]. A "cheaper" price may just be a smaller container.

**The slice we chose** is narrow: *for one commodity, in one unit, which of these five markets has the lowest or highest price right now, and is that report fresh and reliable enough to act on?* We are not trying to fix transport, credit, quality grading or trading itself.

**Is price information worth having?** A study of a mobile market information service in Ghana found that participating farmers received about 12.7 percent more for maize and 9.7 percent more for groundnuts [3]. That is encouraging, but it covers farmers and storable crops, not retailers and perishables. A study of Ghana's tomato trade also suggests that access to urban markets matters more to farmers than bargaining power [4]. We therefore treat the benefit to our user as a hypothesis to test.

## 3. Target user

### Primary: Abena, tomato retailer at Kaneshie Market

> Abena is a fictional persona built from desk research and reasonable assumptions. No interviews have been done. Checking this profile with real traders is the first item in the backlog.

| | |
|---|---|
| **Who** | 38, sells tomatoes from a stall at Kaneshie Market, Accra. Runs the business alone with one helper |
| **Buying pattern** | Restocks two or three crates at a time, twice a week. Buys at Makola, or pools an order from Techiman with other sellers |
| **Decision** | The evening before restocking: buy in Accra tomorrow, or join the Techiman order? |
| **Today's method** | Calls two or three contacts, then goes with the most recent answer or the person she trusts most |
| **Phone** | Entry-level Android, prepaid data, often used one-handed at the stall |
| **What hurts** | Learning after she has paid that crates were cheaper elsewhere |
| **What makes her doubt an app** | Prices with no date, no unit and no sign of where they came from |

**Her need:** *"Before I send money for crates, show me what a crate costs in each market and when someone last saw that price."*

### Secondary users

| User | Need | How this release serves them |
|---|---|---|
| **Farmer near Techiman** selling to visiting traders | Know city prices before agreeing a farm-gate price | Same comparison, read from the high end. Farm-gate prices are not covered |
| **Reporter**, a trader already in the market | Share a price in under a minute | Report form |
| **Reviewer**, on the MarketPrice team | Stop wrong or malicious reports | Statuses are shown, but there is no review tool yet |

### Not designed for

Household shoppers buying small amounts, exporters, and analysts who need official statistics.

## 4. Goals and success metrics

**"Working" for Abena** means she checks MarketPrice before restocking, understands the answer without help, and finds the price close to what was reported when she gets there.

All targets below are **proposed starting points, not benchmarks**. Nothing has been measured. Set baselines in the pilot.

### Prototype: is it clear?

Tested in moderated sessions with 5 to 8 traders.

| Goal | Measure | Target |
|---|---|---|
| Finds the right answer | Names the market with the lowest current crate price, unaided | 80% of participants |
| Finds it fast | Time from opening the app to that answer | Under 60 seconds |
| Reads the ranking correctly | Explains why a cheaper stale or unverified price is not marked lowest | 80% |
| Does not mistake reports for official prices | Correctly says who the prices come from | 100% |
| Can report | Completes a valid report unaided | 80%, in under 90 seconds |

### Pilot: is it useful?

| Goal | Measure | Target |
|---|---|---|
| **North star: usable comparisons** | Comparisons viewed per week where at least three markets have a recent price | Growing week on week |
| Coverage | Share of the 15 commodity and market pairs with a recent price in their main retail unit | 80% on any day |
| Accuracy | Reports within 10% of a price collected independently in the same market on the same day | 85% |
| Habit | Pilot traders who return in at least three of four weeks | 40% |
| Real effect | Traders who say a comparison changed where or when they bought | Record the baseline first |

### Guardrails

These must not get worse as usage grows:

- The share of reports rejected or disputed.
- The time from submission to review.
- The share of comparisons with too few verified, current prices to rank.

## 5. Scope

### In scope for this build

- Three commodities: tomatoes, onions and pepper.
- Five markets: Makola and Kaneshie (Accra), Kejetia and Kumasi Central (Kumasi), Techiman (Techiman).
- Price board, market comparison, commodity trends, price reporting and a guide to reading prices.
- A map of the five markets, with prices and a link to directions.
- A local backend that saves reports and stores market locations.
- Freshness and review status on reported prices.
- Phone, tablet and desktop layouts.
- All prices in Ghana cedis (GH₵, GHS).

### Out of scope

| Left out | Why |
|---|---|
| Accounts, public hosting | The first question is whether the comparison is clear. That can be tested without them |
| Review tools for moderators | Needs accounts and a review policy, which are not agreed |
| Unit conversion | Weights vary by region and container. Official factors now exist [2] and should be assessed first |
| Transport cost and net price | Matters a great deal to Abena, but needs route data we do not have. The app states that transport is excluded. **The most important known gap** |
| Buying, selling and payments | A different product with heavier legal and trust duties |
| Forecasts | Would imply certainty that crowd reports cannot support |
| More commodities or markets | Thin coverage everywhere is worse than good coverage in a few places |
| SMS, USSD and voice | Probably important for reach. Decide after interviews |
| Local languages | Needs proper translation and testing, not machine output |

**Where we drew the line:** everything needed to answer "which market, and can I trust it?" is in. Anything that needs real data, real identities or real money is out, because a prototype could only fake it.

## 6. Key requirements and user stories

**Priority:** *Must* means the product fails its purpose without it. *Should* means it matters but has a workaround.
**Status** describes the prototype only.

| ID | User story | Priority | Status |
|---|---|---|---|
| R1 | As a buyer, I want the latest price for each commodity and market on one screen, so I can see the situation at a glance | Must | Built |
| R2 | As a buyer, I want to compare one commodity across markets in the same unit and sale type, so the comparison is fair | Must | Built |
| R3 | As a buyer, I want the lowest and highest prices marked, so I do not have to work them out | Must | Built |
| R4 | As a buyer, I want to see how old each price is, so I do not act on an outdated one | Must | Built |
| R5 | As a buyer, I want to see how a price has moved, so I can judge whether today is unusual | Should | Built |
| R6 | As a reporter, I want to submit a price quickly, so sharing does not cost me trade | Must | Built, saved by the local backend |
| R7 | As a reporter, I want mistakes explained beside the field, so I can fix them | Must | Built |
| R8 | As a buyer, I want to know whether anyone reviewed a report, so I can decide how far to trust it | Must | Label built, no review process |
| R9 | As a buyer, I want to share a comparison, so a partner sees what I see | Should | Built. Reports are shared with everyone using the same copy |
| R10 | As a buyer, I want to see where each market is, so I can judge the trip and get directions | Should | Built |

### Acceptance criteria

**R1 Price board**
- Each cell shows price, freshness and age. The unit is shown for each commodity.
- A pair with no reports says so and links to the report form. It never shows zero.

**R2 Fair comparison**
- Only reports with the same commodity, unit **and** sale type are compared.
- Prices in other units appear separately, with an explanation, and are never ranked together.

**R3 Lowest and highest**
- Only verified prices that are not stale are ranked. The user can include the rest.
- If a market's latest price cannot be ranked, the market is left out. An older verified price is not used in its place.
- The price board shows why a price was left out, and Compare states that transport is not included.
- Ties name every market. With fewer than two rankable prices, or when all are equal, nothing is marked and the page says why.

**R4 Freshness**
- Age counts from when the price was *observed*, not when it was submitted.
- State is shown by words and shape as well as color.

**R5 Trends**
- The chart uses the same reports as the tables, and its last point matches the displayed latest price for the period.
- Users can choose 7, 30 or 90 days.

**R6 and R7 Reporting**
- Commodity, market, unit, sale type, price and observation time are required. Notes are optional.
- Prices must be above zero, up to GH₵ 100,000, with at most two decimals.
- Observation time cannot be in the future or more than 30 days ago.
- A likely duplicate triggers a warning, not a block.
- The confirmation repeats what was submitted and says whether it became the latest price.
- An older sighting joins the history and does not replace a newer price.

**R8 Review status**
- Every report is verified, pending review or unverified.
- Nothing in the interface suggests that a verified report is an official price.

**R9 Sharing**
- Filters are kept in the page address, so opening the link restores the same view.

**R10 Map**
- Each market has a pin with its latest price for the chosen commodity and sale type.
- Markets too close together to tell apart are grouped by city until the user zooms in.
- Everything on the map is also in a list, so nobody has to use the map to get the information.
- If the map pictures do not load, the page says so and the list still works.

### Definition of Done

A story is done when:

- [ ] Every acceptance criterion is met and covered by an automated test where practical.
- [ ] It works at 320, 390, 768, 1024 and 1440 px with no sideways scrolling.
- [ ] It works by keyboard, with labels and visible focus.
- [ ] Loading, empty and error states are handled.
- [ ] Every price shows its currency and unit. Every latest price shows its age.
- [ ] Type-check, lint, unit tests, browser tests and the production build pass.
- [ ] Someone has looked at it on a phone-sized and a desktop screen.
- [ ] New business rules are recorded in this document.

**For backend stories, also:** server-side validation, authorization tests, a reversible database migration, and logging that contains no personal data.

**Prototype result, 27 December 2026:** type-check, lint and build passed, as did 66 unit and backend tests and 45 browser tests in Chrome at desktop and phone sizes. Screen readers, Safari, Firefox and physical phones were **not** tested.

## 7. User flows and key screens

### Flow A: decide where to buy (primary)

```mermaid
flowchart LR
    A[Open price board] --> B[Choose wholesale]
    B --> C[Compare tomatoes]
    C --> D{Enough verified, current prices?}
    D -- Yes --> E[See lowest, highest and gap]
    D -- No --> F[Told why nothing is ranked]
    E --> G[Open a market's trend]
    G --> H[Decide, or call to confirm]
    F --> H
```

### Flow B: report a price

```mermaid
flowchart LR
    A[Report a price] --> B[Fill in the form]
    B --> C{Valid?}
    C -- No --> B
    C -- Yes --> D{Likely duplicate?}
    D -- Yes --> E[Warning, can submit anyway]
    D -- No --> F[Saved as pending review]
    E --> F
    F --> G{Newest observation?}
    G -- Yes --> H[Becomes the latest price]
    G -- No --> I[Joins the history]
```

### Key screens

| Screen | Question it answers | Address |
|---|---|---|
| Prices | What is the situation now? | `/` |
| Compare | Which market is lowest or highest? | `/compare` |
| Map | Where is it, and how do I get there? | `/map` |
| Trends | Is this price normal? | `/commodities/:commodity` |
| Report | How do I share what I saw? | `/report` |
| Guide | What do these labels mean? | `/guide` |

All prices shown are sample data. The [Figma design](../design/figma/README.md) covers every screen at phone, tablet and desktop size. The linked file shows the earlier look until its plugin is run again.

**Prices:** five markets by three commodities, each price with its age. Labels show which prices are not verified, and one stale price is grayed out.

![Price board with three commodities across five markets](images/prices.png)

**Compare:** Techiman's stale GH₵ 41.00 and Makola's unverified GH₵ 64.00 are shown but not ranked.

![Onion prices compared across five markets](images/compare.png)

**Map:** pins show the latest price at each market. The list gives directions.

![Map of Kumasi with prices at two markets](images/map.png)

**Trends:** one market in color, the others in gray for context.

![Tomato price trend with market breakdown and history](images/trends.png)

**Report confirmation, on a phone**

<img src="images/report-confirmation.png" alt="Confirmation listing the submitted price report" width="300">

## 8. Business rules

These rules decide what users see. All are product assumptions until someone with market knowledge confirms them.

| Rule | Current choice | Reason |
|---|---|---|
| Recent | Observed up to 2 days ago | Perishable goods, frequent repricing |
| Aging | Over 2 and up to 5 days | Useful as a guide, worth confirming |
| Stale | Over 5 days | Shown, but not ranked by default |
| Comparable | Same commodity, unit and sale type | A retail olonka is not a wholesale crate |
| Latest price | Most recent observation, whatever its review status | Keeps prices current. Status is shown beside it |
| Lowest and highest | Only verified prices up to 5 days old, unless the user includes the rest | One false or outdated report should not send a buyer to the wrong market |
| Units | Olonka and kg for all, crate for tomatoes, sack for onions and pepper | Assumed common practice |
| Verified | A reviewer found the report believable | Working definition |
| Unverified | Reviewed, but not confirmed | Working definition |
| Money | Stored as whole pesewas | Avoids rounding errors |
| Time | Stored in UTC, shown in Ghana time (GMT) | One clock for every user |

## 9. Assumptions and data sources

### Real or mocked?

| Element | In the prototype | Why |
|---|---|---|
| Market and commodity names | **Real** | Set by the product brief |
| Interface, calculations, validation | **Real, working code** | This is what we are testing |
| Prices, including 90 days of history | **Mocked** | No verified source is connected. Accra being dearer than Techiman is an assumption in the sample, not a finding |
| Report dates | **Mocked**, relative to today | Keeps recent, aging and stale examples visible |
| Contributor names | **Mocked** | No accounts exist |
| Review statuses | **Mocked** | Nobody reviews anything yet |
| Submitted reports | **Real**, saved in a database on the computer running the app | The Vercel demo has no backend. It saves reports only in the visitor's browser |
| Market locations | **Real**, from OpenStreetMap on 27 December 2026 | Kumasi Central is mapped as under construction. Confirm where its traders are |
| Duplicate check | **Partial**, a warning that people can override | Retried requests are saved only once |

The footer on every page says the prices are illustrative.

### Assumptions to test

| Assumption | If it is wrong | How to test |
|---|---|---|
| Traders choose between markets often enough to need this | The core value fails | Interviews |
| Traders will report prices for others to use | There is no supply of data | Pilot, with and without rewards |
| Two and five days are the right freshness limits | Good prices are hidden or bad ones shown | Interviews and price tracking |
| Traders have smartphones and will spend data on this | An SMS or USSD channel is needed first | Interviews |
| Unit names mean roughly the same across markets | Same-unit comparisons mislead | Weigh samples, review the official factors |

### Possible real data sources

| Source | Potential use | To confirm |
|---|---|---|
| Trader reports | Primary source | Incentives, identity, review effort |
| Paid market agents | Launch coverage and accuracy checks | Cost |
| Ministry of Food and Agriculture, which collects tomato prices [5] | Reference and accuracy checks | Access, licence, frequency |
| Ghana Statistical Service unit conversion factors [2] | Price per kilogram | Coverage of our commodities, licence |

## 10. Risks

| # | Risk | Likelihood | Impact | What the design does now | What is still needed |
|---|---|---|---|---|---|
| 1 | **Manipulated prices.** A trader posts a false price to draw buyers or push rivals down | High | High | New reports are marked pending and are not ranked. History stays visible | Identity, outlier checks and a real review process. Until then, "verified" is only a label |
| 2 | **Old price taken as current** | High | High | Age on every latest price. Stale prices are not ranked by default | Confirm the limits with traders |
| 3 | **Same unit, different size** | High | High | No conversion. The guide warns that sizes vary | Size guidance or photos, assess official factors |
| 4 | **Not enough reports** | High | High | Gaps are shown and invite a report | Start with one city, use paid agents |
| 5 | **Lowest price is not the cheapest option** once transport and spoilage are counted | High | High | Compare, the dashboard and the guide say transport is not included | Add transport costs |
| 6 | **Mistaken for official prices** | Medium | High | "Not official" on the dashboard, guide and footer | Test understanding with users |
| 7 | **Kejetia and Kumasi Central overlap.** Phase II of the redevelopment is stalled and some traders work from temporary and satellite sites [6] | High | Medium | Kept separate, as the brief requires | Decide with someone local before collecting data |
| 8 | **Reporters exposed** to pressure from other traders | Medium | High | Sample names are first name and initial | Decide what is public. Consider hiding names |
| 9 | **Price coordination.** Visible prices could help sellers align them | Low | High | Not addressed | Legal advice before launch |
| 10 | **Prototype mistaken for a finished product** | Medium | Medium | Sample-data notice on every page | Repeat it in demos |

### Privacy and legal

Accounts, phone numbers and location would be personal data. Ghana's Data Protection Act, 2012 (Act 843) [7] applies to organisations that process it. Before collecting any, get qualified legal advice on registration with the Data Protection Commission, consent, retention and deletion. This document is not legal advice.

## 11. Quality requirements

Targets for the production release. Figures are proposals.

| Area | Requirement |
|---|---|
| Speed | Latest prices visible within 3 seconds on a slow 3G phone |
| Data use | First visit under 500 KB, repeat visits under 100 KB |
| Weak connections | Last loaded prices stay readable offline, with their age. An unsent report is kept |
| Accessibility | WCAG 2.2 level AA, checked with a screen reader |
| Availability | 99.5% a month during the pilot |
| Integrity | No report lost or counted twice. Every status change recorded |
| Security | Permissions checked on the server for every write. Submissions rate limited |
| Privacy | Collect the least needed. Never publish phone numbers |

## 12. Release plan

Each stage must pass its gate before the next begins.

| Stage | Purpose | Gate to move on |
|---|---|---|
| **0. Prototype** (now) | Show the experience | Reviewed by stakeholders |
| **1. Validation** | Interviews and usability sessions | Section 4 clarity targets met, open decisions settled |
| **2. Closed pilot** | One city, known reporters, real backend | Coverage and accuracy targets held for four weeks |
| **3. Five markets** | Expand reporting and review | Guardrails steady, review workload affordable |
| **4. Public launch** | Open to all | Security review, legal advice and support in place |

## 13. Open decisions

| # | Decision | Suggested owner | Recommendation | Needed before |
|---|---|---|---|---|
| D1 | Are Kejetia and Kumasi Central separate markets for reporting? | Product, with local expert | Confirm where traders sell now | Any data collection |
| D2 | Can an unreviewed report be the latest or lowest price? | Product | **Built as recommended:** shown as latest, but not ranked until verified. Confirm, and check that enough prices get verified to keep comparisons useful | Pilot |
| D3 | What does "verified" require, and who does it? | Product and operations | A second independent report, or a trained reviewer | Pilot |
| D4 | Are the freshness limits right, and should they vary by commodity? | Product | Test shorter limits for tomatoes than onions | Pilot |
| D5 | Should we show a price per kilogram? | Product and data | Only as a labelled estimate, using official factors | Five markets |
| D6 | What identity do reporters need, and what is public? | Product and legal | Verified phone, private by default | Pilot |
| D7 | Who pays, and does that affect neutrality? | Business | Never let payment change ranking | Public launch |
| D8 | Is an app enough, or is SMS or USSD needed? | Product | Decide from interviews | Pilot |

## 14. Sources

Web sources were checked on 27 December 2026. Items marked † were seen only as an abstract, catalogue record or search summary, so read the full text before quoting them externally.

1. † Amewu et al., *Ghana's Tomato Market*, MoFA-IFPRI, citing Vowotor et al. (2012). [FAO AGRIS record](https://agris.fao.org/search/en/records/6474811e79cbb2c2c1b91a02)
2. Ghana News Agency, 7 July 2026, [GSS standardises non-standard market units](https://gna.org.gh/2026/07/gss-standardises-non-standard-market-units-to-improve-national-statistics/). See also the [conversion factors system](https://nsuscf.statsghana.gov.gh/about) †
3. † Courtois and Subervie, *Farmer Bargaining Power and Market Information Services*. [2013 working paper](https://hal.inrae.fr/hal-02805266v1), later in the *American Journal of Agricultural Economics*. Figures are from the working paper abstract
4. † Ngeleza and Robinson, *Cartels and Rent Sharing at the Farmer–Trader Interface: Evidence from Ghana's Tomato Sector*. [DOI 10.1515/jafio-2012-0011](https://doi.org/10.1515/jafio-2012-0011)
5. † MoFA-IFPRI tomato market brief, on price collection by the Ministry's statistics directorate. [CGSpace](https://cgspace.cgiar.org/server/api/core/bitstreams/5f26f586-ba54-47f5-8940-51b799c06ba3/content)
6. MyJoyOnline, [KMA seeks funding to restart stalled Kumasi Central Market Phase II project](https://www.myjoyonline.com/kma-seeks-funding-to-restart-stalled-kumasi-central-market-phase-ii-project/)
7. † [Data Protection Act, 2012 (Act 843)](https://ghalii.org/akn/gh/act/2012/843/eng@2012-05-18), GhaLII
