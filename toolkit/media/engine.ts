import { safeDiv } from '../shared/math'
import { Reader, has, type FieldError, type Insight, type Outcome } from '../shared/inputs'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '../shared/format'
import { toCsv, type Cell } from '../shared/csv'

export const MEDIA_TOOL_ID = 'media-plan-comparator'
export const MEDIA_TOOL_VERSION = '1.0.0'

export const CHANNELS = [
  { value: 'television', label: 'Television', how: 'Television audiences usually come from panel measurement, reported as ratings and reach.' },
  { value: 'print', label: 'Print', how: 'Print reach is usually readership estimated from circulation and surveys, not verified views.' },
  { value: 'radio', label: 'Radio', how: 'Radio audiences usually come from listener surveys or diaries, not from a count of plays heard.' },
  { value: 'outdoor', label: 'Outdoor', how: 'Outdoor impressions usually estimate people who could have seen a site, not people who looked at it.' },
  { value: 'display', label: 'Digital display', how: 'Digital display impressions count ads loaded, which may not have been seen. Reach can be duplicated across devices.' },
  { value: 'social', label: 'Social media', how: 'Social impressions and reach are usually reported by the platform itself and defined by it.' },
  { value: 'search', label: 'Search', how: 'Search impressions count appearances for chosen queries. Clicks are the stronger signal; reach is rarely reported.' },
  { value: 'influencer', label: 'Influencer marketing', how: 'Influencer views and reach are usually reported by the creator or platform, and views are counted differently across platforms.' },
  { value: 'other', label: 'Other', how: 'Ask how the vendor defines and measures each number.' },
] as const
export type ChannelValue = (typeof CHANNELS)[number]['value']
export const channelLabel = (v: string) => CHANNELS.find((c) => c.value === v)?.label ?? 'Not stated'
const isChannel = (v: string): v is ChannelValue => CHANNELS.some((c) => c.value === v)

export const SOURCES = [
  { value: 'vendor', label: 'Vendor estimate' },
  { value: 'platform', label: 'Platform-reported' },
  { value: 'independent', label: 'Independent or audited' },
  { value: 'own', label: 'Own research or past campaign' },
] as const
export const sourceLabel = (v: string) => SOURCES.find((s) => s.value === v)?.label ?? 'Not stated'

export const OBJECTIVES = [
  { value: 'awareness', label: 'Awareness' }, { value: 'reach', label: 'Reach' }, { value: 'consideration', label: 'Consideration' },
  { value: 'response', label: 'Response' }, { value: 'sales', label: 'Sales' },
] as const
export const objectiveLabel = (v: string) => OBJECTIVES.find((o) => o.value === v)?.label ?? 'Not stated'

export interface MediaFormItem {
  id: string; name: string; channel: string; objective: string; totalCost: string; durationDays: string
  audienceSize: string; uniqueReach: string; impressions: string; ratingPoints: string; responses: string; placements: string
  source: string; notes: string
}
export interface MediaForm { proposals: MediaFormItem[] }

export const MAX_PROPOSALS = 3
export const emptyProposal = (id: string): MediaFormItem => ({ id, name: '', channel: '', objective: '', totalCost: '', durationDays: '', audienceSize: '', uniqueReach: '', impressions: '', ratingPoints: '', responses: '', placements: '', source: '', notes: '' })
export const EMPTY_MEDIA: MediaForm = { proposals: [emptyProposal('m0'), emptyProposal('m1')] }
export const EXAMPLE_MEDIA: MediaForm = {
  proposals: [
    { ...emptyProposal('m0'), name: 'Radio package', channel: 'radio', objective: 'reach', totalCost: '100000', durationDays: '28', audienceSize: '1000000', uniqueReach: '200000', impressions: '600000', placements: '120', source: 'vendor', notes: 'Drive-time slots on two stations' },
    { ...emptyProposal('m1'), name: 'Radio alternative', channel: 'radio', objective: 'reach', totalCost: '140000', durationDays: '28', audienceSize: '1000000', uniqueReach: '320000', impressions: '640000', placements: '90', source: 'independent', notes: 'Wider spread, fewer repeats' },
  ],
}

