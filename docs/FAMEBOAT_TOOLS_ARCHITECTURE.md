# Fameboat Tools: architecture (Phase 1)

Status: Phase 1 only. One tool is built (Project Pricing & Profitability Planner). The other four are listed on `/tools` as "In development" with no pages.

## Principles
- Next.js 15 App Router on the existing Netlify setup. No new framework, host or paid service.
- All calculation runs in the browser. Inputs and results are never sent anywhere and never stored.
- **No analytics of any kind.** No analytics SDKs, cookies, visitor identification, session recording or dashboards.
- The only thing that leaves the browser is feedback the person explicitly submits.

## Layout
| Path | Role |
|---|---|
| `toolkit/shared/` | `math.ts` (safe round-up, safe divide, number parsing), `format.ts` (currency, Indian grouping), `csv.ts` (formula-injection guard) |
| `toolkit/pricing/` | `engine.ts` (pure maths), `validate.ts`, `insights.ts` (rule-based), `scenario.ts`, `export.ts`, `example.ts`, tests |
| `toolkit/feedback/` | `options.ts` (single list of answers), `validate.ts`, tests |
| `toolkit/registry.ts` | List of tools; only `live` tools get a link |
| `components/tools/` | Fields, tooltip, results, stacked-bar chart, feedback panel, pricing calculator |
| `app/tools/` | Layout (loads `tools.css`), landing page, tool page (server-rendered SEO text plus the client calculator) |
| `app/api/feedback/route.ts` | Validates, then forwards to Apps Script |
| `Code.gs` | Apps Script: contact path unchanged; new `feedback` branch |

## Decisions
- State lives in React memory only. Nothing in URLs, localStorage or cookies. The only browser storage is a sessionStorage flag remembering that the feedback prompt was dismissed.
- Money is rounded for display only. CSV numbers are rounded to 2 decimals in the file.
- Charts are one hand-built SVG bar; the legend lists every value.
- `Intl.NumberFormat` does formatting. INR uses Indian grouping; USD, EUR and GBP use their own locale. Currency never converts.
- Dev dependency added: Vitest. No runtime dependencies were added.

## Feedback request flow
Browser → `/api/feedback` (validates against fixed lists, honeypot, minimum time, same-origin check, best-effort rate limit) → Apps Script (checks `FEEDBACK_SECRET`, de-duplicates, writes to sheet) → `{success:true}`. The UI shows "Thank you" only after that confirmation. If the backend is unconfigured, the API returns 503 and the UI shows an error. Success is never simulated.
