import { describe, expect, it } from 'vitest'
import { EMPTY_MEDIA, EXAMPLE_MEDIA, bestComparable, emptyProposal, evaluateMedia, formatMediaMetric, mediaCsv, mediaInsights, mediaSummaryText, type MediaForm } from './engine'

const ok = (f: MediaForm) => { const o = evaluateMedia(f); if (o.status !== 'ok') throw new Error(`not ok: ${o.status}`); return o.result }
const spec = { ...emptyProposal('m0'), name: 'Spec', channel: 'television', totalCost: '100000', audienceSize: '1000000', uniqueReach: '200000', impressions: '600000' }
const plain = { ...emptyProposal('m1'), name: 'Plain', channel: 'television', totalCost: '80000' }
const two = (a = spec, b = plain): MediaForm => ({ proposals: [a, b] })

describe('Media Plan Comparator: specification case', () => {
  const m = ok(two()).proposals[0].metrics
  it('matches the verification case', () => {
    expect(m.reachPct).toBeCloseTo(20, 9)
    expect(m.frequency).toBeCloseTo(3, 9)
    expect(m.cpm).toBeCloseTo(166.6667, 3)
    expect(m.costPerThousandReached).toBeCloseTo(500, 9)
    expect(m.grp).toBeCloseTo(60, 9)
  })
})

describe('applicable metrics only', () => {
  const o = ok(two())
  it('a proposal with only a cost has no audience metrics', () => {
    const m = o.proposals[1].metrics
    for (const k of ['reachPct', 'frequency', 'grp', 'cpm', 'costPerThousandReached', 'cprp', 'costPerPlacement', 'costPerResponse'] as const) expect(m[k]).toBeNull()
  })
  it('computes cost per placement, response and rating point', () => {
    const m = ok(two({ ...spec, placements: '40', responses: '500', ratingPoints: '50' })).proposals[0].metrics
    expect(m.costPerPlacement).toBe(2500)
    expect(m.costPerResponse).toBe(200)
    expect(m.cprp).toBe(2000)
  })
  it('GRP needs audience, reach and impressions', () => {
    expect(ok(two({ ...spec, audienceSize: '' })).proposals[0].metrics.grp).toBeNull()
    expect(ok(two({ ...spec, impressions: '' })).proposals[0].metrics.grp).toBeNull()
  })
  it('zero impressions or reach never divide by zero', () => {
    const m = ok(two({ ...spec, impressions: '0', uniqueReach: '0' })).proposals[0].metrics
    expect(m.cpm).toBeNull(); expect(m.costPerThousandReached).toBeNull(); expect(m.frequency).toBeNull()
  })
  it('leaves frequency and GRP out when impressions are below reach', () => {
    const r = ok(two({ ...spec, impressions: '100000' }))
    expect(r.proposals[0].metrics.impressionsBelowReach).toBe(true)
    expect(r.proposals[0].metrics.frequency).toBeNull()
    expect(r.proposals[0].metrics.grp).toBeNull()
    expect(mediaInsights(r, 'INR').some((i) => i.id === 'below-m0')).toBe(true)
  })
})

describe('validation', () => {
  it('needs two proposals', () => {
    expect(evaluateMedia(EMPTY_MEDIA).status).toBe('incomplete')
    expect(evaluateMedia({ proposals: [spec, emptyProposal('m1')] }).status).toBe('incomplete')
  })
  it('names the proposal missing a cost', () => {
    const o = evaluateMedia(two(spec, { ...plain, totalCost: '', impressions: '500' }))
    expect(o.status).toBe('incomplete')
    if (o.status === 'incomplete') expect(o.errors[0].field).toBe('m1.totalCost')
  })
  it('rejects reach above the audience', () => {
    const o = evaluateMedia(two({ ...spec, uniqueReach: '2000000' }))
    expect(o.status).toBe('invalid')
    if (o.status === 'invalid') expect(o.errors.some((e) => e.field === 'm0.uniqueReach')).toBe(true)
  })
  it.each([['totalCost', '0'], ['totalCost', '-5'], ['impressions', '2.5'], ['placements', '0'], ['durationDays', '-1'], ['ratingPoints', 'abc']])('rejects %s = %s', (k, v) => {
    expect(evaluateMedia(two({ ...spec, [k]: v })).status).toBe('invalid')
  })
  it('supports three proposals', () => {
    expect(ok({ proposals: [spec, plain, { ...plain, id: 'm2', name: 'Third' }] }).proposals).toHaveLength(3)
  })
})