export interface MediaInputs {
  id: string; name: string; channel: ChannelValue | null; objective: string; totalCost: number; durationDays: number | null
  audienceSize: number | null; uniqueReach: number | null; impressions: number | null; ratingPoints: number | null
  responses: number | null; placements: number | null; source: string; notes: string
}
export interface MediaMetrics {
  totalCost: number; durationDays: number | null; audienceSize: number | null; uniqueReach: number | null; impressions: number | null; placements: number | null
  reachPct: number | null; frequency: number | null; grp: number | null; ratingPoints: number | null
  cpm: number | null; costPerThousandReached: number | null; cprp: number | null; costPerPlacement: number | null; costPerResponse: number | null
  /** True when impressions are lower than unique reach, so frequency would be under 1. */
  impressionsBelowReach: boolean
}
export interface MediaResult { proposals: { inputs: MediaInputs; metrics: MediaMetrics }[] }

export function computeMediaMetrics(p: MediaInputs): MediaMetrics {
  const div = (a: number | null, b: number | null) => (a === null || b === null ? null : safeDiv(a, b))
  const below = p.impressions !== null && p.uniqueReach !== null && p.uniqueReach > 0 && p.impressions < p.uniqueReach
  const reachPct = (() => { const v = div(p.uniqueReach, p.audienceSize); return v === null ? null : v * 100 })()
  const frequency = below ? null : div(p.impressions, p.uniqueReach)
  const grp = reachPct !== null && frequency !== null ? reachPct * frequency : null
  const k = (v: number | null) => (v === null ? null : v * 1000)
  return {
    totalCost: p.totalCost, durationDays: p.durationDays, audienceSize: p.audienceSize, uniqueReach: p.uniqueReach, impressions: p.impressions, placements: p.placements,
    reachPct, frequency, grp, ratingPoints: p.ratingPoints,
    cpm: k(div(p.totalCost, p.impressions)),
    costPerThousandReached: k(div(p.totalCost, p.uniqueReach)),
    cprp: div(p.totalCost, p.ratingPoints),
    costPerPlacement: div(p.totalCost, p.placements),
    costPerResponse: div(p.totalCost, p.responses),
    impressionsBelowReach: below,
  }
}

const NUMERIC = ['totalCost', 'durationDays', 'audienceSize', 'uniqueReach', 'impressions', 'ratingPoints', 'responses', 'placements'] as const
export const proposalLabel = (name: string, index: number) => name.trim() || `Proposal ${String.fromCharCode(65 + index)}`

export function evaluateMedia(form: MediaForm): Outcome<MediaResult, MediaResult> & { activeCount: number } {
  const r = new Reader()
  const parsed = form.proposals.map((p, idx) => {
    const L = proposalLabel(p.name, idx)
    const f = (k: string) => `${p.id}.${k}`
    const num = (k: keyof MediaFormItem, label: string, o: { above?: boolean; integer?: boolean; max?: number } = {}) => r.num(p[k], f(k), { label: `${L}: ${label}`, min: 0, ...o })
    const totalCost = num('totalCost', 'total cost', { above: true })
    const durationDays = num('durationDays', 'duration', { above: true, max: 3650 })
    const audienceSize = num('audienceSize', 'target audience size', { above: true, integer: true })
    const uniqueReach = num('uniqueReach', 'unique reach', { integer: true })
    const impressions = num('impressions', 'impressions', { integer: true })
    const ratingPoints = num('ratingPoints', 'rating points', { above: true, max: 1e6 })
    const responses = num('responses', 'clicks or responses', { integer: true })
    const placements = num('placements', 'placements', { above: true, integer: true })
    if (audienceSize !== null && uniqueReach !== null && uniqueReach > audienceSize) r.add(f('uniqueReach'), `${L}: unique reach cannot be more than the target audience size.`)
    return { p, L, active: NUMERIC.some((k) => has(p[k])), totalCost, durationDays, audienceSize, uniqueReach, impressions, ratingPoints, responses, placements }
  })
  const active = parsed.filter((x) => x.active)
  if (r.errors.length) return { status: 'invalid', errors: r.errors, activeCount: active.length }
  const missing: FieldError[] = []
  for (const x of active) if (x.totalCost === null) missing.push({ field: `${x.p.id}.totalCost`, message: `${x.L} needs a total cost.` })
  if (active.length < 2) return { status: 'incomplete', errors: missing, reason: 'Enter figures for at least two proposals to compare them.', activeCount: active.length }
  if (missing.length) return { status: 'incomplete', errors: missing, reason: missing.map((m) => m.message).join(' '), activeCount: active.length }

  const proposals = active.map((x) => {
    const inputs: MediaInputs = {
      id: x.p.id, name: x.L, channel: isChannel(x.p.channel) ? x.p.channel : null, objective: x.p.objective, totalCost: x.totalCost as number, durationDays: x.durationDays,
      audienceSize: x.audienceSize, uniqueReach: x.uniqueReach, impressions: x.impressions, ratingPoints: x.ratingPoints, responses: x.responses, placements: x.placements,
      source: x.p.source, notes: x.p.notes.trim().slice(0, 300),
    }
    return { inputs, metrics: computeMediaMetrics(inputs) }
  })
  const result: MediaResult = { proposals }
  return { status: 'ok', inputs: result, result, errors: [], activeCount: active.length }
}

