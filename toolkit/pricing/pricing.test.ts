import { describe, expect, it } from 'vitest'
import { applyScenario, calculatePricing, isScenarioActive } from './engine'
import { evaluatePricing } from './validate'
import { pricingInsights } from './insights'
import { pricingCsv, pricingSummaryText } from './export'
import { EXAMPLE_FORM, EMPTY_FORM } from './example'
import { NO_SCENARIO, type PricingFormState, type PricingInputs } from './types'

const base = (over: Partial<PricingInputs> = {}): PricingInputs => ({
  roles: [{ id: 'a', name: 'Team', hours: 100, hourlyCost: 800 }],
  vendorCosts: 0, softwareCosts: 0, productionCosts: 0, otherDirectCosts: 0, allocatedOverheads: 0,
  overheadsInHourlyCost: false, contingencyPct: 0, desiredMarginPct: 20, proposedQuotation: 100000, ...over,
})
const form = (over: Partial<PricingFormState> = {}): PricingFormState => ({ ...EMPTY_FORM('r1'), roles: [{ id: 'r1', name: 'Team', hours: '100', hourlyCost: '800' }], desiredMarginPct: '20', ...over })

describe('specification verification case', () => {
  it('cost 80,000, margin 20%, quotation 100,000', () => {
    const r = calculatePricing(base())
    expect(r.totalCost).toBeCloseTo(80000, 6)
    expect(r.requiredQuotation).toBeCloseTo(100000, 6)
    expect(r.profit).toBeCloseTo(20000, 6)
    expect(r.marginPct).toBeCloseTo(20, 6)
    expect(r.markupPct).toBeCloseTo(25, 6)
    expect(r.effectiveRate).toBeCloseTo(1000, 6)
  })
})

describe('calculation chain', () => {
  const inputs = base({
    roles: [{ id: 'a', name: 'A', hours: 20, hourlyCost: 1500 }, { id: 'b', name: 'B', hours: 60, hourlyCost: 1000 }, { id: 'c', name: 'C', hours: 80, hourlyCost: 1200 }],
    vendorCosts: 40000, softwareCosts: 10000, productionCosts: 20000, otherDirectCosts: 5000,
    allocatedOverheads: 60000, contingencyPct: 10, desiredMarginPct: 25, proposedQuotation: null,
  })
  const r = calculatePricing(inputs)
  it('builds up each cost layer', () => {
    expect(r.labourCost).toBe(186000)
    expect(r.externalCosts).toBe(75000)
    expect(r.directCost).toBe(261000)
    expect(r.baseCost).toBe(321000)
    expect(r.contingency).toBeCloseTo(32100, 6)
    expect(r.totalCost).toBeCloseTo(353100, 6)
    expect(r.totalHours).toBe(160)
  })
  it('prices for the desired margin and reports it back', () => {
    expect(r.requiredQuotation).toBeCloseTo(353100 / 0.75, 6)
    expect(r.quotationBasis).toBe('required')
    expect(r.marginPct).toBeCloseTo(25, 9)
    expect(r.markupPct).toBeCloseTo((25 / 75) * 100, 9) // margin 25% = markup 33.33%
  })
  it('uses a proposed quotation when given', () => {
    const p = calculatePricing({ ...inputs, proposedQuotation: 400000 })
    expect(p.quotationBasis).toBe('proposed')
    expect(p.profit).toBeCloseTo(46900, 6)
    expect(p.marginPct).toBeCloseTo((46900 / 400000) * 100, 9)
    expect(p.effectiveRate).toBeCloseTo(2500, 9)
  })
  it('shows a loss as negative profit, not zero', () => {
    const p = calculatePricing({ ...inputs, proposedQuotation: 300000 })
    expect(p.profit).toBeCloseTo(-53100, 6)
    expect(p.marginPct).toBeLessThan(0)
  })
})

describe('margin versus markup', () => {
  it.each([[10, 11.1111], [20, 25], [50, 100], [75, 300]])('%d%% margin is %d%% markup', (m, mk) => {
    const r = calculatePricing(base({ desiredMarginPct: m, proposedQuotation: null }))
    expect(r.marginPct).toBeCloseTo(m, 6)
    expect(r.markupPct).toBeCloseTo(mk, 3)
  })
  it('zero margin prices at cost', () => {
    const r = calculatePricing(base({ desiredMarginPct: 0, proposedQuotation: null }))
    expect(r.requiredQuotation).toBeCloseTo(r.totalCost, 9)
    expect(r.profit).toBeCloseTo(0, 9)
  })
})

