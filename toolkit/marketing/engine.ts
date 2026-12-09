import { ceilSafe, pctToDecimal, safeDiv } from '../shared/math'
import { Reader, type FieldError, type Insight, type Outcome } from '../shared/inputs'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '../shared/format'
import { toCsv, type Cell } from '../shared/csv'

export const MARKETING_TOOL_ID = 'marketing-investment-planner'
export const MARKETING_TOOL_VERSION = '1.0.0'

export interface MarketingForm {
  targetRevenue: string
  avgOrderValue: string
  conversionRatePct: string
  costPerLead: string
  contributionMarginPct: string
  additionalCosts: string
  durationMonths: string
}

export interface MarketingInputs {
  targetRevenue: number
  avgOrderValue: number
  conversionRatePct: number
  costPerLead: number
  contributionMarginPct: number | null
  additionalCosts: number
  durationMonths: number | null
}

export interface MarketingResult {
  customers: number
  leads: number
  leadSpend: number
  totalInvestment: number
  cac: number
  modelledRevenue: number
  contributionBefore: number | null
  contributionAfter: number | null
  contributionPerCustomer: number | null
  perMonth: number | null
  perWeek: number | null
  leadsPerMonth: number | null
}

export const EMPTY_MARKETING: MarketingForm = { targetRevenue: '', avgOrderValue: '', conversionRatePct: '', costPerLead: '', contributionMarginPct: '', additionalCosts: '', durationMonths: '' }
export const EXAMPLE_MARKETING: MarketingForm = { targetRevenue: '100000', avgOrderValue: '2000', conversionRatePct: '10', costPerLead: '100', contributionMarginPct: '60', additionalCosts: '5000', durationMonths: '3' }

const WEEKS_PER_MONTH = 52 / 12

/** Pure calculation. Percentages become decimals here; nothing is rounded except whole customers and leads. */
export function calculateMarketing(i: MarketingInputs): MarketingResult {
  const customers = ceilSafe(i.targetRevenue / i.avgOrderValue)
  const leads = ceilSafe(customers / pctToDecimal(i.conversionRatePct))
  const leadSpend = leads * i.costPerLead
  const totalInvestment = leadSpend + i.additionalCosts
  const modelledRevenue = customers * i.avgOrderValue
  const margin = i.contributionMarginPct === null ? null : pctToDecimal(i.contributionMarginPct)
  const contributionBefore = margin === null ? null : modelledRevenue * margin
  const months = i.durationMonths
  return {
    customers, leads, leadSpend, totalInvestment,
    cac: totalInvestment / customers,
    modelledRevenue,
    contributionBefore,
    contributionAfter: contributionBefore === null ? null : contributionBefore - totalInvestment,
    contributionPerCustomer: margin === null ? null : i.avgOrderValue * margin,
    perMonth: months === null ? null : safeDiv(totalInvestment, months),
    perWeek: months === null ? null : safeDiv(totalInvestment, months * WEEKS_PER_MONTH),
    leadsPerMonth: months === null ? null : safeDiv(leads, months),
  }
}

export function evaluateMarketing(f: MarketingForm): Outcome<MarketingInputs, MarketingResult> {
  const r = new Reader()
  const target = r.num(f.targetRevenue, 'targetRevenue', { label: 'Target revenue', min: 0, above: true })
  const aov = r.num(f.avgOrderValue, 'avgOrderValue', { label: 'Average order value', min: 0, above: true })
  const conv = r.num(f.conversionRatePct, 'conversionRatePct', { label: 'Lead-to-customer conversion rate', min: 0, above: true, max: 100 })
  const cpl = r.num(f.costPerLead, 'costPerLead', { label: 'Cost per lead', min: 0 })
  const margin = r.num(f.contributionMarginPct, 'contributionMarginPct', { label: 'Contribution margin', min: 0, max: 100 })
  const extra = r.num(f.additionalCosts, 'additionalCosts', { label: 'Additional campaign costs', min: 0 })
  const months = r.num(f.durationMonths, 'durationMonths', { label: 'Campaign duration', min: 0, above: true, max: 120 })
  if (r.errors.length) return { status: 'invalid', errors: r.errors }

  const missing: FieldError[] = []
  if (target === null) missing.push({ field: 'targetRevenue', message: 'Enter your target revenue.' })
  if (aov === null) missing.push({ field: 'avgOrderValue', message: 'Enter the average order value.' })
  if (conv === null) missing.push({ field: 'conversionRatePct', message: 'Enter the lead-to-customer conversion rate.' })
  if (cpl === null) missing.push({ field: 'costPerLead', message: 'Enter the cost per lead. Enter 0 if leads cost nothing.' })
  if (missing.length) return { status: 'incomplete', errors: missing, reason: `Still needed: ${missing.map((m) => m.message.replace(/^Enter (the |your )?/, '').replace(/\.$/, '')).join(', ')}.` }

  const inputs: MarketingInputs = {
    targetRevenue: target as number, avgOrderValue: aov as number, conversionRatePct: conv as number, costPerLead: cpl as number,
    contributionMarginPct: margin, additionalCosts: extra ?? 0, durationMonths: months,
  }
  return { status: 'ok', inputs, result: calculateMarketing(inputs), errors: [] }
}

