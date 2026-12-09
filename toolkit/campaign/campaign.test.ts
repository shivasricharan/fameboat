import { describe, expect, it } from 'vitest'
import { EMPTY_CAMPAIGNS, EXAMPLE_CAMPAIGNS, bestIndex, campaignCsv, campaignInsights, campaignSummaryText, emptyCampaign, evaluateCampaigns, formatMetric, type CampaignForm } from './engine'

const ok = (f: CampaignForm) => { const o = evaluateCampaigns(f); if (o.status !== 'ok') throw new Error(`not ok: ${o.status}`); return o.result }
// The specification case, as campaign A, plus a second campaign
const spec = { ...emptyCampaign('c0'), name: 'Spec', mediaSpend: '10000', additionalCosts: '2000', impressions: '100000', clicks: '2000', leads: '100', conversions: '20', revenue: '40000', marginPct: '50' }
const other = { ...emptyCampaign('c1'), name: 'Other', mediaSpend: '5000' }
const two = (a = spec, b = other): CampaignForm => ({ primary: 'sales', campaigns: [a, b] })

describe('Campaign Performance Comparator: specification case', () => {
  const m = ok(two()).campaigns[0].metrics
  it('matches the verification case', () => {
    expect(m.totalCost).toBe(12000)
    expect(m.cpm).toBeCloseTo(100, 9)
    expect(m.cpc).toBe(5)
    expect(m.ctr).toBeCloseTo(2, 9)
    expect(m.cpl).toBe(120)
    expect(m.cpa).toBe(600)
    expect(m.roas).toBe(4)
    expect(m.roi).toBeCloseTo(66.6667, 3)
    expect(m.clickToConv).toBeCloseTo(1, 9)
    expect(m.contribution).toBeCloseTo(8000, 9)
  })
})

describe('only metrics supported by the inputs are produced', () => {
  const o = ok(two())
  it('a campaign with only spend has no rate metrics', () => {
    const m = o.campaigns[1].metrics
    expect(m.totalCost).toBe(5000)
    for (const k of ['cpm', 'cpc', 'ctr', 'cpl', 'cpa', 'clickToConv', 'roas', 'roi', 'contribution'] as const) expect(m[k]).toBeNull()
  })
  it('ROI needs revenue, a margin and a positive cost', () => {
    const noMargin = ok(two({ ...spec, marginPct: '' })).campaigns[0].metrics
    expect(noMargin.roi).toBeNull()
    expect(noMargin.roas).toBe(4)
  })
  it('zero impressions, clicks, leads or conversions never divide by zero', () => {
    const z = ok(two({ ...spec, impressions: '0', clicks: '0', leads: '0', conversions: '0' })).campaigns[0].metrics
    expect(z.cpm).toBeNull(); expect(z.cpc).toBeNull(); expect(z.cpl).toBeNull(); expect(z.cpa).toBeNull(); expect(z.ctr).toBeNull(); expect(z.clickToConv).toBeNull()
  })
  it('zero media spend gives no ROAS', () => {
    expect(ok(two({ ...spec, mediaSpend: '0' })).campaigns[0].metrics.roas).toBeNull()
  })
  it('normalises to daily figures only when a duration is given', () => {
    expect(ok(two()).campaigns[0].metrics.dailyCost).toBeNull()
    const d = ok(two({ ...spec, durationDays: '30' })).campaigns[0].metrics
    expect(d.dailyCost).toBeCloseTo(400, 9)
    expect(d.dailyConversions).toBeCloseTo(20 / 30, 9)
    expect(d.dailyContribution).toBeCloseTo(8000 / 30, 9)
  })
  it('a negative contribution gives a negative ROI', () => {
    const m = ok(two({ ...spec, revenue: '10000' })).campaigns[0].metrics
    expect(m.contribution).toBeCloseTo(-7000, 9)
    expect(m.roi!).toBeLessThan(0)
  })
})

