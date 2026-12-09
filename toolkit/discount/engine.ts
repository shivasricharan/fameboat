import { ceilSafe, pctToDecimal, safeDiv } from '../shared/math'
import { Reader, type FieldError, type Insight, type Outcome } from '../shared/inputs'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '../shared/format'
import { toCsv, type Cell } from '../shared/csv'

export const DISCOUNT_TOOL_ID = 'discount-profit-simulator'
export const DISCOUNT_TOOL_VERSION = '1.0.0'

export interface DiscountForm { price: string; variableCost: string; volume: string; discountPct: string; promoCosts: string }
export interface DiscountInputs { price: number; variableCost: number; volume: number; discountPct: number; promoCosts: number }

/**
 * recoverable:
 *  - 'yes'              original contribution is positive and so is the new one: a required volume exists.
 *  - 'no-new-contribution'  the discount leaves zero or negative contribution per unit: no volume recovers it.
 *  - 'no-original-contribution'  there was no positive contribution to protect to begin with.
 */
export type Recoverability = 'yes' | 'no-new-contribution' | 'no-original-contribution'

export interface DiscountResult {
  originalContributionPerUnit: number
  discountedPrice: number
  newContributionPerUnit: number
  originalTotalContribution: number
  /** Contribution at today's volume after the discount and promotional costs. */
  newTotalAtCurrentVolume: number
  requiredVolume: number | null
  additionalVolume: number | null
  increasePct: number | null
  /** Discount at which contribution per unit reaches zero. null when original contribution is not positive. */
  zeroContributionDiscountPct: number | null
  recoverability: Recoverability
}

export const EMPTY_DISCOUNT: DiscountForm = { price: '', variableCost: '', volume: '', discountPct: '', promoCosts: '' }
export const EXAMPLE_DISCOUNT: DiscountForm = { price: '1000', variableCost: '600', volume: '100', discountPct: '10', promoCosts: '' }

export function calculateDiscount(i: DiscountInputs): DiscountResult {
  const originalContributionPerUnit = i.price - i.variableCost
  const discountedPrice = i.price * (1 - pctToDecimal(i.discountPct))
  const newContributionPerUnit = discountedPrice - i.variableCost
  const originalTotalContribution = originalContributionPerUnit * i.volume
  const newTotalAtCurrentVolume = newContributionPerUnit * i.volume - i.promoCosts
  const zero = originalContributionPerUnit > 0 ? (originalContributionPerUnit / i.price) * 100 : null

  let recoverability: Recoverability = 'yes'
  if (originalContributionPerUnit <= 0) recoverability = 'no-original-contribution'
  else if (newContributionPerUnit <= 0) recoverability = 'no-new-contribution'

  let requiredVolume: number | null = null
  let additionalVolume: number | null = null
  let increasePct: number | null = null
  if (recoverability === 'yes') {
    requiredVolume = ceilSafe((originalTotalContribution + i.promoCosts) / newContributionPerUnit)
    additionalVolume = requiredVolume - i.volume
    increasePct = safeDiv(additionalVolume, i.volume) === null ? null : (additionalVolume / i.volume) * 100
  }
  return { originalContributionPerUnit, discountedPrice, newContributionPerUnit, originalTotalContribution, newTotalAtCurrentVolume, requiredVolume, additionalVolume, increasePct, zeroContributionDiscountPct: zero, recoverability }
}

export function evaluateDiscount(f: DiscountForm): Outcome<DiscountInputs, DiscountResult> {
  const r = new Reader()
  const price = r.num(f.price, 'price', { label: 'Selling price', min: 0, above: true })
  const vc = r.num(f.variableCost, 'variableCost', { label: 'Variable cost per unit', min: 0 })
  const vol = r.num(f.volume, 'volume', { label: 'Current sales volume', min: 0, above: true })
  const disc = r.num(f.discountPct, 'discountPct', { label: 'Proposed discount', min: 0, max: 100 })
  const promo = r.num(f.promoCosts, 'promoCosts', { label: 'Promotional costs', min: 0 })
  if (r.errors.length) return { status: 'invalid', errors: r.errors }
  const missing: FieldError[] = []
  if (price === null) missing.push({ field: 'price', message: 'Enter the selling price per unit.' })
  if (vc === null) missing.push({ field: 'variableCost', message: 'Enter the variable cost per unit. Enter 0 if there is none.' })
  if (vol === null) missing.push({ field: 'volume', message: 'Enter your current sales volume.' })
  if (disc === null) missing.push({ field: 'discountPct', message: 'Enter the discount you are considering.' })
  if (missing.length) return { status: 'incomplete', errors: missing, reason: `Still needed: ${missing.map((m) => m.message.replace(/^Enter (the |your )?/, '').replace(/\.$/, '').replace(/ Enter 0.*$/, '')).join(', ')}.` }
  const inputs: DiscountInputs = { price: price as number, variableCost: vc as number, volume: vol as number, discountPct: disc as number, promoCosts: promo ?? 0 }
  return { status: 'ok', inputs, result: calculateDiscount(inputs), errors: [] }
}