describe('overheads are never double-counted', () => {
  it('ignores allocated overheads when hourly costs already include them', () => {
    const a = calculatePricing(base({ allocatedOverheads: 20000, overheadsInHourlyCost: true }))
    const b = calculatePricing(base({ allocatedOverheads: 0 }))
    expect(a.overheads).toBe(0)
    expect(a.totalCost).toBe(b.totalCost)
  })
  it('adds them otherwise, and applies contingency to them', () => {
    const r = calculatePricing(base({ allocatedOverheads: 20000, contingencyPct: 10 }))
    expect(r.overheads).toBe(20000)
    expect(r.totalCost).toBeCloseTo(100000 * 1.1, 6)
  })
})

describe('zero hours', () => {
  it('reports the billing rate as unavailable, never zero or Infinity', () => {
    const r = calculatePricing(base({ roles: [], vendorCosts: 50000, proposedQuotation: 80000 }))
    expect(r.totalHours).toBe(0)
    expect(r.effectiveRate).toBeNull()
    expect(r.requiredRate).toBeNull()
    expect(r.blendedHourlyCost).toBeNull()
    expect(r.costPerHour).toBeNull()
  })
})

describe('validation', () => {
  it('rejects negatives, text and out-of-range values', () => {
    expect(evaluatePricing(form({ vendorCosts: '-1' })).status).toBe('invalid')
    expect(evaluatePricing(form({ vendorCosts: 'abc' })).status).toBe('invalid')
    expect(evaluatePricing(form({ desiredMarginPct: '100' })).status).toBe('invalid')
    expect(evaluatePricing(form({ desiredMarginPct: '120' })).status).toBe('invalid')
    expect(evaluatePricing(form({ contingencyPct: '101' })).status).toBe('invalid')
    expect(evaluatePricing(form({ proposedQuotation: '0' })).status).toBe('invalid')
    expect(evaluatePricing(form({ vendorCosts: '1e15' })).status).toBe('invalid')
    expect(evaluatePricing(form({ vendorCosts: '99999999999999999999' })).status).toBe('invalid')
  })
  it('accepts margin of 0 and 99.9', () => {
    expect(evaluatePricing(form({ desiredMarginPct: '0' })).status).toBe('ok')
    const o = evaluatePricing(form({ desiredMarginPct: '99.9' }))
    expect(o.status).toBe('ok')
    if (o.status === 'ok') expect(Number.isFinite(o.result.requiredQuotation)).toBe(true)
  })
  it('does not produce results from incomplete input', () => {
    expect(evaluatePricing(EMPTY_FORM('x')).status).toBe('incomplete')
    expect(evaluatePricing(form({ desiredMarginPct: '' })).status).toBe('incomplete')
    expect(evaluatePricing(form({ roles: [{ id: 'r1', name: '', hours: '', hourlyCost: '' }] })).status).toBe('incomplete')
  })
  it('flags a role that has hours but no cost, and the reverse', () => {
    expect(evaluatePricing(form({ roles: [{ id: 'r1', name: 'Dev', hours: '10', hourlyCost: '' }] })).status).toBe('invalid')
    expect(evaluatePricing(form({ roles: [{ id: 'r1', name: 'Dev', hours: '', hourlyCost: '500' }] })).status).toBe('invalid')
  })
  it('allows a costs-only project', () => {
    expect(evaluatePricing(form({ roles: [{ id: 'r1', name: '', hours: '', hourlyCost: '' }], vendorCosts: '50000' })).status).toBe('ok')
  })
  it('handles the bundled example without errors', () => {
    const o = evaluatePricing(EXAMPLE_FORM)
    expect(o.status).toBe('ok')
    if (o.status === 'ok') {
      expect(o.result.totalCost).toBeCloseTo(347600, 6)
      expect(o.result.requiredQuotation).toBeCloseTo(347600 / 0.75, 6)
    }
  })
  it('never yields NaN or Infinity across a grid of awkward values', () => {
    const vals = ['', '0', '0.0001', '1', '999999999999', '1000000000000']
    for (const h of vals) for (const c of vals) for (const m of ['0', '50', '99.99']) {
      const o = evaluatePricing(form({ roles: [{ id: 'r1', name: 'x', hours: h, hourlyCost: c }], desiredMarginPct: m, vendorCosts: h }))
      if (o.status === 'ok') for (const v of Object.values(o.result)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true)
    }
  })
})