// ---- Scenarios -------------------------------------------------------------------------------------------

/** Relative changes in percent, for example conversion -20 means 20% lower than entered. */
export interface MarketingScenarioForm { conv: string; cpl: string; aov: string }
export interface MarketingScenarioValues { conv: number; cpl: number; aov: number }

/** Illustrative starting points only. They are not industry benchmarks and every value is editable. */
export const DEFAULT_CONSERVATIVE: MarketingScenarioForm = { conv: '-20', cpl: '20', aov: '-10' }
export const DEFAULT_OPTIMISTIC: MarketingScenarioForm = { conv: '20', cpl: '-20', aov: '10' }

export function parseMarketingScenario(f: MarketingScenarioForm, base: MarketingInputs, prefix: string): { values: MarketingScenarioValues | null; errors: Record<string, string> } {
  const r = new Reader()
  const conv = r.num(f.conv, `${prefix}.conv`, { label: 'Conversion change', min: -95, max: 1000 })
  const cpl = r.num(f.cpl, `${prefix}.cpl`, { label: 'Cost per lead change', min: -100, max: 1000 })
  const aov = r.num(f.aov, `${prefix}.aov`, { label: 'Order value change', min: -95, max: 1000 })
  const errors: Record<string, string> = {}
  for (const e of r.errors) errors[e.field] = e.message
  const v = { conv: conv ?? 0, cpl: cpl ?? 0, aov: aov ?? 0 }
  if (base.conversionRatePct * (1 + v.conv / 100) > 100) errors[`${prefix}.conv`] = 'This would push the conversion rate above 100%. Use a smaller increase.'
  return { values: Object.keys(errors).length ? null : v, errors }
}

export function applyMarketingScenario(base: MarketingInputs, v: MarketingScenarioValues): MarketingInputs {
  return {
    ...base,
    conversionRatePct: base.conversionRatePct * (1 + v.conv / 100),
    costPerLead: base.costPerLead * (1 + v.cpl / 100),
    avgOrderValue: base.avgOrderValue * (1 + v.aov / 100),
  }
}

export interface Driver { id: 'conversion' | 'cost-per-lead' | 'order-value'; label: string; adverse: string; investment: number; changePct: number | null }

/** Effect on total investment of a 10% worse value in each assumption, one at a time. */
export function marketingDrivers(base: MarketingInputs, baseResult: MarketingResult): Driver[] {
  const run = (patch: Partial<MarketingInputs>) => calculateMarketing({ ...base, ...patch }).totalInvestment
  const mk = (id: Driver['id'], label: string, adverse: string, investment: number): Driver => ({ id, label, adverse, investment, changePct: baseResult.totalInvestment === 0 ? null : ((investment - baseResult.totalInvestment) / baseResult.totalInvestment) * 100 })
  return [
    mk('conversion', 'Conversion rate', '10% lower', run({ conversionRatePct: base.conversionRatePct * 0.9 })),
    mk('cost-per-lead', 'Cost per lead', '10% higher', run({ costPerLead: base.costPerLead * 1.1 })),
    mk('order-value', 'Average order value', '10% lower', run({ avgOrderValue: base.avgOrderValue * 0.9 })),
  ].sort((a, b) => b.investment - a.investment)
}

// ---- Insights --------------------------------------------------------------------------------------------

export function marketingInsights(i: MarketingInputs, r: MarketingResult, currency: CurrencyCode, drivers: Driver[]): Insight[] {
  const m = (v: number | null) => formatMoney(v, currency)
  const out: Insight[] = []

  const top = drivers[0]
  if (top && top.changePct !== null && top.changePct > 0.05) {
    out.push({ id: 'driver', tone: 'note', title: `${top.label} moves the investment the most`,
      body: `Taken one at a time, a ${top.adverse} ${top.label.toLowerCase()} would raise the investment by ${formatPercent(top.changePct)}, to ${m(top.investment)}. The other two assumptions move it less. Test the assumption you are least sure of first.` })
  }

  if (r.contributionAfter === null) {
    out.push({ id: 'no-margin', tone: 'check', title: 'Add a contribution margin to see if this pays back',
      body: 'Without a margin the tool can show revenue and cost, but not whether the revenue covers the marketing spend. Revenue is not profit: only the contribution after your direct costs can pay for marketing.' })
  } else if (r.contributionAfter < 0) {
    out.push({ id: 'cost-exceeds', tone: 'warning', title: 'Estimated marketing cost exceeds estimated contribution',
      body: `Reaching ${m(r.modelledRevenue)} of revenue would cost ${m(r.totalInvestment)} in marketing but earn about ${m(r.contributionBefore)} of contribution, a shortfall of ${m(-r.contributionAfter)}. Each customer costs ${m(r.cac)} to win and brings ${m(r.contributionPerCustomer)} of contribution on this order. This can still make sense only if customers buy again, which this model does not include.` })
  } else {
    const share = r.contributionBefore ? (r.totalInvestment / r.contributionBefore) * 100 : null
    out.push({ id: 'contribution', tone: 'note', title: 'Marketing takes a share of contribution',
      body: `Marketing uses ${formatPercent(share)} of the ${m(r.contributionBefore)} contribution, leaving ${m(r.contributionAfter)} before any other business costs. Contribution is not net profit: rent, salaries and other costs still have to come out of it.` })
  }

  if (Math.abs(r.modelledRevenue - i.targetRevenue) > 0.005) {
    out.push({ id: 'rounding', tone: 'note', title: 'Customers are rounded up',
      body: `You cannot win a fraction of a customer, so ${formatNumber(r.customers)} customers are modelled. That gives ${m(r.modelledRevenue)} of revenue, slightly above your ${m(i.targetRevenue)} target.` })
  }
  if (r.perMonth !== null && i.durationMonths !== null) {
    out.push({ id: 'duration', tone: 'note', title: 'Spend is spread evenly over the duration',
      body: `That is about ${m(r.perMonth)} a month. Real campaigns rarely spend evenly, and leads may arrive before or after the spend. Plan cash flow with your own timeline.` })
  }
  out.push({ id: 'model', tone: 'note', title: 'This is a planning model, not a forecast',
    body: 'It works backwards from the numbers you entered. Conversion rate and cost per lead can change with audience, offer, season and channel. Treat the result as a way to see what you would need to believe, not as a guaranteed outcome.' })
  return out
}

