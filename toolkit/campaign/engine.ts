import { safeDiv } from '../shared/math'
import { Reader, has, type FieldError, type Insight, type Outcome } from '../shared/inputs'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '../shared/format'
import { toCsv, type Cell } from '../shared/csv'

export const CAMPAIGN_TOOL_ID = 'campaign-performance-comparator'
export const CAMPAIGN_TOOL_VERSION = '1.0.0'

export const OBJECTIVES = [
  { value: 'awareness', label: 'Awareness' },
  { value: 'traffic', label: 'Traffic' },
  { value: 'lead-generation', label: 'Lead generation' },
  { value: 'sales', label: 'Sales' },
  { value: 'profitability', label: 'Profitability' },
] as const
export type ObjectiveValue = (typeof OBJECTIVES)[number]['value']
export const objectiveLabel = (v: string) => OBJECTIVES.find((o) => o.value === v)?.label ?? ''
const isObjective = (v: string): v is ObjectiveValue => OBJECTIVES.some((o) => o.value === v)

export interface CampaignFormItem {
  id: string
  name: string
  objective: string // '' or ObjectiveValue
  durationDays: string
  mediaSpend: string
  additionalCosts: string
  impressions: string
  clicks: string
  leads: string
  conversions: string
  revenue: string
  marginPct: string
  attributionWindow: string
  conversionDefinition: string
}
export interface CampaignForm { primary: ObjectiveValue; campaigns: CampaignFormItem[] }

export const MAX_CAMPAIGNS = 3
export const emptyCampaign = (id: string): CampaignFormItem => ({ id, name: '', objective: '', durationDays: '', mediaSpend: '', additionalCosts: '', impressions: '', clicks: '', leads: '', conversions: '', revenue: '', marginPct: '', attributionWindow: '', conversionDefinition: '' })
export const EMPTY_CAMPAIGNS: CampaignForm = { primary: 'sales', campaigns: [emptyCampaign('c0'), emptyCampaign('c1')] }

export const EXAMPLE_CAMPAIGNS: CampaignForm = {
  primary: 'sales',
  campaigns: [
    { ...emptyCampaign('c0'), name: 'Search ads', objective: 'sales', durationDays: '30', mediaSpend: '10000', additionalCosts: '2000', impressions: '100000', clicks: '2000', leads: '100', conversions: '20', revenue: '40000', marginPct: '50', attributionWindow: '30 days', conversionDefinition: 'Paid order' },
    { ...emptyCampaign('c1'), name: 'Social ads', objective: 'sales', durationDays: '30', mediaSpend: '15000', additionalCosts: '1000', impressions: '400000', clicks: '3200', leads: '220', conversions: '22', revenue: '33000', marginPct: '50', attributionWindow: '30 days', conversionDefinition: 'Paid order' },
  ],
}

export interface CampaignInputs {
  id: string; name: string; objective: ObjectiveValue | null; durationDays: number | null
  mediaSpend: number; additionalCosts: number; impressions: number | null; clicks: number | null; leads: number | null; conversions: number | null
  revenue: number | null; marginPct: number | null; attributionWindow: string; conversionDefinition: string
}

export interface CampaignMetrics {
  totalCost: number; mediaSpend: number
  impressions: number | null; clicks: number | null; leads: number | null; conversions: number | null; revenue: number | null
  cpm: number | null; cpc: number | null; ctr: number | null; cpl: number | null; cpa: number | null; clickToConv: number | null
  roas: number | null; roi: number | null; contribution: number | null
  dailyMedia: number | null; dailyCost: number | null; dailyLeads: number | null; dailyConversions: number | null; dailyRevenue: number | null; dailyContribution: number | null
  /** True when conversions exceed clicks, so a click-to-conversion rate would not be meaningful. */
  conversionsExceedClicks: boolean
}

export interface CampaignResult { primary: ObjectiveValue; campaigns: { inputs: CampaignInputs; metrics: CampaignMetrics }[] }