// ---- Sensitivity -----------------------------------------------------------------------------------------

export interface SensitivityRow { discountPct: number; newContributionPerUnit: number; requiredVolume: number | null; increasePct: number | null; totalAtCurrentVolume: number; current: boolean }

/** Discount levels to show. Always includes the one entered; stops before the zero-contribution threshold. */
export function sensitivityRows(i: DiscountInputs, r: DiscountResult): SensitivityRow[] {
  const steps = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70]
  const levels = new Set<number>(steps)
  levels.add(Number(i.discountPct.toFixed(4)))
  const rows: SensitivityRow[] = []
  for (const d of [...levels].sort((a, b) => a - b)) {
    if (d <= 0) continue
    const x = calculateDiscount({ ...i, discountPct: d })
    const current = d === Number(i.discountPct.toFixed(4))
    // Keep levels up to the first that wipes out contribution, so the cliff is visible, but not beyond it.
    rows.push({ discountPct: d, newContributionPerUnit: x.newContributionPerUnit, requiredVolume: x.requiredVolume, increasePct: x.increasePct, totalAtCurrentVolume: x.newTotalAtCurrentVolume, current })
    if (r.recoverability !== 'no-original-contribution' && x.recoverability === 'no-new-contribution' && d >= (r.zeroContributionDiscountPct ?? 100)) break
  }
  return rows
}

// ---- Insights --------------------------------------------------------------------------------------------

export function discountInsights(i: DiscountInputs, r: DiscountResult, currency: CurrencyCode): Insight[] {
  const m = (v: number | null) => formatMoney(v, currency)
  const out: Insight[] = []

  if (r.recoverability === 'no-original-contribution') {
    out.push({ id: 'no-contribution', tone: 'warning', title: 'There is no positive contribution to protect',
      body: `At ${m(i.price)} each with a variable cost of ${m(i.variableCost)}, every unit already earns ${m(r.originalContributionPerUnit)}. A discount makes that worse, and selling more units cannot fix it. Check the price and the variable cost before planning a promotion.` })
  } else if (r.recoverability === 'no-new-contribution') {
    out.push({ id: 'no-recovery', tone: 'warning', title: 'No sales volume recovers this discount',
      body: `After a ${formatPercent(i.discountPct)} discount each unit earns ${m(r.newContributionPerUnit)}, which is zero or negative. Selling more units at that price cannot bring back the ${m(r.originalTotalContribution)} you earn today. Discounts of ${formatPercent(r.zeroContributionDiscountPct)} or more leave nothing per unit.` })
  } else {
    out.push({ id: 'required', tone: r.increasePct !== null && r.increasePct >= 100 ? 'warning' : 'note', title: `You must sell ${formatPercent(r.increasePct, 0)} more to stand still`,
      body: `Each unit now earns ${m(r.newContributionPerUnit)} instead of ${m(r.originalContributionPerUnit)}, so you need ${formatNumber(r.requiredVolume)} units instead of ${formatNumber(i.volume)} just to earn the same contribution. A discount can lift sales and still lower contribution if the lift falls short of that figure.` })
    if (r.zeroContributionDiscountPct !== null) {
      out.push({ id: 'threshold', tone: 'note', title: `Contribution per unit reaches zero at a ${formatPercent(r.zeroContributionDiscountPct)} discount`,
        body: 'Beyond that discount every sale loses money before any other cost. The required volume rises sharply as you approach it, which is why a small extra discount near the limit can need a very large sales increase.' })
    }
  }
  if (i.promoCosts > 0 && r.recoverability === 'yes') {
    out.push({ id: 'promo', tone: 'note', title: 'Promotional costs are added to what must be recovered',
      body: `The ${m(i.promoCosts)} promotion cost has to be earned back as well, which is included in the required volume. At today's volume the discounted contribution after promotion costs would be ${m(r.newTotalAtCurrentVolume)} against ${m(r.originalTotalContribution)} now.` })
  }
  out.push({ id: 'contribution-meaning', tone: 'check', title: 'Contribution is not net profit',
    body: 'Contribution is price minus variable cost. Rent, salaries and other fixed costs still come out of it. Variable cost here is assumed to stay the same per unit at higher volume. Check that supply, delivery and support costs really scale that way.' })
  out.push({ id: 'demand', tone: 'note', title: 'This does not predict demand',
    body: 'The simulator tells you what sales you would need. It cannot tell you whether a discount will bring them. Past promotions, your customers and your competitors are better guides to that.' })
  return out
}