// ---- Export ----------------------------------------------------------------------------------------------

export function marketingSummaryText(i: MarketingInputs, r: MarketingResult, currency: CurrencyCode, scenarios: { name: string; result: MarketingResult }[]): string {
  const m = (v: number | null) => formatMoney(v, currency)
  const lines = [
    'Marketing Investment Planner',
    'A planning model from the numbers entered. Not a forecast. Excludes GST.',
    '',
    `Target revenue: ${m(i.targetRevenue)}`, `Average order value: ${m(i.avgOrderValue)}`, `Lead-to-customer conversion: ${formatPercent(i.conversionRatePct)}`, `Cost per lead: ${m(i.costPerLead)}`,
    `Additional campaign costs: ${m(i.additionalCosts)}`, `Contribution margin: ${i.contributionMarginPct === null ? 'Not entered' : formatPercent(i.contributionMarginPct)}`,
    '',
    `Required customers: ${formatNumber(r.customers)}`, `Required leads: ${formatNumber(r.leads)}`, `Lead-generation spend: ${m(r.leadSpend)}`,
    `Total marketing investment: ${m(r.totalInvestment)}`, `Estimated acquisition cost per customer: ${m(r.cac)}`, `Modelled revenue: ${m(r.modelledRevenue)}`,
    `Estimated contribution before marketing: ${m(r.contributionBefore)}`, `Estimated contribution after marketing: ${m(r.contributionAfter)}`,
  ]
  if (r.perMonth !== null) lines.push(`Investment per month over ${i.durationMonths} months (even spread): ${m(r.perMonth)}`)
  for (const s of scenarios) lines.push('', `${s.name} scenario (hypothetical): investment ${m(s.result.totalInvestment)}, customers ${formatNumber(s.result.customers)}, leads ${formatNumber(s.result.leads)}, contribution after marketing ${m(s.result.contributionAfter)}`)
  return lines.join('\n')
}

export function marketingCsv(i: MarketingInputs, r: MarketingResult, currency: CurrencyCode, scenarios: { name: string; result: MarketingResult }[]): string {
  const rows: Cell[][] = [
    ['Marketing Investment Planner'], [`Currency: ${currency} (formatting only, no conversion)`], [],
    ['Input', 'Value'], ['Target revenue', i.targetRevenue], ['Average order value', i.avgOrderValue], ['Conversion rate %', i.conversionRatePct], ['Cost per lead', i.costPerLead],
    ['Additional campaign costs', i.additionalCosts], ['Contribution margin %', i.contributionMarginPct], ['Duration (months)', i.durationMonths], [],
    ['Result', 'Base'], ['Required customers', r.customers], ['Required leads', r.leads], ['Lead-generation spend', r.leadSpend], ['Total marketing investment', r.totalInvestment],
    ['Acquisition cost per customer', r.cac], ['Modelled revenue', r.modelledRevenue], ['Contribution before marketing', r.contributionBefore], ['Contribution after marketing', r.contributionAfter],
    ['Investment per month', r.perMonth],
  ]
  if (scenarios.length) {
    rows.push([], ['Hypothetical scenarios (not benchmarks)', ...scenarios.map((s) => s.name)])
    const line = (label: string, pick: (x: MarketingResult) => number | null): Cell[] => [label, ...scenarios.map((s) => pick(s.result))]
    rows.push(line('Required customers', (x) => x.customers), line('Required leads', (x) => x.leads), line('Total marketing investment', (x) => x.totalInvestment), line('Acquisition cost per customer', (x) => x.cac), line('Contribution after marketing', (x) => x.contributionAfter))
  }
  return toCsv(rows)
}