export function computeMetrics(c: CampaignInputs): CampaignMetrics {
  const totalCost = c.mediaSpend + c.additionalCosts
  const d = c.durationDays
  const margin = c.marginPct === null ? null : c.marginPct / 100
  const contribution = c.revenue !== null && margin !== null ? c.revenue * margin - totalCost : null
  const per = (v: number | null) => (v === null || d === null ? null : safeDiv(v, d))
  const div = (a: number | null, b: number | null) => (a === null || b === null ? null : safeDiv(a, b))
  const exceed = c.conversions !== null && c.clicks !== null && c.conversions > c.clicks
  const cpm = div(c.impressions === null ? null : c.mediaSpend, c.impressions)
  return {
    totalCost, mediaSpend: c.mediaSpend, impressions: c.impressions, clicks: c.clicks, leads: c.leads, conversions: c.conversions, revenue: c.revenue,
    cpm: cpm === null ? null : cpm * 1000,
    cpc: div(c.clicks === null ? null : c.mediaSpend, c.clicks),
    ctr: (() => { const v = div(c.clicks, c.impressions); return v === null ? null : v * 100 })(),
    cpl: div(c.leads === null ? null : totalCost, c.leads),
    cpa: div(c.conversions === null ? null : totalCost, c.conversions),
    clickToConv: exceed ? null : (() => { const v = div(c.conversions, c.clicks); return v === null ? null : v * 100 })(),
    roas: div(c.revenue, c.mediaSpend),
    roi: contribution === null || totalCost <= 0 ? null : (contribution / totalCost) * 100,
    contribution,
    dailyMedia: per(c.mediaSpend), dailyCost: per(totalCost), dailyLeads: per(c.leads), dailyConversions: per(c.conversions), dailyRevenue: per(c.revenue), dailyContribution: per(contribution),
    conversionsExceedClicks: exceed,
  }
}

const NUMERIC_KEYS = ['durationDays', 'mediaSpend', 'additionalCosts', 'impressions', 'clicks', 'leads', 'conversions', 'revenue', 'marginPct'] as const
const isActive = (c: CampaignFormItem) => NUMERIC_KEYS.some((k) => has(c[k]))
export const campaignLabel = (name: string, index: number) => name.trim() || `Campaign ${String.fromCharCode(65 + index)}`

export function evaluateCampaigns(form: CampaignForm): Outcome<CampaignResult, CampaignResult> & { activeCount: number } {
  const r = new Reader()
  const parsed = form.campaigns.map((c, idx) => {
    const L = campaignLabel(c.name, idx)
    const f = (k: string) => `${c.id}.${k}`
    const num = (k: keyof CampaignFormItem, label: string, o: { above?: boolean; integer?: boolean; max?: number } = {}) => r.num(c[k], f(k), { label: `${L}: ${label}`, min: 0, ...o })
    const durationDays = num('durationDays', 'duration', { above: true, max: 3650 })
    const mediaSpend = num('mediaSpend', 'media spend')
    const additionalCosts = num('additionalCosts', 'additional costs')
    const impressions = num('impressions', 'impressions', { integer: true })
    const clicks = num('clicks', 'clicks', { integer: true })
    const leads = num('leads', 'leads', { integer: true })
    const conversions = num('conversions', 'conversions', { integer: true })
    const revenue = num('revenue', 'attributed revenue')
    const marginPct = num('marginPct', 'contribution margin', { max: 100 })
    if (clicks !== null && impressions !== null && clicks > impressions) r.add(f('clicks'), `${L}: clicks cannot be more than impressions.`)
    return { c, idx, L, active: isActive(c), durationDays, mediaSpend, additionalCosts, impressions, clicks, leads, conversions, revenue, marginPct }
  })
  const active = parsed.filter((p) => p.active)
  if (r.errors.length) return { status: 'invalid', errors: r.errors, activeCount: active.length }

  const missing: FieldError[] = []
  for (const p of active) if (p.mediaSpend === null) missing.push({ field: `${p.c.id}.mediaSpend`, message: `${p.L} needs media spend.` })
  if (active.length < 2) return { status: 'incomplete', errors: missing, reason: 'Enter figures for at least two campaigns to compare them.', activeCount: active.length }
  if (missing.length) return { status: 'incomplete', errors: missing, reason: missing.map((m) => m.message).join(' '), activeCount: active.length }

  const campaigns = active.map((p) => {
    const inputs: CampaignInputs = {
      id: p.c.id, name: p.L, objective: isObjective(p.c.objective) ? p.c.objective : null, durationDays: p.durationDays,
      mediaSpend: p.mediaSpend as number, additionalCosts: p.additionalCosts ?? 0, impressions: p.impressions, clicks: p.clicks, leads: p.leads, conversions: p.conversions,
      revenue: p.revenue, marginPct: p.marginPct, attributionWindow: p.c.attributionWindow.trim().slice(0, 60), conversionDefinition: p.c.conversionDefinition.trim().slice(0, 80),
    }
    return { inputs, metrics: computeMetrics(inputs) }
  })
  const result: CampaignResult = { primary: form.primary, campaigns }
  return { status: 'ok', inputs: result, result, errors: [], activeCount: active.length }
}

