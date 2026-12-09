import { describe, expect, it } from 'vitest'
import { EMPTY_DISCOUNT, EXAMPLE_DISCOUNT, calculateDiscount, discountCsv, discountInsights, discountSummaryText, evaluateDiscount, sensitivityRows, type DiscountForm } from './engine'

const ok = (f: DiscountForm) => { const o = evaluateDiscount(f); if (o.status !== 'ok') throw new Error(`not ok: ${o.status}`); return o }

describe('Discount & Profit Simulator: specification case', () => {
  const r = ok(EXAMPLE_DISCOUNT).result
  it('matches the verification case', () => {
    expect(r.originalContributionPerUnit).toBe(400)
    expect(r.discountedPrice).toBe(900)
    expect(r.newContributionPerUnit).toBe(300)
    expect(r.originalTotalContribution).toBe(40000)
    expect(r.requiredVolume).toBe(134)
    expect(r.additionalVolume).toBe(34)
    expect(r.increasePct).toBe(34)
    expect(r.zeroContributionDiscountPct).toBe(40)
    expect(r.recoverability).toBe('yes')
  })
})

describe('required volume', () => {
  it('adds promotional costs to what must be recovered', () => {
    // (40,000 + 3,000) / 300 = 143.33 -> 144
    const r = ok({ ...EXAMPLE_DISCOUNT, promoCosts: '3000' }).result
    expect(r.requiredVolume).toBe(144)
    expect(r.additionalVolume).toBe(44)
  })
  it('does not round an exact answer up because of floating-point noise', () => {
    // price 100, cost 0, 43% discount -> unit contribution 57, original 100 -> 100/57*... use a case that divides exactly
    const r = ok({ price: '100', variableCost: '0', volume: '57', discountPct: '43', promoCosts: '' }).result
    expect(r.requiredVolume).toBe(100)
  })
  it('needs no extra volume for a zero discount and no promotion', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, discountPct: '0' }).result
    expect(r.requiredVolume).toBe(100)
    expect(r.additionalVolume).toBe(0)
    expect(r.increasePct).toBe(0)
  })
  it('works with a fractional volume', () => {
    expect(ok({ ...EXAMPLE_DISCOUNT, volume: '12.5' }).result.requiredVolume).toBe(17)
  })
  it('handles a zero variable cost', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, variableCost: '0' }).result
    expect(r.originalContributionPerUnit).toBe(1000)
    expect(r.zeroContributionDiscountPct).toBe(100)
    expect(r.requiredVolume).toBe(112) // 100000 / 900 = 111.1 -> 112
  })
})

describe('cases where more volume cannot help', () => {
  it('discount equal to the zero-contribution threshold', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, discountPct: '40' }).result
    expect(r.newContributionPerUnit).toBeCloseTo(0, 9)
    expect(r.recoverability).toBe('no-new-contribution')
    expect(r.requiredVolume).toBeNull()
    expect(r.additionalVolume).toBeNull()
  })
  it('discount beyond the threshold', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, discountPct: '55' }).result
    expect(r.newContributionPerUnit).toBeLessThan(0)
    expect(r.recoverability).toBe('no-new-contribution')
    expect(r.requiredVolume).toBeNull()
  })
  it('100% discount', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, discountPct: '100' }).result
    expect(r.discountedPrice).toBe(0)
    expect(r.recoverability).toBe('no-new-contribution')
  })
  it('zero original contribution is handled separately', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, variableCost: '1000' }).result
    expect(r.recoverability).toBe('no-original-contribution')
    expect(r.zeroContributionDiscountPct).toBeNull()
    expect(r.requiredVolume).toBeNull()
  })
  it('negative original contribution is handled separately', () => {
    const r = ok({ ...EXAMPLE_DISCOUNT, variableCost: '1200' }).result
    expect(r.originalContributionPerUnit).toBe(-200)
    expect(r.recoverability).toBe('no-original-contribution')
    expect(r.requiredVolume).toBeNull()
  })
})

describe('validation', () => {
  it('is incomplete when empty and lists what is missing', () => {
    const o = evaluateDiscount(EMPTY_DISCOUNT)
    expect(o.status).toBe('incomplete')
    if (o.status === 'incomplete') expect(o.errors.map((e) => e.field)).toEqual(['price', 'variableCost', 'volume', 'discountPct'])
  })
  it.each([['price', '0'], ['price', '-1'], ['variableCost', '-1'], ['volume', '0'], ['volume', '-4'], ['discountPct', '-1'], ['discountPct', '101'], ['promoCosts', '-1'], ['price', 'abc']])('rejects %s = %s', (field, value) => {
    const o = evaluateDiscount({ ...EXAMPLE_DISCOUNT, [field]: value })
    expect(o.status).toBe('invalid')
  })
  it('never returns a result from invalid input', () => {
    const o = evaluateDiscount({ ...EXAMPLE_DISCOUNT, discountPct: '150' })
    expect('result' in o).toBe(false)
  })
})

describe('sensitivity', () => {
  const { inputs, result } = ok(EXAMPLE_DISCOUNT)
  const rows = sensitivityRows(inputs, result)
  it('includes the entered discount and is sorted', () => {
    expect(rows.some((x) => x.current && x.discountPct === 10)).toBe(true)
    const d = rows.map((x) => x.discountPct)
    expect([...d].sort((a, b) => a - b)).toEqual(d)
  })
  it('requires more volume as the discount grows, until it is impossible', () => {
    const possible = rows.filter((x) => x.requiredVolume !== null)
    for (let k = 1; k < possible.length; k++) expect(possible[k].requiredVolume!).toBeGreaterThanOrEqual(possible[k - 1].requiredVolume!)
    expect(rows.find((x) => x.discountPct === 40)!.requiredVolume).toBeNull()
  })
  it('stops after the zero-contribution threshold', () => {
    expect(Math.max(...rows.map((x) => x.discountPct))).toBe(40)
  })
  it('shows contribution at current volume falling', () => {
    expect(rows[0].totalAtCurrentVolume).toBeLessThan(result.originalTotalContribution)
  })
})

describe('insights and export', () => {
  const o = ok(EXAMPLE_DISCOUNT)
  it('states the required increase and the limits of the model', () => {
    const ins = discountInsights(o.inputs, o.result, 'INR')
    expect(ins[0].title).toContain('34%')
    expect(ins.some((x) => x.id === 'demand')).toBe(true)
    expect(ins.some((x) => /not net profit/i.test(x.title))).toBe(true)
  })
  it('explains the no-recovery case', () => {
    const z = ok({ ...EXAMPLE_DISCOUNT, discountPct: '50' })
    const ins = discountInsights(z.inputs, z.result, 'INR')
    expect(ins[0].id).toBe('no-recovery')
    expect(ins[0].tone).toBe('warning')
  })
  it('summary and CSV carry the figures', () => {
    expect(discountSummaryText(o.inputs, o.result, 'INR')).toContain('Required sales volume: 134 units')
    const csv = discountCsv(o.inputs, o.result, 'INR', sensitivityRows(o.inputs, o.result))
    expect(csv).toContain('Required sales volume,134')
    expect(csv).toContain('Discount sensitivity')
  })
  it('zero-discount calculation has no NaN', () => {
    const r = calculateDiscount({ price: 10, variableCost: 4, volume: 3, discountPct: 0, promoCosts: 0 })
    expect(Object.values(r).every((v) => v === null || typeof v === 'string' || Number.isFinite(v as number))).toBe(true)
  })
})