describe('validation', () => {
  it('needs at least two campaigns with figures', () => {
    const o = evaluateCampaigns({ primary: 'sales', campaigns: [spec, emptyCampaign('c1')] })
    expect(o.status).toBe('incomplete')
    expect(evaluateCampaigns(EMPTY_CAMPAIGNS).status).toBe('incomplete')
  })
  it('names the campaign missing media spend', () => {
    const o = evaluateCampaigns(two(spec, { ...other, mediaSpend: '', clicks: '10' }))
    expect(o.status).toBe('incomplete')
    if (o.status === 'incomplete') expect(o.errors[0].field).toBe('c1.mediaSpend')
  })
  it('rejects clicks above impressions', () => {
    const o = evaluateCampaigns(two({ ...spec, clicks: '200000' }))
    expect(o.status).toBe('invalid')
    if (o.status === 'invalid') expect(o.errors.some((e) => e.field === 'c0.clicks')).toBe(true)
  })
  it.each([['mediaSpend', '-1'], ['impressions', '1.5'], ['marginPct', '120'], ['durationDays', '0'], ['revenue', 'abc'], ['leads', '-3']])('rejects %s = %s', (k, v) => {
    expect(evaluateCampaigns(two({ ...spec, [k]: v })).status).toBe('invalid')
  })
  it('leaves conversions above clicks as a warning, not an error', () => {
    const r = ok(two({ ...spec, conversions: '3000' }))
    expect(r.campaigns[0].metrics.conversionsExceedClicks).toBe(true)
    expect(r.campaigns[0].metrics.clickToConv).toBeNull()
    expect(campaignInsights(r, 'INR').some((i) => i.id === 'exceed-c0')).toBe(true)
  })
  it('supports three campaigns', () => {
    const r = ok({ primary: 'sales', campaigns: [spec, other, { ...other, id: 'c2', name: 'Third', mediaSpend: '7000' }] })
    expect(r.campaigns).toHaveLength(3)
  })
})

describe('comparison and insights', () => {
  const r = ok(EXAMPLE_CAMPAIGNS)
  it('picks the better campaign per metric and never on a tie', () => {
    expect(bestIndex('cpl', r.campaigns)).toBe(1) // 16,000/220 < 12,000/100
    expect(bestIndex('cpa', r.campaigns)).toBe(0) // 600 < 727
    expect(bestIndex('totalCost', r.campaigns)).toBeNull() // no direction
    const tie = ok(two(spec, { ...spec, id: 'c1', name: 'Twin' }))
    expect(bestIndex('cpa', tie.campaigns)).toBeNull()
  })
  it('flags cheaper leads that are not cheaper customers', () => {
    expect(campaignInsights(r, 'INR').some((i) => i.id === 'cpl-vs-cpa')).toBe(true)
  })
  it('does not flag differences when definitions and windows match', () => {
    const ids = campaignInsights(r, 'INR').map((i) => i.id)
    expect(ids).not.toContain('definitions'); expect(ids).not.toContain('windows'); expect(ids).not.toContain('durations'); expect(ids).not.toContain('objectives')
  })
  it('warns when definitions, windows, durations and objectives differ', () => {
    const f = two({ ...spec, objective: 'awareness', durationDays: '14', conversionDefinition: 'Sign-up', attributionWindow: '7 days' }, { ...spec, id: 'c1', name: 'B', objective: 'sales', durationDays: '30', conversionDefinition: 'Purchase', attributionWindow: '30 days' })
    const ids = campaignInsights(ok(f), 'INR').map((i) => i.id)
    for (const id of ['definitions', 'windows', 'durations', 'objectives']) expect(ids).toContain(id)
  })
  it('treats case and spacing differences in a definition as the same', () => {
    const f = two({ ...spec, conversionDefinition: 'Paid  Order', attributionWindow: '30 DAYS' }, { ...spec, id: 'c1', name: 'B', conversionDefinition: 'paid order', attributionWindow: '30 days' })
    const ids = campaignInsights(ok(f), 'INR').map((i) => i.id)
    expect(ids).not.toContain('definitions'); expect(ids).not.toContain('windows')
  })
  it('always says revenue is not incremental and history is no guarantee', () => {
    const ids = campaignInsights(r, 'INR').map((i) => i.id)
    expect(ids).toContain('incremental'); expect(ids).toContain('history')
  })
  it('never declares a winner', () => {
    const text = JSON.stringify(campaignInsights(r, 'INR')).toLowerCase() + campaignSummaryText(r, 'INR').toLowerCase()
    expect(text).not.toMatch(/\bthe winner\b|\bwinning campaign\b|best campaign overall/)
  })
})

describe('formatting and export', () => {
  const r = ok(EXAMPLE_CAMPAIGNS)
  it('formats by kind and marks missing values', () => {
    expect(formatMetric('x', 4, 'INR')).toBe('4.00x')
    expect(formatMetric('pct', 66.6667, 'INR')).toBe('66.67%')
    expect(formatMetric('money2', null, 'INR')).toBe('Not available')
  })
  it('summary and CSV list every campaign and a cost basis', () => {
    const t = campaignSummaryText(r, 'INR')
    expect(t).toContain('Search ads'); expect(t).toContain('Social ads'); expect(t).toContain('Total cost per lead')
    const csv = campaignCsv(r, 'INR')
    expect(csv).toContain('CPA,Total cost per conversion,600')
  })
})