// ---- Table definitions -----------------------------------------------------------------------------------

export type Kind = 'money0' | 'money2' | 'int' | 'pct' | 'dec'
export interface MediaMetricDef { key: keyof MediaMetrics; label: string; basis: string; kind: Kind; better: 'lower' | 'higher' | null; group: string; ranked: boolean }

export const MEDIA_METRICS: MediaMetricDef[] = [
  { key: 'totalCost', label: 'Investment', basis: 'Total cost as quoted', kind: 'money0', better: null, group: 'Investment and delivery', ranked: false },
  { key: 'durationDays', label: 'Duration (days)', basis: 'As entered', kind: 'int', better: null, group: 'Investment and delivery', ranked: false },
  { key: 'placements', label: 'Placements or deliverables', basis: 'As entered', kind: 'int', better: null, group: 'Investment and delivery', ranked: false },
  { key: 'audienceSize', label: 'Target audience size', basis: 'As entered', kind: 'int', better: null, group: 'Audience', ranked: false },
  { key: 'uniqueReach', label: 'Estimated unique reach', basis: 'People reached at least once, as entered', kind: 'int', better: 'higher', group: 'Audience', ranked: true },
  { key: 'reachPct', label: 'Reach', basis: 'Unique reach ÷ target audience', kind: 'pct', better: 'higher', group: 'Audience', ranked: true },
  { key: 'impressions', label: 'Estimated impressions', basis: 'Opportunities to see, as entered', kind: 'int', better: null, group: 'Audience', ranked: false },
  { key: 'frequency', label: 'Average frequency', basis: 'Impressions ÷ unique reach', kind: 'dec', better: null, group: 'Audience', ranked: false },
  { key: 'grp', label: 'GRP', basis: 'Reach % × average frequency', kind: 'dec', better: 'higher', group: 'Audience', ranked: true },
  { key: 'ratingPoints', label: 'Rating points (as quoted)', basis: 'As entered by the vendor', kind: 'dec', better: 'higher', group: 'Audience', ranked: true },
  { key: 'cpm', label: 'CPM', basis: 'Total cost per 1,000 impressions', kind: 'money2', better: 'lower', group: 'Cost efficiency', ranked: true },
  { key: 'costPerThousandReached', label: 'Cost per 1,000 people reached', basis: 'Total cost ÷ unique reach × 1,000', kind: 'money2', better: 'lower', group: 'Cost efficiency', ranked: true },
  { key: 'cprp', label: 'Cost per rating point', basis: 'Total cost ÷ rating points', kind: 'money0', better: 'lower', group: 'Cost efficiency', ranked: true },
  { key: 'costPerPlacement', label: 'Cost per placement', basis: 'Total cost ÷ placements', kind: 'money0', better: 'lower', group: 'Cost efficiency', ranked: true },
  { key: 'costPerResponse', label: 'Cost per response', basis: 'Total cost ÷ clicks or responses', kind: 'money2', better: 'lower', group: 'Cost efficiency', ranked: true },
]

export function formatMediaMetric(kind: Kind, v: number | null, currency: CurrencyCode): string {
  if (v === null || !Number.isFinite(v)) return 'Not provided'
  switch (kind) {
    case 'money0': return formatMoney(v, currency, 0)
    case 'money2': return formatMoney(v, currency, 2)
    case 'int': return formatNumber(v, currency, 0)
    case 'pct': return formatPercent(v, 1)
    case 'dec': return formatNumber(v, currency, 2)
  }
}

/**
 * Index of the better proposal on one metric, but only when it is fair to say so:
 * at least two proposals have the figure, and they all use the same channel.
 * Different channels measure audiences differently, so no ranking is offered across them.
 */