// ---- Metric table definitions ---------------------------------------------------------------------------

export type Kind = 'money0' | 'money2' | 'int' | 'pct' | 'x'
export type Better = 'lower' | 'higher' | null
export interface MetricDef { key: keyof CampaignMetrics; label: string; basis: string; kind: Kind; better: Better; group: string }

export const METRICS: MetricDef[] = [
  { key: 'totalCost', label: 'Total campaign cost', basis: 'Media spend + additional costs', kind: 'money0', better: null, group: 'Spend' },
  { key: 'mediaSpend', label: 'Media spend', basis: 'Media only', kind: 'money0', better: null, group: 'Spend' },
  { key: 'cpm', label: 'CPM', basis: 'Media spend per 1,000 impressions', kind: 'money2', better: 'lower', group: 'Cost efficiency' },
  { key: 'cpc', label: 'CPC', basis: 'Media spend per click', kind: 'money2', better: 'lower', group: 'Cost efficiency' },
  { key: 'cpl', label: 'CPL', basis: 'Total cost per lead', kind: 'money2', better: 'lower', group: 'Cost efficiency' },
  { key: 'cpa', label: 'CPA', basis: 'Total cost per conversion', kind: 'money2', better: 'lower', group: 'Cost efficiency' },
  { key: 'ctr', label: 'CTR', basis: 'Clicks ÷ impressions', kind: 'pct', better: 'higher', group: 'Conversion efficiency' },
  { key: 'clickToConv', label: 'Click-to-conversion rate', basis: 'Conversions ÷ clicks', kind: 'pct', better: 'higher', group: 'Conversion efficiency' },
  { key: 'impressions', label: 'Impressions', basis: 'As entered', kind: 'int', better: 'higher', group: 'Volume' },
  { key: 'clicks', label: 'Clicks', basis: 'As entered', kind: 'int', better: 'higher', group: 'Volume' },
  { key: 'leads', label: 'Leads', basis: 'As entered', kind: 'int', better: 'higher', group: 'Volume' },
  { key: 'conversions', label: 'Conversions', basis: 'As entered', kind: 'int', better: 'higher', group: 'Volume' },
  { key: 'revenue', label: 'Attributed revenue', basis: 'As entered. Not necessarily incremental', kind: 'money0', better: 'higher', group: 'Revenue' },
  { key: 'roas', label: 'ROAS', basis: 'Attributed revenue ÷ media spend', kind: 'x', better: 'higher', group: 'Revenue' },
  { key: 'contribution', label: 'Contribution after campaign cost', basis: 'Revenue × margin − total cost', kind: 'money0', better: 'higher', group: 'Contribution' },
  { key: 'roi', label: 'Contribution-based ROI', basis: '(Revenue × margin − total cost) ÷ total cost', kind: 'pct', better: 'higher', group: 'Contribution' },
  { key: 'dailyCost', label: 'Total cost per day', basis: 'Total cost ÷ duration', kind: 'money0', better: null, group: 'Per day' },
  { key: 'dailyLeads', label: 'Leads per day', basis: 'Leads ÷ duration', kind: 'int', better: 'higher', group: 'Per day' },
  { key: 'dailyConversions', label: 'Conversions per day', basis: 'Conversions ÷ duration', kind: 'int', better: 'higher', group: 'Per day' },
  { key: 'dailyRevenue', label: 'Attributed revenue per day', basis: 'Revenue ÷ duration', kind: 'money0', better: 'higher', group: 'Per day' },
  { key: 'dailyContribution', label: 'Contribution per day', basis: 'Contribution ÷ duration', kind: 'money0', better: 'higher', group: 'Per day' },
]
const DEF = (k: keyof CampaignMetrics) => METRICS.find((m) => m.key === k) as MetricDef

/** Metrics that matter for each objective. Used only to highlight, never to declare a winner. */
export const OBJECTIVE_METRICS: Record<ObjectiveValue, (keyof CampaignMetrics)[]> = {
  awareness: ['cpm', 'impressions', 'ctr'],
  traffic: ['cpc', 'clicks', 'ctr'],
  'lead-generation': ['cpl', 'leads'],
  sales: ['cpa', 'conversions', 'roas', 'clickToConv'],
  profitability: ['roi', 'contribution'],
}

