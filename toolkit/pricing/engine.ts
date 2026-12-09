import { isNum, pctToDecimal, safeDiv } from '../shared/math'
import type { PricingInputs, PricingResult, PricingScenario } from './types'

/**
 * Deterministic pricing model. Pure function: same inputs, same outputs.
 * Money is never rounded here; rounding happens only when values are displayed.
 * GST and other pass-through taxes are not modelled.
 */
export function calculatePricing(inputs: PricingInputs): PricingResult {
  const totalHours = inputs.roles.reduce((s, r) => s + r.hours, 0)
  const labourCost = inputs.roles.reduce((s, r) => s + r.hours * r.hourlyCost, 0)
  const externalCosts = inputs.vendorCosts + inputs.softwareCosts + inputs.productionCosts + inputs.otherDirectCosts
  const directCost = labourCost + externalCosts
  // If hourly costs already include overheads, adding them again would double-count.
  const overheads = inputs.overheadsInHourlyCost ? 0 : inputs.allocatedOverheads
  const baseCost = directCost + overheads
  const contingency = baseCost * pctToDecimal(inputs.contingencyPct)
  const totalCost = baseCost + contingency

  const margin = pctToDecimal(inputs.desiredMarginPct)
  const requiredQuotation = totalCost / (1 - margin) // margin is validated to be below 100%
  const usingProposed = inputs.proposedQuotation !== null
  const quotation = usingProposed ? (inputs.proposedQuotation as number) : requiredQuotation

  const profit = quotation - totalCost
  const marginPct = safeDiv(profit, quotation)
  const markupPct = safeDiv(profit, totalCost)
  const effectiveRate = safeDiv(quotation, totalHours)

  return {
    totalHours,
    labourCost,
    externalCosts,
    directCost,
    overheads,
    baseCost,
    contingency,
    totalCost,
    requiredQuotation,
    quotation,
    quotationBasis: usingProposed ? 'proposed' : 'required',
    profit,
    marginPct: marginPct === null ? null : marginPct * 100,
    markupPct: markupPct === null ? null : markupPct * 100,
    effectiveRate,
    costPerHour: safeDiv(totalCost, totalHours),
    blendedHourlyCost: safeDiv(labourCost, totalHours),
    requiredRate: safeDiv(requiredQuotation, totalHours),
  }
}

/**
 * Applies a what-if scenario to the entered inputs and returns NEW inputs.
 * The entered inputs are never modified. The client discount lowers the price
 * that was being used in the base case; it does not re-run the required quotation.
 */
export function applyScenario(base: PricingInputs, baseResult: PricingResult, s: PricingScenario): { inputs: PricingInputs; quotation: number } {
  const hoursFactor = 1 + pctToDecimal(s.hoursIncreasePct)
  const roles = base.roles.map((r) => {
    const override = s.roleHours[r.id]
    const hours = (isNum(override) ? override : r.hours) * hoursFactor
    return { ...r, hours }
  })
  const blended = baseResult.blendedHourlyCost ?? 0
  if (s.extraHours > 0 && blended > 0) {
    roles.push({ id: 'extra-revisions', name: 'Extra revision hours', hours: s.extraHours, hourlyCost: blended })
  }
  const vendorFactor = 1 + pctToDecimal(s.vendorIncreasePct)
  const quotation = baseResult.quotation * (1 - pctToDecimal(s.clientDiscountPct))
  return {
    inputs: { ...base, roles, vendorCosts: base.vendorCosts * vendorFactor, proposedQuotation: quotation },
    quotation,
  }
}

export const isScenarioActive = (s: PricingScenario) =>
  s.hoursIncreasePct !== 0 || s.extraHours !== 0 || s.vendorIncreasePct !== 0 || s.clientDiscountPct !== 0 || Object.keys(s.roleHours).length > 0
