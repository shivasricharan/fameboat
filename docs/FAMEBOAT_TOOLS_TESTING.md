# Testing

`npm test` runs Vitest (calculations, validation, insights, scenarios, exports, CSV guard, feedback validation). CI runs tests then the build.

Covered: the specification case; margin vs markup; overhead double-count prevention; zero hours; incomplete, negative, text, huge and boundary values; a grid check that no result is ever NaN or Infinity; scenarios never mutate inputs; formula-injection in CSV; `ceilSafe` boundary cases including the 57/(57/100) float case.

Manual/browser checks (Playwright, Chromium): no horizontal overflow at 1280, 900, 390 and 320 px; example, scenario, CSV, print layout, feedback with a stand-in Apps Script; network inspection showing no external hosts and the only non-GET request being the feedback POST.

Not done: automated accessibility scan, screen-reader testing, Safari/Firefox, real Apps Script end-to-end, real print-to-PDF on paper.

## Phase 2 additions
Unit tests for the four additional tools (`toolkit/marketing`, `campaign`, `media`, `discount`): every specification verification case, rounding and the floating-point boundary, optional and missing inputs, zero divisors, validation of bad, negative, text and huge values, scenario and sensitivity behaviour, comparability warnings, ranking refused across channels, no-winner and no-CPM-recommendation wording, summary and CSV content, formula-injection guard.

Browser checks (Playwright, Chromium): all four pages at 1280, 900, 390 and 320 px with no horizontal overflow; example load; invalid entry message; slider; adding a third campaign; changing a channel removes ranking; CSV download content; no console errors; network inspection showing no external hosts; feedback accepted for all five tool ids by the API (503 locally because no secret is configured, which is correct).

Still not done: automated accessibility scan, screen-reader testing, Safari/Firefox, real print-to-PDF on paper for the new tools, and feedback end-to-end for the four new tools against the real Apps Script (the pricing planner's was confirmed live).