describe('ranking is only offered when it is fair', () => {
  it('ranks within one channel', () => {
    const r = ok(EXAMPLE_MEDIA)
    expect(bestComparable('cpm', r.proposals)).toBe(0) // 100,000/600,000 < 140,000/640,000
    expect(bestComparable('uniqueReach', r.proposals)).toBe(1)
  })
  it('refuses to rank across channels', () => {
    const r = ok(two(spec, { ...spec, id: 'm1', name: 'Digital', channel: 'display', totalCost: '60000' }))
    expect(bestComparable('cpm', r.proposals)).toBeNull()
    expect(bestComparable('costPerThousandReached', r.proposals)).toBeNull()
  })
  it('refuses to rank when a channel is not stated', () => {
    expect(bestComparable('cpm', ok(two(spec, { ...spec, id: 'm1', channel: '' })).proposals)).toBeNull()
  })
  it('does not rank metrics that have no direction, or ties', () => {
    expect(bestComparable('frequency', ok(EXAMPLE_MEDIA).proposals)).toBeNull()
    expect(bestComparable('cpm', ok(two(spec, { ...spec, id: 'm1', name: 'Twin' })).proposals)).toBeNull()
  })
})

describe('insights', () => {
  it('explains cross-channel limits and never adds reach', () => {
    const r = ok(two(spec, { ...spec, id: 'm1', name: 'Digital', channel: 'display' }))
    const ids = mediaInsights(r, 'INR').map((i) => i.id)
    expect(ids).toContain('cross-channel'); expect(ids).toContain('how-television'); expect(ids).toContain('how-display'); expect(ids).toContain('reach-not-added')
  })
  it('marks vendor or unstated sources as estimates', () => {
    const r = ok(two({ ...spec, source: 'vendor' }, { ...plain, source: 'independent' }))
    const i = mediaInsights(r, 'INR')
    expect(i.some((x) => x.id === 'estimates' && x.body.includes('Spec'))).toBe(true)
    expect(i.some((x) => x.id === 'source-mix')).toBe(true)
  })
  it('flags the CPM versus reach trade-off', () => {
    expect(mediaInsights(ok(EXAMPLE_MEDIA), 'INR').some((i) => i.id === 'cpm-vs-reach')).toBe(true)
  })
  it('flags rating points that differ from calculated GRP', () => {
    const r = ok(two({ ...spec, ratingPoints: '90' }))
    expect(mediaInsights(r, 'INR').some((i) => i.id === 'grp-m0')).toBe(true)
    expect(mediaInsights(ok(two({ ...spec, ratingPoints: '60' })), 'INR').some((i) => i.id === 'grp-m0')).toBe(false)
  })
  it('warns about differing durations and objectives', () => {
    const r = ok(two({ ...spec, durationDays: '14', objective: 'reach' }, { ...plain, durationDays: '28', objective: 'sales' }))
    const ids = mediaInsights(r, 'INR').map((i) => i.id)
    expect(ids).toContain('durations'); expect(ids).toContain('objectives')
  })
  it('never recommends a channel on CPM alone', () => {
    const t = JSON.stringify(mediaInsights(ok(EXAMPLE_MEDIA), 'INR')).toLowerCase()
    expect(t).toContain('no channel should be chosen on cpm alone')
    expect(t).not.toMatch(/you should (buy|choose)/)
  })
})

describe('format and export', () => {
  it('formats and marks missing values', () => {
    expect(formatMediaMetric('pct', 20, 'INR')).toBe('20.0%')
    expect(formatMediaMetric('money2', null, 'INR')).toBe('Not provided')
  })
  it('summary and CSV include channels, sources and a no-combining statement', () => {
    const r = ok(EXAMPLE_MEDIA)
    const t = mediaSummaryText(r, 'INR')
    expect(t).toContain('Radio package (Radio, Vendor estimate)'); expect(t).toContain('not combined')
    const csv = mediaCsv(r, 'INR')
    expect(csv).toContain('Channel,,Radio,Radio'); expect(csv).toContain('Reach is not combined')
  })
  it('guards text that starts with a formula character in CSV', () => {
    const r = ok(two({ ...spec, name: '=HYPERLINK("x")', notes: '+cmd' }))
    const csv = mediaCsv(r, 'INR')
    expect(csv).toContain(`'=HYPERLINK`); expect(csv).toContain(`'+cmd`)
  })
})
