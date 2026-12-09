import { describe, expect, it } from 'vitest'
import { DEFAULT_CONSERVATIVE, DEFAULT_OPTIMISTIC, EMPTY_MARKETING, EXAMPLE_MARKETING, applyMarketingScenario, calculateMarketing, evaluateMarketing, marketingCsv, marketingDrivers, marketingInsights, marketingSummaryText, parseMarketingScenario, type MarketingForm } from './engine'

const ok = (f: MarketingForm) => { const o = evaluateMarketing(f); if (o.status !== 'ok') throw new Error(`not ok: ${o.status}`); return o }

describe('Marketing Investment Planner: specification case', () => {
  const { inputs, result: r } = ok(EXAMPLE_MARKETING)
  it('matches the verification case', () => {
    expect(r.customers).toBe(50)
    expect(r.leads).toBe(500)
    expect(r.leadSpend).toBe(50000)
    expect(r.totalInvestment).toBe(55000)
    expect(r.cac).toBe(1100)
    expect(r.modelledRevenue).toBe(100000)
    expect(r.contributionBefore).toBeCloseTo(60000, 6)
    expect(r.contributionAfter).toBeCloseTo(5000, 6)
  })
  it('spreads investment over the duration', () => {
    expect(r.perMonth).toBeCloseTo(55000 / 3, 6)
    expect(r.perWeek).toBeCloseTo(55000 / (3 * 52 / 12), 6)
    expect(r.leadsPerMonth).toBeCloseTo(500 / 3, 6)
    expect(inputs.durationMonths).toBe(3)
  })
})

describe('rounding', () => {
  it('rounds customers and leads up', () => {
    const r = ok({ ...EXAMPLE_MARKETING, targetRevenue: '100001', durationMonths: '' }).result
    expect(r.customers).toBe(51)
    expect(r.leads).toBe(510)
    expect(r.modelledRevenue).toBe(102000)
  })
  it('does not add a customer because of floating-point noise', () => {
    // 57 / (57 / 100) is 100.00000000000001 in floating point
    const r = ok({ ...EXAMPLE_MARKETING, targetRevenue: '5700', avgOrderValue: '100', conversionRatePct: '57', costPerLead: '0', additionalCosts: '' }).result
    expect(r.customers).toBe(57)
    expect(r.leads).toBe(100)
  })
  it('handles a target below one order', () => {
    expect(ok({ ...EXAMPLE_MARKETING, targetRevenue: '500' }).result.customers).toBe(1)
  })
})

describe('optional inputs', () => {
  it('omits contribution when no margin is entered', () => {
    const r = ok({ ...EXAMPLE_MARKETING, contributionMarginPct: '' }).result
    expect(r.contributionBefore).toBeNull()
    expect(r.contributionAfter).toBeNull()
    expect(r.contributionPerCustomer).toBeNull()
  })
  it('treats a blank additional cost as zero and omits duration figures', () => {
    const r = ok({ ...EXAMPLE_MARKETING, additionalCosts: '', durationMonths: '' }).result
    expect(r.totalInvestment).toBe(50000)
    expect(r.perMonth).toBeNull()
  })
  it('accepts a zero cost per lead', () => {
    expect(ok({ ...EXAMPLE_MARKETING, costPerLead: '0' }).result.leadSpend).toBe(0)
  })
  it('accepts 100% conversion', () => {
    expect(ok({ ...EXAMPLE_MARKETING, conversionRatePct: '100' }).result.leads).toBe(50)
  })
})

describe('validation', () => {
  it('is incomplete for an empty form and names what is missing', () => {
    const o = evaluateMarketing(EMPTY_MARKETING)
    expect(o.status).toBe('incomplete')
    if (o.status === 'incomplete') expect(o.errors.map((e) => e.field)).toEqual(['targetRevenue', 'avgOrderValue', 'conversionRatePct', 'costPerLead'])
  })
  it.each([
    ['targetRevenue', '0'], ['targetRevenue', '-5'], ['avgOrderValue', '0'], ['conversionRatePct', '0'], ['conversionRatePct', '101'],
    ['costPerLead', '-1'], ['contributionMarginPct', '101'], ['contributionMarginPct', '-1'], ['additionalCosts', '-1'], ['durationMonths', '0'], ['targetRevenue', 'abc'], ['targetRevenue', '1e30'],
  ])('rejects %s = %s', (field, value) => {
    const o = evaluateMarketing({ ...EXAMPLE_MARKETING, [field]: value })
    expect(o.status).toBe('invalid')
    if (o.status === 'invalid') expect(o.errors.some((e) => e.field === field)).toBe(true)
  })
  it('accepts Indian grouping and currency symbols', () => {
    expect(ok({ ...EXAMPLE_MARKETING, targetRevenue: '₹1,00,000' }).inputs.targetRevenue).toBe(100000)
  })
})