// ---- Export ----------------------------------------------------------------------------------------------

export function discountSummaryText(i: DiscountInputs, r: DiscountResult, currency: CurrencyCode): string {
  const m = (v: number | null) => formatMoney(v, currency)
  const lines = [
    'Discount & Profit Simulator',
    'Contribution is price minus variable cost. It is not net profit. Demand is not predicted.',
    '',
    `Selling price: ${m(i.price)}`, `Variable cost per unit: ${m(i.variableCost)}`, `Current sales volume: ${formatNumber(i.volume, currency, 2)} units`,
    `Proposed discount: ${formatPercent(i.discountPct)}`, `Promotional costs: ${m(i.promoCosts)}`, '',
    `Original contribution per unit: ${m(r.originalContributionPerUnit)}`, `Discounted selling price: ${m(r.discountedPrice)}`, `New contribution per unit: ${m(r.newContributionPerUnit)}`,
    `Original total contribution: ${m(r.originalTotalContribution)}`,
  ]
  if (r.recoverability === 'yes') {
    lines.push(`Required sales volume: ${formatNumber(r.requiredVolume)} units`, `Additional sales volume: ${formatNumber(r.additionalVolume)} units`, `Required sales increase: ${formatPercent(r.increasePct)}`)
  } else {
    lines.push(r.recoverability === 'no-new-contribution' ? 'Required sales volume: not possible, because the discounted unit contribution is zero or negative' : 'Required sales volume: not applicable, because the original unit contribution is zero or negative')
  }
  lines.push(`Zero-contribution discount: ${r.zeroContributionDiscountPct === null ? 'Not applicable' : formatPercent(r.zeroContributionDiscountPct)}`)
  return lines.join('\n')
}

export function discountCsv(i: DiscountInputs, r: DiscountResult, currency: CurrencyCode, rows: SensitivityRow[]): string {
  const out: Cell[][] = [
    ['Discount & Profit Simulator'], [`Currency: ${currency} (formatting only, no conversion)`], [],
    ['Input', 'Value'], ['Selling price', i.price], ['Variable cost per unit', i.variableCost], ['Current sales volume', i.volume], ['Discount %', i.discountPct], ['Promotional costs', i.promoCosts], [],
    ['Result', 'Value'], ['Original contribution per unit', r.originalContributionPerUnit], ['Discounted selling price', r.discountedPrice], ['New contribution per unit', r.newContributionPerUnit],
    ['Original total contribution', r.originalTotalContribution], ['Required sales volume', r.requiredVolume], ['Additional sales volume', r.additionalVolume], ['Required sales increase %', r.increasePct],
    ['Zero-contribution discount %', r.zeroContributionDiscountPct], ['Recoverable by selling more', r.recoverability === 'yes' ? 'yes' : 'no'], [],
    ['Discount sensitivity'], ['Discount %', 'New contribution per unit', 'Required volume', 'Required increase %', 'Contribution at current volume after promo costs'],
    ...rows.map((x): Cell[] => [x.discountPct, x.newContributionPerUnit, x.requiredVolume, x.increasePct, x.totalAtCurrentVolume]),
  ]
  return toCsv(out)
}
