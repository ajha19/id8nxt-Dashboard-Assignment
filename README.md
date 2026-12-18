# ID8NXT Operations Dashboard

An operations lead can review 30 days of usage across eight services, spot changes in reliability and check whether missing data affects the numbers. The supplied dataset covers October 1–30, 2026.

## What I built

A single-page, full-stack dashboard backed by a Next.js API that reads the supplied `service-usage.json` on the server. The three headline metrics are **total requests**, **weighted error rate** and **valid operating cost**.

- Filter by one or more services and an inclusive date range. The URL preserves the selection. Seven- and fourteen-day presets end on the last available date.
- Explore daily traffic, error rates and latency with interactive charts. Compare services by error rate or average daily P95 and sort the performance table.
- Open the data-quality report to see all six findings, which ones affect the selection and how each was handled.

**Example investigation.** Across October 1–7 and October 24–30, Search’s weighted error rate rose from 0.63% to 2.70% and its average daily P95 rose from 239 ms to 1,059 ms. Select **View Search** to inspect the daily trend.

The automatic insight compares the first and last seven calendar days of the selection. It requires two complete, non-overlapping Search windows with latency data. It appears when the error rate at least doubles, rises by at least 0.5 percentage points and average daily P95 rises by at least 50%. These thresholds flag a change for investigation without claiming a cause or an SLO breach.

## Technology stack

Versions below are resolved from the dependency ranges in `package.json` using `package-lock.json`.

| Area | Packages |
| --- | --- |
| Application | Next.js 16.5.3 (App Router), React and React DOM 19.3.1, TypeScript 5.9.3 (strict) |
| Interface | Tailwind CSS 4.3.5, Recharts 3.11.3, Lucide React 1.94.0 |
| Validation and checks | Zod 4.6.7, Vitest 4.1.12, ESLint 9.39.5 |

## Quick start

Verified with Node.js 25.6.1 and npm 11.9.0. From the project root, install the locked dependencies once with `npm ci`. Keep `service-usage.json` at the root. No database, API keys or environment files are required.

Start the application with one command.

```sh
npm run dev -- --webpack --hostname 127.0.0.1
```

Open the **Local** URL printed by Next.js, usually http://127.0.0.1:3000. Next.js selects another port if needed. Webpack avoids a Turbopack worker-port restriction encountered during development.

## API

`GET /api/usage` returns JSON for the dashboard. Omit all parameters for the full observation period and all confirmed services.

| Parameter | Behavior |
| --- | --- |
| `service` | Exact, case-sensitive identifier. Repeat for multiple services. Repeated identical values count once. |
| `from` | Inclusive start date in `YYYY-MM-DD` format. Defaults to the first available date. |
| `to` | Inclusive end date in the same format. Defaults to the last available date. |

Example requests relative to the local server

```http
GET /api/usage
GET /api/usage?service=search&service=auth-api
GET /api/usage?service=search&from=2026-10-21&to=2026-10-30
```

The response includes `meta`, `summary`, `coverage`, daily `series`, `services`, `insights` and `quality`. See `meta.available.services` for accepted identifiers. Error rates are ratios, valid costs are integer cents and latency is in milliseconds. Quality findings retain original source values and indicate whether they match the selection.

Invalid dates, reversed ranges, unknown parameters, repeated date parameters and unconfirmed services return HTTP 400. Valid ranges are clipped to the dataset. A range with no overlap returns HTTP 200 with an empty series and null measurements.

## Data quality and engineering decisions

The server validates and prepares observations in `src/lib/data/`. The shared functions in `src/lib/analytics/` calculate metrics, coverage and insights. `src/lib/usage-service.ts` applies filters and assembles the response for `src/app/api/usage/route.ts`. The UI lives in `src/components/`.

The original file contains 241 rows. Removing one repeated occurrence and setting aside one unresolved identity leaves **239 of 240 expected service-days**.

| Finding | Handling |
| --- | --- |
| Identical October 12 `payments-api` rows | Count one occurrence and record both source indexes. |
| Missing P95 for `media-resize` on October 5 and `auth-api` on October 15 | Keep both observations and exclude only their missing latency values. |
| Search cost of −$130.28 on October 9 | Exclude the undocumented negative amount from spend. Keep requests, errors and latency. |
| `Payments-API` on October 19 | Keep it separate. A lowercase payment observation already exists and the source cannot confirm the intended identity. |
| Missing October 19 `web-gateway` | Preserve the gap. Show partial coverage for combined totals that include other services that day. |

Zero would imply a measured absence of activity, latency or spend. Unavailable measurements remain `null`. The default view has 238 valid cost observations and 237 eligible P95 measurements.

- **Weighted error rate** divides total errors by total requests so low-volume services do not receive disproportionate weight.
- **Valid operating cost** sums eligible amounts in integer cents to avoid floating-point accumulation.
- **Average daily P95** gives each eligible service-day P95 equal weight. Computing a fleet-wide P95 would require request-level latency data or mergeable distributions.

## Testing and verification

The five Vitest files use the supplied dataset for regression checks, including its SHA-256 fingerprint. The default view reconciles to 44,229,319 requests, 167,518 errors and $16,713.25 in valid costs.

| Command | Verified result |
| --- | --- |
| `npm test` | 34 tests passed across 5 files |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Production build passed |

## How I used Codex

I used Codex to inspect the dataset, propose an implementation plan and build the data pipeline, analytics, API and dashboard. I reviewed the plans and implementation checkpoints, narrowed the scope to one page, refined the KPI definitions and checked the data-handling decisions against the supplied records.

## What I would change with more time

I would add a dedicated end-to-end browser testing suite to automatically verify filtering, URL synchronization and missing-data scenarios.

## Timebox

The suggested timebox was approximately 60 minutes. I spent additional time validating data-quality edge cases, implementing the optional date filters and automatic insights, and verifying the dashboard across screen sizes.