describe('scenarios', () => {
  const base = ok(EXAMPLE_MARKETING)
  it('applies relative changes without touching the entered inputs', () => {
    const before = JSON.stringify(base.inputs)
    const p = parseMarketingScenario(DEFAULT_CONSERVATIVE, base.inputs, 'c')
    expect(p.values).toEqual({ conv: -20, cpl: 20, aov: -10 })
    const s = applyMarketingScenario(base.inputs, p.values!)
    expect(s.conversionRatePct).toBeCloseTo(8, 9)
    expect(s.costPerLead).toBeCloseTo(120, 9)
    expect(s.avgOrderValue).toBeCloseTo(1800, 9)
    expect(JSON.stringify(base.inputs)).toBe(before)
  })
  it('conservative costs more and optimistic costs less than base', () => {
    const cons = calculateMarketing(applyMarketingScenario(base.inputs, parseMarketingScenario(DEFAULT_CONSERVATIVE, base.inputs, 'c').values!))
    const opt = calculateMarketing(applyMarketingScenario(base.inputs, parseMarketingScenario(DEFAULT_OPTIMISTIC, base.inputs, 'o').values!))
    expect(cons.totalInvestment).toBeGreaterThan(base.result.totalInvestment)
    expect(opt.totalInvestment).toBeLessThan(base.result.totalInvestment)
  })
  it('rejects a change that pushes conversion above 100%', () => {
    const hi = ok({ ...EXAMPLE_MARKETING, conversionRatePct: '90' })
    const p = parseMarketingScenario({ conv: '20', cpl: '0', aov: '0' }, hi.inputs, 'o')
    expect(p.values).toBeNull()
    expect(p.errors['o.conv']).toMatch(/above 100%/)
  })
  it('rejects non-numeric and out-of-range changes', () => {
    expect(parseMarketingScenario({ conv: 'x', cpl: '0', aov: '0' }, base.inputs, 'c').values).toBeNull()
    expect(parseMarketingScenario({ conv: '-96', cpl: '0', aov: '0' }, base.inputs, 'c').values).toBeNull()
  })
})

describe('drivers and insights', () => {
  const base = ok(EXAMPLE_MARKETING)
  it('ranks drivers by their effect on investment', () => {
    const d = marketingDrivers(base.inputs, base.result)
    expect(d).toHaveLength(3)
    expect(d[0].investment).toBeGreaterThanOrEqual(d[1].investment)
    expect(d[1].investment).toBeGreaterThanOrEqual(d[2].investment)
    // 10% lower conversion: leads 500/0.9 -> 556, spend 55,600 + 5,000
    expect(d.find((x) => x.id === 'conversion')!.investment).toBeCloseTo(Math.ceil(50 / 0.09) * 100 + 5000, 6)
  })
  it('warns when marketing cost exceeds contribution', () => {
    const loss = ok({ ...EXAMPLE_MARKETING, costPerLead: '150' })
    const ins = marketingInsights(loss.inputs, loss.result, 'INR', marketingDrivers(loss.inputs, loss.result))
    expect(loss.result.contributionAfter!).toBeLessThan(0)
    expect(ins.some((x) => x.id === 'cost-exceeds' && x.tone === 'warning')).toBe(true)
  })
  it('asks for a margin when none is entered, and never claims a forecast', () => {
    const nm = ok({ ...EXAMPLE_MARKETING, contributionMarginPct: '' })
    const ins = marketingInsights(nm.inputs, nm.result, 'INR', marketingDrivers(nm.inputs, nm.result))
    expect(ins.some((x) => x.id === 'no-margin')).toBe(true)
    expect(ins.some((x) => x.id === 'model' && /not a forecast/i.test(x.title))).toBe(true)
  })
})

describe('export', () => {
  const base = ok(EXAMPLE_MARKETING)
  it('summary and CSV include the key figures', () => {
    const t = marketingSummaryText(base.inputs, base.result, 'INR', [])
    expect(t).toContain('Required customers: 50')
    expect(t).toContain('₹55,000')
    const csv = marketingCsv(base.inputs, base.result, 'INR', [{ name: 'Base', result: base.result }])
    expect(csv).toContain('Total marketing investment,55000')
    expect(csv).toContain('Hypothetical scenarios')
  })
})