export function formatMetric(kind: Kind, v: number | null, currency: CurrencyCode): string {
  if (v === null || !Number.isFinite(v)) return 'Not available'
  switch (kind) {
    case 'money0': return formatMoney(v, currency, 0)
    case 'money2': return formatMoney(v, currency, 2)
    case 'int': return formatNumber(v, currency, Number.isInteger(v) ? 0 : 1)
    case 'pct': return formatPercent(v, 2)
    case 'x': return `${formatNumber(v, currency, 2)}x`
  }
}

/** Index of the best campaign for one metric, or null when fewer than two have it or they tie. */
export function bestIndex(metricKey: keyof CampaignMetrics, campaigns: { metrics: CampaignMetrics }[]): number | null {
  const def = DEF(metricKey)
  if (!def.better) return null
  const vals = campaigns.map((c) => c.metrics[metricKey] as number | null)
  const have = vals.map((v, i) => ({ v, i })).filter((x): x is { v: number; i: number } => x.v !== null && Number.isFinite(x.v))
  if (have.length < 2) return null
  const best = have.reduce((a, b) => (def.better === 'lower' ? (b.v < a.v ? b : a) : (b.v > a.v ? b : a)))
  const ties = have.filter((x) => Math.abs(x.v - best.v) < 1e-9)
  return ties.length > 1 ? null : best.i
}

// ---- Insights --------------------------------------------------------------------------------------------

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
const distinct = (xs: string[]) => new Set(xs.map(norm)).size

export function campaignInsights(res: CampaignResult, currency: CurrencyCode): Insight[] {
  const cs = res.campaigns
  const out: Insight[] = []
  const m = (v: number | null, d = 2) => formatMoney(v, currency, d)

  // Comparability warnings first.
  const objectives = cs.map((c) => c.inputs.objective)
  const declared = objectives.filter((o): o is ObjectiveValue => o !== null)
  if (declared.length > 0 && (distinct(declared) > 1 || declared.length < cs.length || declared.some((o) => o !== res.primary))) {
    out.push({ id: 'objectives', tone: 'warning', title: 'The campaigns do not share one objective',
      body: `Campaigns built for different goals should not be judged on the same metric. Awareness spend is not meant to produce sales, and a sales campaign is not meant to maximise impressions. Compare them on ${objectiveLabel(res.primary).toLowerCase()} only if that is what you are trying to decide.` })
  }
  const durations = cs.map((c) => c.inputs.durationDays)
  const knownDur = durations.filter((d): d is number => d !== null)
  if (knownDur.length > 0 && (new Set(knownDur).size > 1 || knownDur.length < cs.length)) {
    out.push({ id: 'durations', tone: 'check', title: 'The campaigns ran for different lengths of time',
      body: knownDur.length < cs.length ? 'Not every campaign has a duration, so per-day figures are incomplete. Totals favour whichever ran longest.' : 'Totals favour the campaign that ran longest. Use the per-day rows to compare pace, remembering that results rarely scale in a straight line with time.' })
  }
  const defs = cs.map((c) => c.inputs.conversionDefinition)
  if (cs.some((c) => c.metrics.conversions !== null) && (distinct(defs) > 1)) {
    out.push({ id: 'definitions', tone: 'warning', title: 'Conversions may mean different things',
      body: 'The conversion definitions differ or are missing. A purchase, a sign-up and a form fill are not the same, so CPA and conversion rates may not be comparable.' })
  }
  const windows = cs.map((c) => c.inputs.attributionWindow)
  if (cs.some((c) => c.metrics.revenue !== null || c.metrics.conversions !== null) && distinct(windows) > 1) {
    out.push({ id: 'windows', tone: 'warning', title: 'Attribution windows differ or are missing',
      body: 'A longer window credits a campaign with more conversions. Results measured on different windows favour the longer one without it being better.' })
  }
  const margins = cs.map((c) => c.inputs.marginPct)
  if (margins.some((x) => x !== null) && new Set(margins.map((x) => (x === null ? 'n' : String(x)))).size > 1) {
    out.push({ id: 'margins', tone: 'note', title: 'Contribution margins differ between campaigns',
      body: 'Each campaign uses its own margin, so a gap in contribution can come from the product mix as well as from the campaign.' })
  }
  for (const c of cs) {
    if (c.metrics.conversionsExceedClicks) {
      out.push({ id: `exceed-${c.inputs.id}`, tone: 'check', title: `${c.inputs.name}: conversions are higher than clicks`,
        body: 'The click-to-conversion rate is left out because the two numbers do not appear to measure the same thing, for example when conversions include calls or store visits.' })
    }
  }

  // Trade-offs.
  const withBoth = cs.filter((c) => c.metrics.cpl !== null && c.metrics.cpa !== null)
  if (withBoth.length >= 2) {
    const lowCpl = withBoth.reduce((a, b) => ((b.metrics.cpl as number) < (a.metrics.cpl as number) ? b : a))
    const lowCpa = withBoth.reduce((a, b) => ((b.metrics.cpa as number) < (a.metrics.cpa as number) ? b : a))
    if (lowCpl.inputs.id !== lowCpa.inputs.id) {
      out.push({ id: 'cpl-vs-cpa', tone: 'note', title: 'The cheapest leads are not the cheapest customers',
        body: `${lowCpl.inputs.name} has the lowest cost per lead (${m(lowCpl.metrics.cpl)}), but ${lowCpa.inputs.name} has the lowest cost per conversion (${m(lowCpa.metrics.cpa)}). If sales matter more than lead volume, look at what happens to leads after they arrive.` })
    }
  }
  const roasBest = bestIndex('roas', cs)
  const roiBest = bestIndex('roi', cs)
  if (roasBest !== null && roiBest !== null && roasBest !== roiBest) {
    out.push({ id: 'roas-vs-roi', tone: 'note', title: 'ROAS and contribution ROI point to different campaigns',
      body: `${cs[roasBest].inputs.name} returns more revenue per unit of media spend. ${cs[roiBest].inputs.name} returns more contribution per unit of total cost. ROAS ignores additional costs and margin, so contribution ROI is the closer guide to value.` })
  }

  // Missing data for the chosen objective.
  const keys = OBJECTIVE_METRICS[res.primary]
  const lacking = cs.filter((c) => keys.every((k) => c.metrics[k] === null))
  if (lacking.length > 0) {
    out.push({ id: 'lacking', tone: 'check', title: `Not enough data to judge ${lacking.map((c) => c.inputs.name).join(' and ')} on ${objectiveLabel(res.primary).toLowerCase()}`,
      body: `The ${objectiveLabel(res.primary).toLowerCase()} view uses ${keys.map((k) => DEF(k).label).join(', ')}. Add the missing figures to include ${lacking.length > 1 ? 'them' : 'it'}.` })
  }

  out.push({ id: 'incremental', tone: 'note', title: 'Attributed revenue is not necessarily extra revenue',
    body: 'Revenue credited to a campaign may include sales that would have happened anyway. Revenue is also not profit: only the contribution after costs is.' })
  out.push({ id: 'history', tone: 'note', title: 'Past results do not guarantee future results',
    body: 'Use this comparison to ask better questions. Audience, season, creative and competition all change, and a result at one budget may not hold at another.' })
  return out
}

