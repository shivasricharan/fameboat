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