describe('scenarios', () => {
  const inputs = base({ vendorCosts: 20000, contingencyPct: 10, proposedQuotation: 150000 })
  const baseResult = calculatePricing(inputs)
  it('does not modify the entered inputs', () => {
    const snapshot = JSON.stringify(inputs)
    applyScenario(inputs, baseResult, { ...NO_SCENARIO, hoursIncreasePct: 20, vendorIncreasePct: 20, clientDiscountPct: 10 })
    expect(JSON.stringify(inputs)).toBe(snapshot)
  })
  it('an empty scenario reproduces the base case', () => {
    const { inputs: i } = applyScenario(inputs, baseResult, NO_SCENARIO)
    const r = calculatePricing(i)
    expect(r.totalCost).toBeCloseTo(baseResult.totalCost, 9)
    expect(r.profit).toBeCloseTo(baseResult.profit, 9)
    expect(isScenarioActive(NO_SCENARIO)).toBe(false)
  })
  it('more hours raise cost and cut profit; the price stays put', () => {
    const { inputs: i } = applyScenario(inputs, baseResult, { ...NO_SCENARIO, hoursIncreasePct: 20 })
    const r = calculatePricing(i)
    expect(r.labourCost).toBeCloseTo(96000, 6)
    expect(r.totalCost).toBeCloseTo((96000 + 20000) * 1.1, 6)
    expect(r.quotation).toBe(150000)
    expect(r.profit).toBeLessThan(baseResult.profit)
  })
  it('extra revision hours are costed at the blended hourly cost', () => {
    const { inputs: i } = applyScenario(inputs, baseResult, { ...NO_SCENARIO, extraHours: 10 })
    expect(calculatePricing(i).labourCost).toBeCloseTo(80000 + 10 * 800, 6)
  })
  it('extra hours are ignored when there is no labour rate to cost them at', () => {
    const noLabour = base({ roles: [], vendorCosts: 50000, proposedQuotation: 80000 })
    const br = calculatePricing(noLabour)
    const { inputs: i } = applyScenario(noLabour, br, { ...NO_SCENARIO, extraHours: 10 })
    expect(calculatePricing(i).labourCost).toBe(0)
  })
  it('vendor increases touch only vendor costs', () => {
    const { inputs: i } = applyScenario(inputs, baseResult, { ...NO_SCENARIO, vendorIncreasePct: 20 })
    expect(i.vendorCosts).toBe(24000)
    expect(i.softwareCosts).toBe(inputs.softwareCosts)
  })
  it('a client discount lowers the price used, even when no quotation was entered', () => {
    const noQuote = base({ proposedQuotation: null })
    const br = calculatePricing(noQuote)
    const { quotation } = applyScenario(noQuote, br, { ...NO_SCENARIO, clientDiscountPct: 10 })
    expect(quotation).toBeCloseTo(br.requiredQuotation * 0.9, 9)
  })
  it('per-role hours replace entered hours for that role only', () => {
    const two = base({ roles: [{ id: 'a', name: 'A', hours: 10, hourlyCost: 100 }, { id: 'b', name: 'B', hours: 10, hourlyCost: 100 }] })
    const { inputs: i } = applyScenario(two, calculatePricing(two), { ...NO_SCENARIO, roleHours: { b: 30 } })
    expect(i.roles.map((r) => r.hours)).toEqual([10, 30])
  })
  it('a 100% discount gives a loss equal to cost, margin unavailable', () => {
    const { inputs: i } = applyScenario(inputs, baseResult, { ...NO_SCENARIO, clientDiscountPct: 100 })
    expect(calculatePricing({ ...i, proposedQuotation: 0 }).marginPct).toBeNull()
  })
})