// ---- Export ----------------------------------------------------------------------------------------------

export function campaignSummaryText(res: CampaignResult, currency: CurrencyCode): string {
  const lines = ['Campaign Performance Comparator', `Primary objective for this comparison: ${objectiveLabel(res.primary)}.`, 'No overall winner is declared. Attributed revenue is not necessarily incremental. Excludes GST.', '']
  for (const def of METRICS) {
    const vals = res.campaigns.map((c) => formatMetric(def.kind, c.metrics[def.key] as number | null, currency))
    if (res.campaigns.every((c) => c.metrics[def.key] === null)) continue
    lines.push(`${def.label} (${def.basis}): ${res.campaigns.map((c, i) => `${c.inputs.name} ${vals[i]}`).join(' | ')}`)
  }
  return lines.join('\n')
}

export function campaignCsv(res: CampaignResult, currency: CurrencyCode): string {
  const rows: Cell[][] = [
    ['Campaign Performance Comparator'], [`Currency: ${currency} (formatting only, no conversion)`], [`Primary objective: ${objectiveLabel(res.primary)}`], [],
    ['Metric', 'Basis', ...res.campaigns.map((c) => c.inputs.name)],
    ['Objective entered', '', ...res.campaigns.map((c) => (c.inputs.objective ? objectiveLabel(c.inputs.objective) : ''))],
    ['Duration (days)', '', ...res.campaigns.map((c) => c.inputs.durationDays)],
    ['Attribution window', '', ...res.campaigns.map((c) => c.inputs.attributionWindow)],
    ['Conversion definition', '', ...res.campaigns.map((c) => c.inputs.conversionDefinition)],
    ...METRICS.map((d): Cell[] => [d.label, d.basis, ...res.campaigns.map((c) => c.metrics[d.key] as number | null)]),
  ]
  return toCsv(rows)
}