export function bestComparable(key: keyof MediaMetrics, proposals: { inputs: MediaInputs; metrics: MediaMetrics }[]): number | null {
  const def = MEDIA_METRICS.find((d) => d.key === key)
  if (!def || !def.ranked || !def.better) return null
  const have = proposals.map((p, i) => ({ v: p.metrics[key] as number | null, i, ch: p.inputs.channel })).filter((x): x is { v: number; i: number; ch: ChannelValue | null } => x.v !== null && Number.isFinite(x.v))
  if (have.length < 2) return null
  if (have.some((x) => x.ch === null || x.ch !== have[0].ch)) return null
  const best = have.reduce((a, b) => (def.better === 'lower' ? (b.v < a.v ? b : a) : (b.v > a.v ? b : a)))
  return have.filter((x) => Math.abs(x.v - best.v) < 1e-9).length > 1 ? null : best.i
}

// ---- Insights --------------------------------------------------------------------------------------------

export function mediaInsights(res: MediaResult, currency: CurrencyCode): Insight[] {
  const ps = res.proposals
  const out: Insight[] = []
  const m = (v: number | null, d = 2) => formatMoney(v, currency, d)
  const channels = ps.map((p) => p.inputs.channel)
  const sameChannel = channels.every((c) => c !== null && c === channels[0])

  if (!sameChannel) {
    const named = [...new Set(ps.map((p) => channelLabel(p.inputs.channel ?? '')))].join(', ')
    out.push({ id: 'cross-channel', tone: 'warning', title: 'These proposals use different, or unstated, channels',
      body: `Channels (${named}) measure audiences in different ways. A television rating, an outdoor impression, a display impression and an influencer view are not the same thing, so the figures are shown side by side for reference but not ranked. Compare them on what each is meant to do for your objective.` })
    for (const ch of CHANNELS) {
      if (ps.some((p) => p.inputs.channel === ch.value)) out.push({ id: `how-${ch.value}`, tone: 'note', title: `How ${ch.label.toLowerCase()} is measured`, body: ch.how })
    }
  }

  out.push({ id: 'reach-not-added', tone: 'note', title: 'Reach is never added across proposals',
    body: 'If you bought more than one, some people would be reached by both. Without audience duplication data the combined reach cannot be known. Adding the numbers would overstate it, and assuming no overlap would do the same, so no combined reach is shown.' })

  const estimated = ps.filter((p) => p.inputs.source === '' || p.inputs.source === 'vendor')
  if (estimated.length > 0) {
    out.push({ id: 'estimates', tone: 'check', title: 'Some figures are estimates, not verified results',
      body: `${estimated.map((p) => p.inputs.name).join(' and ')} ${estimated.length > 1 ? 'rely' : 'relies'} on vendor figures or on a source that was not stated. Reach, impressions and ratings are projections. Ask how each was produced and whether it has been audited.` })
  }
  const sources = new Set(ps.map((p) => p.inputs.source || 'unstated'))
  if (sources.size > 1 && sources.has('independent')) {
    out.push({ id: 'source-mix', tone: 'note', title: 'The proposals rest on different kinds of measurement', body: 'Independent figures and vendor figures do not carry the same weight. A better-looking vendor number is not automatically a better proposal.' })
  }

  for (const p of ps) {
    if (p.metrics.impressionsBelowReach) {
      out.push({ id: `below-${p.inputs.id}`, tone: 'warning', title: `${p.inputs.name}: impressions are lower than unique reach`,
        body: 'That would mean each person saw the ad less than once on average, which suggests the two numbers are measured differently. Frequency and GRP are left out until the figures are checked.' })
    }
    if (p.inputs.ratingPoints !== null && p.metrics.grp !== null && Math.abs(p.inputs.ratingPoints - p.metrics.grp) / Math.max(p.metrics.grp, 1e-9) > 0.1) {
      out.push({ id: `grp-${p.inputs.id}`, tone: 'check', title: `${p.inputs.name}: quoted rating points differ from the calculated GRP`,
        body: `The vendor quotes ${formatNumber(p.inputs.ratingPoints, currency, 1)} rating points, while reach × frequency gives ${formatNumber(p.metrics.grp, currency, 1)}. They may be defined on different audiences. Ask which one the plan is built on.` })
    }
  }

  const durs = ps.map((p) => p.inputs.durationDays).filter((d): d is number => d !== null)
  if (durs.length > 0 && (new Set(durs).size > 1 || durs.length < ps.length)) {
    out.push({ id: 'durations', tone: 'check', title: 'The proposals run for different lengths of time', body: 'Reach builds over time and frequency depends on it, so a longer flight will usually show a higher reach for more money. Compare like for like where you can.' })
  }
  const objs = new Set(ps.map((p) => p.inputs.objective || 'unstated'))
  if (objs.size > 1) {
    out.push({ id: 'objectives', tone: 'check', title: 'The proposals serve different objectives', body: 'A proposal built for reach and one built for response answer different questions. Judge each against what you need it to achieve.' })
  }

  // Trade-offs, only on comparable metrics.
  const cpmBest = bestComparable('cpm', ps)
  const reachBest = bestComparable('uniqueReach', ps)
  if (cpmBest !== null && reachBest !== null && cpmBest !== reachBest) {
    out.push({ id: 'cpm-vs-reach', tone: 'note', title: 'The lowest CPM is not the widest reach',
      body: `${ps[cpmBest].inputs.name} has the lowest CPM (${m(ps[cpmBest].metrics.cpm)}), but ${ps[reachBest].inputs.name} reaches more people. A low CPM can come from showing the ad many times to the same people, so check frequency alongside it.` })
  }
  const freqs = ps.filter((p) => p.metrics.frequency !== null)
  if (freqs.length >= 2) {
    out.push({ id: 'freq', tone: 'note', title: 'Reach and frequency pull in different directions',
      body: 'For a similar budget, more reach usually means each person is exposed fewer times, and more frequency means fewer people are reached. Which suits you depends on whether you need many people to notice you once, or fewer people to be told several times.' })
  }

  const gaps = ps.filter((p) => p.metrics.cpm === null && p.metrics.costPerThousandReached === null && p.metrics.cprp === null)
  if (gaps.length > 0) {
    out.push({ id: 'gaps', tone: 'check', title: `${gaps.map((p) => p.inputs.name).join(' and ')} cannot be compared on cost efficiency`, body: 'Add impressions, unique reach or rating points to see cost per thousand figures. Until then only the quoted investment is available.' })
  }
  const withNotes = ps.filter((p) => p.inputs.notes)
  if (withNotes.length > 0) out.push({ id: 'notes', tone: 'note', title: 'Your qualitative notes sit outside the numbers', body: 'Placement quality, audience fit, creative formats, flexibility and the vendor’s track record matter as much as the metrics here. Weigh your notes alongside the table.' })
  out.push({ id: 'cpm-not-decider', tone: 'note', title: 'No channel should be chosen on CPM alone', body: 'Cost per thousand says what it costs to be seen, not whether the right people saw it or what they did next. Use it as one input among reach, frequency, measurement quality and suitability.' })
  return out
}

