import { formatMoney, formatPercent, type CurrencyCode } from '../shared/format'
import { safeDiv } from '../shared/math'
import type { Insight, PricingInputs, PricingResult } from './types'

/**
 * Rule-based observations. Every sentence is derived from the numbers entered.
 * There are no industry averages or benchmarks here.
 */
export function pricingInsights(inputs: PricingInputs, r: PricingResult, currency: CurrencyCode): Insight[] {
  const out: Insight[] = []
  const money = (v: number) => formatMoney(v, currency)
  const quoteWord = r.quotationBasis === 'proposed' ? 'proposed quotation' : 'required quotation'

  if (r.quotationBasis === 'required') {
    out.push({ id: 'basis', tone: 'note', title: 'Profit figures use the required quotation', body: `You have not entered a proposed quotation, so profit, margin and markup show what you would earn if you quoted ${money(r.requiredQuotation)}. Enter your own quotation to test a different price.` })
  } else if (r.quotation < r.totalCost) {
    out.push({ id: 'below-cost', tone: 'warning', title: 'The proposed quotation is below estimated cost', body: `At ${money(r.quotation)} the project is estimated to lose ${money(-r.profit)} before any scope change. To cover cost you would need at least ${money(r.totalCost)}; to reach your desired margin, ${money(r.requiredQuotation)}.` })
  } else if (r.quotation < r.requiredQuotation - 0.005) {
    out.push({ id: 'below-target', tone: 'check', title: 'The proposed quotation is below the price for your desired margin', body: `Your quotation is ${money(r.requiredQuotation - r.quotation)} short of ${money(r.requiredQuotation)}. The estimated margin is ${formatPercent(r.marginPct)} against the ${formatPercent(inputs.desiredMarginPct)} you want.` })
  } else {
    out.push({ id: 'meets-target', tone: 'note', title: 'The quotation meets your desired margin on these estimates', body: `The estimated margin is ${formatPercent(r.marginPct)} against the ${formatPercent(inputs.desiredMarginPct)} you want. This depends entirely on the hours and costs entered being accurate.` })
  }

  if (r.profit > 0 && r.quotation > 0) {
    const maxDiscount = (r.profit / r.quotation) * 100
    out.push({ id: 'negotiation', tone: 'note', title: 'How much room there is to negotiate', body: `A client discount of ${formatPercent(maxDiscount)} would remove all estimated profit (${money(r.profit)}). Any discount also lowers the margin on everything you still deliver.` })
    if (r.labourCost > 0) {
      const extraPct = (r.profit / (r.labourCost * (1 + inputs.contingencyPct / 100))) * 100
      out.push({ id: 'scope', tone: 'check', title: 'Sensitivity to extra hours', body: `At this price, about ${formatPercent(extraPct)} more hours across every role would use up the estimated profit, because extra hours add cost but not revenue unless you can bill for them.` })
    }
  }

  const labourShare = safeDiv(r.labourCost, r.totalCost)
  if (labourShare !== null && labourShare >= 0.7) {
    out.push({ id: 'labour-heavy', tone: 'note', title: 'Labour drives most of the cost', body: `Labour is ${formatPercent(labourShare * 100, 0)} of the estimated cost, so the hour estimates matter more than anything else here. Re-check them first.` })
  }
  const externalShare = safeDiv(r.externalCosts, r.totalCost)
  if (externalShare !== null && externalShare >= 0.4) {
    out.push({ id: 'external-heavy', tone: 'note', title: 'External costs are a large share', body: `Vendor, software, production and other direct costs are ${formatPercent(externalShare * 100, 0)} of the estimate. Vendor quotes that rise after you commit to a price come straight out of profit.` })
  }

  if (inputs.contingencyPct === 0) {
    out.push({ id: 'no-contingency', tone: 'check', title: 'No contingency entered', body: 'With no contingency, any overrun reduces profit directly. Projects often change; whether and how much to allow is your judgement.' })
  }
  if (!inputs.overheadsInHourlyCost && inputs.allocatedOverheads === 0) {
    out.push({ id: 'no-overheads', tone: 'check', title: 'No overheads are included', body: 'If your internal hourly costs do not already include rent, tools and admin, profit here is overstated. Either enter an allocated amount or tick the box that says your hourly costs already include overheads.' })
  }
  if (inputs.overheadsInHourlyCost && inputs.allocatedOverheads > 0) {
    out.push({ id: 'overheads-ignored', tone: 'note', title: 'Allocated overheads are being ignored', body: 'You said hourly costs already include overheads, so the allocated overhead amount you entered is not added. This prevents counting the same cost twice.' })
  }

  if (r.effectiveRate !== null && r.blendedHourlyCost !== null && r.effectiveRate < r.blendedHourlyCost) {
    out.push({ id: 'rate-below-labour', tone: 'warning', title: 'Revenue per hour is below your average labour cost per hour', body: `The ${quoteWord} works out to ${money(r.effectiveRate)} per hour, against an average internal cost of ${money(r.blendedHourlyCost)} per labour hour.` })
  }

  const zeroHours = inputs.roles.filter((x) => x.hours === 0).map((x) => x.name)
  if (zeroHours.length) out.push({ id: 'zero-hours', tone: 'check', title: 'Some roles have zero hours', body: `${zeroHours.join(', ')} ${zeroHours.length > 1 ? 'have' : 'has'} an hourly cost but no hours, so no cost is counted for ${zeroHours.length > 1 ? 'them' : 'it'}.` })

  out.push({ id: 'meaning', tone: 'note', title: 'What these numbers are', body: 'This is an estimate of project profit from the costs you entered. It is not company-wide net profit, it excludes GST and other pass-through taxes, and it is not a guarantee of actual project cost. Margin is profit as a share of the price; markup is profit as a share of cost.' })
  return out
}
