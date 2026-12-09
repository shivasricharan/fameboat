# Testing

`npm test` runs Vitest (calculations, validation, insights, scenarios, exports, CSV guard, feedback validation). CI runs tests then the build.

Covered: the specification case; margin vs markup; overhead double-count prevention; zero hours; incomplete, negative, text, huge and boundary values; a grid check that no result is ever NaN or Infinity; scenarios never mutate inputs; formula-injection in CSV; `ceilSafe` boundary cases including the 57/(57/100) float case.

Manual/browser checks (Playwright, Chromium): no horizontal overflow at 1280, 900, 390 and 320 px; example, scenario, CSV, print layout, feedback with a stand-in Apps Script; network inspection showing no external hosts and the only non-GET request being the feedback POST.

Not done: automated accessibility scan, screen-reader testing, Safari/Firefox, real Apps Script end-to-end, real print-to-PDF on paper.
