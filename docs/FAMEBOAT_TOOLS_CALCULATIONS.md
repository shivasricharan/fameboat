# Calculations: Project Pricing & Profitability Planner (v1.0.0)

Code: `toolkit/pricing/engine.ts`. Pure functions, no AI, no rounding of intermediates.

1. Labour = Σ hours × internal hourly cost
2. Direct cost = labour + vendors + software + production + other direct
3. Overheads = allocated overheads, or 0 if "hourly costs already include overheads" is ticked
4. Base cost = direct cost + overheads
5. Contingency = base cost × contingency %
6. Total cost = base cost + contingency
7. Required quotation = total cost ÷ (1 − desired margin)
8. Price used = proposed quotation, or the required quotation if none entered
9. Profit = price − total cost; Margin = profit ÷ price; Markup = profit ÷ total cost
10. Effective billing rate = price ÷ total hours (unavailable when hours are zero)

## Rules
- Percentages are converted to decimals internally.
- Desired margin must be 0 to under 100%. Contingency 0 to 100%. Costs cannot be negative or above 1e12.
- No result is produced from incomplete or invalid input. Zero hours show "Not available", never 0.
- GST is excluded. Results are estimates, not company-wide net profit.

## Scenarios (hypothetical)
Scenarios build new inputs and never modify the entered ones; "Restore original assumptions" clears them. Controls: hours % on every role, extra revision hours (at the blended hourly cost), per-role hour overrides, vendor cost %, client discount % (off the price used). Presets (20%, 20%, 10%) are illustrative, not benchmarks, and each moves cost or price in its realistic direction.

## Shared helper: `ceilSafe`
Rounds up but treats float noise as whole: `57 / (57/100)` is `100.00000000000001`, and `Math.ceil` gives 101; `ceilSafe` gives 100. Values like 100.00001 still round up. Not used by this tool yet; it is ready and tested for the Marketing Investment Planner and Discount Simulator.

## Verification
The specification case (cost ₹80,000, margin 20%, quotation ₹1,00,000) gives required quotation ₹1,00,000, profit ₹20,000, margin 20%, markup 25%. It is a unit test.

---

# Phase 2 tools (all v1.0.0)

All engines are pure functions with no AI and no rounding of intermediates (customers, leads and required volume are rounded up with `ceilSafe`; display rounding only). Percentages become decimals inside the engine. Shared input reading and validation: `toolkit/shared/inputs.ts`. Every `evaluate*` returns `incomplete`, `invalid` or `ok`; a result exists only for `ok`.

## Marketing Investment Planner: `toolkit/marketing/engine.ts`
1. Required customers = ⌈target revenue ÷ average order value⌉
2. Required leads = ⌈customers ÷ conversion rate⌉
3. Lead spend = leads × cost per lead; Total investment = lead spend + additional costs
4. Acquisition cost = total investment ÷ customers; Modelled revenue = customers × order value
5. Contribution before = modelled revenue × margin (only if margin entered); after = before − total investment
6. Per month = total ÷ months; per week = total ÷ (months × 52/12). Even spread, stated as such.
Scenarios apply relative percentage changes to conversion, cost per lead and order value. Starting values (conservative −20/+20/−10, optimistic +20/−20/+10) are illustrative, editable and labelled as not benchmarks. A change that pushes conversion above 100% is rejected. The "which assumption matters" table moves each assumption 10% in the adverse direction, one at a time.

## Campaign Performance Comparator: `toolkit/campaign/engine.ts`
Total cost = media spend + additional costs. CPM = media ÷ impressions × 1,000; CPC = media ÷ clicks; CTR = clicks ÷ impressions × 100; CPL = total cost ÷ leads; CPA = total cost ÷ conversions; click-to-conversion = conversions ÷ clicks × 100 (omitted if conversions exceed clicks); ROAS = revenue ÷ media spend; contribution = revenue × margin − total cost; ROI = contribution ÷ total cost × 100; per-day figures = totals ÷ duration. Every metric is computed only when its inputs exist and the divisor is above zero. The primary objective chooses which metrics are highlighted; no overall winner is declared. Clicks above impressions is an error. Mismatched objectives, durations, conversion definitions (case and spacing ignored) and attribution windows produce warnings.

## Media Plan Comparator: `toolkit/media/engine.ts`
CPM = cost ÷ impressions × 1,000; cost per 1,000 reached = cost ÷ unique reach × 1,000; frequency = impressions ÷ unique reach; reach % = unique reach ÷ audience × 100; GRP = reach % × frequency; cost per rating point = cost ÷ rating points; cost per placement; cost per response. Unique reach above audience is an error. Impressions below unique reach suppresses frequency and GRP and raises a warning. Reach is never added across proposals. "Lowest here" or "Highest here" appears only when every proposal that has the figure uses the same, stated channel; across channels the figures are shown for reference and explained, not ranked. Vendor or unstated sources are called estimates.

## Discount & Profit Simulator: `toolkit/discount/engine.ts`
Original contribution per unit = price − variable cost; discounted price = price × (1 − discount); new contribution per unit = discounted price − variable cost; original total = original per unit × volume; required volume = ⌈(original total + promo costs) ÷ new per unit⌉ only when both per-unit contributions are positive; additional volume and % increase from that; zero-contribution discount = original per unit ÷ price × 100. Three outcomes: recoverable, "no volume recovers it" (new per-unit contribution ≤ 0), and "no positive contribution to protect" (original per-unit ≤ 0). The sensitivity table lists 5% to 70% plus the entered discount and stops at the first discount that reaches zero contribution.
