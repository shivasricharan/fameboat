import { toCsv, type Cell } from '../shared/csv'
import { formatMoney, formatPercent, type CurrencyCode } from '../shared/format'
import type { PricingInputs, PricingResult } from './types'

interface ExportArgs {
  projectName: string
  currency: CurrencyCode
  inputs: PricingInputs
  result: PricingResult
  scenario?: { result: PricingResult; summary: string[] } | null
}

export function pricingSummaryText({ projectName, currency, inputs, result: r, scenario }: ExportArgs): string {
  const m = (v: number | null) => formatMoney(v, currency)
  const lines = [
    `Project Pricing & Profitability Planner${projectName ? ` – ${projectName}` : ''}`,
    'Estimate from the costs entered. Excludes GST. Not company-wide net profit.',
    '',
    `Total estimated project cost: ${m(r.totalCost)}`,
    `  Labour: ${m(r.labourCost)}`,
    `  External costs: ${m(r.externalCosts)}`,
    `  Overheads: ${m(r.overheads)}`,
    `  Contingency: ${m(r.contingency)}`,
    `Required quotation for ${formatPercent(inputs.desiredMarginPct)} margin: ${m(r.requiredQuotation)}`,
    `Quotation used for profit figures (${r.quotationBasis}): ${m(r.quotation)}`,
    `Estimated project profit: ${m(r.profit)}`,
    `Estimated margin: ${formatPercent(r.marginPct)}`,
    `Markup on cost: ${formatPercent(r.markupPct)}`,
    `Effective billing rate: ${r.effectiveRate === null ? 'Not available (no hours entered)' : `${m(r.effectiveRate)} per hour`}`,
  ]
  if (scenario) {
    const s = scenario.result
    lines.push('', 'What-if scenario (hypothetical, not your entered inputs):', ...scenario.summary.map((x) => `  ${x}`),
      `  Scenario total cost: ${m(s.totalCost)}`, `  Scenario price: ${m(s.quotation)}`, `  Scenario profit: ${m(s.profit)}`, `  Scenario margin: ${formatPercent(s.marginPct)}`)
  }
  return lines.join('\n')
}

export function pricingCsv({ projectName, currency, inputs, result: r, scenario }: ExportArgs): string {
  const rows: Cell[][] = [
    ['Project Pricing & Profitability Planner'], ['Project', projectName], ['Currency (formatting label only)', currency], ['Note', 'Estimate from entered costs. Excludes GST. Not company-wide net profit.'], [],
    ['Role', 'Hours', 'Internal hourly cost', 'Labour cost'],
    ...inputs.roles.map((x): Cell[] => [x.name, x.hours, x.hourlyCost, x.hours * x.hourlyCost]),
    [],
    ['Item', 'Amount'],
    ['Labour cost', r.labourCost], ['External costs', r.externalCosts], ['Overheads', r.overheads], ['Contingency', r.contingency],
    ['Total estimated cost', r.totalCost], ['Required quotation', r.requiredQuotation], [`Quotation used (${r.quotationBasis})`, r.quotation],
    ['Estimated project profit', r.profit], ['Estimated margin %', r.marginPct], ['Markup %', r.markupPct], ['Effective billing rate per hour', r.effectiveRate],
  ]
  if (scenario) rows.push([], ['What-if scenario (hypothetical)'], ...scenario.summary.map((x): Cell[] => [x]), ['Scenario total cost', scenario.result.totalCost], ['Scenario price', scenario.result.quotation], ['Scenario profit', scenario.result.profit], ['Scenario margin %', scenario.result.marginPct])
  return toCsv(rows)
}