// ---- Export ----------------------------------------------------------------------------------------------

export function mediaSummaryText(res: MediaResult, currency: CurrencyCode): string {
  const lines = ['Media Plan Comparator', 'Figures are estimates from the proposals entered. Reach is not combined across proposals. Metrics across different channels are not ranked.', '']
  lines.push(`Proposals: ${res.proposals.map((p) => `${p.inputs.name} (${channelLabel(p.inputs.channel ?? '')}, ${sourceLabel(p.inputs.source)})`).join(' | ')}`)
  for (const d of MEDIA_METRICS) {
    if (res.proposals.every((p) => p.metrics[d.key] === null)) continue
    lines.push(`${d.label} (${d.basis}): ${res.proposals.map((p) => `${p.inputs.name} ${formatMediaMetric(d.kind, p.metrics[d.key] as number | null, currency)}`).join(' | ')}`)
  }
  return lines.join('\n')
}

export function mediaCsv(res: MediaResult, currency: CurrencyCode): string {
  const rows: Cell[][] = [
    ['Media Plan Comparator'], [`Currency: ${currency} (formatting only, no conversion)`], ['Estimates only. Reach is not combined across proposals.'], [],
    ['Item', 'Basis', ...res.proposals.map((p) => p.inputs.name)],
    ['Channel', '', ...res.proposals.map((p) => channelLabel(p.inputs.channel ?? ''))],
    ['Objective', '', ...res.proposals.map((p) => objectiveLabel(p.inputs.objective))],
    ['Measurement source', '', ...res.proposals.map((p) => sourceLabel(p.inputs.source))],
    ...MEDIA_METRICS.map((d): Cell[] => [d.label, d.basis, ...res.proposals.map((p) => p.metrics[d.key] as number | null)]),
    ['Notes', '', ...res.proposals.map((p) => p.inputs.notes)],
  ]
  return toCsv(rows)
}