describe('insights', () => {
  const run = (over: Partial<PricingInputs>) => { const i = base(over); return pricingInsights(i, calculatePricing(i), 'INR') }
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id)
  it('warns when the quotation is below cost', () => {
    expect(ids(run({ proposedQuotation: 70000 }))).toContain('below-cost')
  })
  it('flags a quotation below the target margin but above cost', () => {
    expect(ids(run({ proposedQuotation: 90000 }))).toContain('below-target')
  })
  it('says the target is met when it is', () => {
    expect(ids(run({ proposedQuotation: 120000 }))).toContain('meets-target')
  })
  it('explains the basis when no quotation was entered', () => {
    expect(ids(run({ proposedQuotation: null }))).toContain('basis')
  })
  it('flags missing contingency and missing overheads', () => {
    const got = ids(run({}))
    expect(got).toContain('no-contingency')
    expect(got).toContain('no-overheads')
  })
  it('does not ask for overheads when hourly costs include them', () => {
    expect(ids(run({ overheadsInHourlyCost: true }))).not.toContain('no-overheads')
    expect(ids(run({ overheadsInHourlyCost: true, allocatedOverheads: 5 }))).toContain('overheads-ignored')
  })
  it('always includes the limitations note and never uses benchmark language', () => {
    const all = run({})
    expect(ids(all)).toContain('meaning')
    expect(JSON.stringify(all)).not.toMatch(/industry average|benchmark|typical agency/i)
  })
  it('computes break-even discount and extra-hours sensitivity from the inputs', () => {
    const all = run({ proposedQuotation: 100000 })
    expect(all.find((x) => x.id === 'negotiation')?.body).toContain('20.0%')
    expect(all.find((x) => x.id === 'scope')?.body).toContain('25.0%') // 20,000 profit / 80,000 labour
  })
  it('warns when revenue per hour is below average labour cost', () => {
    expect(ids(run({ proposedQuotation: 60000 }))).toContain('rate-below-labour')
  })
})

describe('exports', () => {
  const inputs = base({ roles: [{ id: 'a', name: '=HYPERLINK("x")', hours: 10, hourlyCost: 100 }] })
  const result = calculatePricing(inputs)
  it('guards role names and project names in CSV', () => {
    const csv = pricingCsv({ projectName: '@evil', currency: 'INR', inputs, result })
    expect(csv).toContain("'=HYPERLINK")
    expect(csv).toContain("'@evil")
    expect(csv).not.toMatch(/(^|\r\n|,)=HYPERLINK/)
  })
  it('labels the currency as formatting only and keeps numbers numeric', () => {
    const csv = pricingCsv({ projectName: '', currency: 'USD', inputs, result })
    expect(csv).toContain('formatting label only')
    expect(csv).toMatch(/Total estimated cost,\d/)
  })
  it('text summary carries the limitations and the scenario label', () => {
    const t = pricingSummaryText({ projectName: 'P', currency: 'INR', inputs, result, scenario: { result, summary: ['Hours +20%'] } })
    expect(t).toContain('Excludes GST')
    expect(t).toContain('hypothetical')
  })
})

import { describeScenario, parseScenarioForm, EMPTY_SCENARIO_FORM, SCENARIO_PRESETS } from './scenario'

describe('scenario form parsing', () => {
  it('treats blank as no change', () => {
    const { scenario, errors } = parseScenarioForm(EMPTY_SCENARIO_FORM)
    expect(scenario).toEqual(NO_SCENARIO)
    expect(errors).toEqual({})
  })
  it('rejects negative, non-numeric and out-of-range values', () => {
    expect(parseScenarioForm({ ...EMPTY_SCENARIO_FORM, clientDiscountPct: '-5' }).errors.clientDiscountPct).toBeTruthy()
    expect(parseScenarioForm({ ...EMPTY_SCENARIO_FORM, clientDiscountPct: '101' }).errors.clientDiscountPct).toBeTruthy()
    expect(parseScenarioForm({ ...EMPTY_SCENARIO_FORM, vendorIncreasePct: 'lots' }).errors.vendorIncreasePct).toBeTruthy()
    expect(parseScenarioForm({ ...EMPTY_SCENARIO_FORM, roleHours: { a: '-1' } }).errors['role.a']).toBeTruthy()
  })
  it('accepts a 100% discount (a free project) and describes the scenario', () => {
    const { scenario, errors } = parseScenarioForm({ ...EMPTY_SCENARIO_FORM, clientDiscountPct: '100', hoursIncreasePct: '20' })
    expect(errors).toEqual({})
    expect(describeScenario(scenario)).toEqual(['Hours on every role +20%', 'Client discount 100% off the price'])
  })
  it('every preset moves cost or price in a realistic direction and stays in range', () => {
    for (const p of SCENARIO_PRESETS) {
      const { errors, scenario } = parseScenarioForm({ ...EMPTY_SCENARIO_FORM, ...p.apply })
      expect(errors).toEqual({})
      expect(scenario.hoursIncreasePct).toBeGreaterThanOrEqual(0)
      expect(scenario.clientDiscountPct).toBeLessThan(100)
    }
  })
})
