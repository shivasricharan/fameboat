import { MAX_INPUT, isNum, parseNumber } from '../shared/math'
import { calculatePricing } from './engine'
import type { FieldError, PricingFormState, PricingInputs, PricingOutcome } from './types'

type Field = { key: string; label: string; raw: string }

/**
 * Turns what was typed into validated numbers, or explains what is wrong.
 * Never returns a result from incomplete or invalid input.
 */
export function evaluatePricing(form: PricingFormState): PricingOutcome {
  const errors: FieldError[] = []

  const num = (f: Field, opts: { max?: number; allowBlank?: boolean } = {}): number | null => {
    const n = parseNumber(f.raw)
    if (n === null) return null
    if (!isNum(n)) { errors.push({ field: f.key, message: `${f.label}: enter a number, for example 25000.` }); return null }
    if (n < 0) { errors.push({ field: f.key, message: `${f.label} cannot be negative.` }); return null }
    if (n > (opts.max ?? MAX_INPUT)) { errors.push({ field: f.key, message: `${f.label} is too large to calculate reliably.` }); return null }
    return n
  }

  const roles = form.roles.map((r) => {
    const label = r.name.trim() || 'Role'
    const hours = num({ key: `${r.id}.hours`, label: `${label} hours`, raw: r.hours })
    const hourlyCost = num({ key: `${r.id}.hourlyCost`, label: `${label} hourly cost`, raw: r.hourlyCost })
    return { id: r.id, name: r.name.trim().slice(0, 80), hours, hourlyCost, entered: r.hours.trim() !== '' || r.hourlyCost.trim() !== '' }
  })
  const used = roles.filter((r) => r.entered)
  for (const r of used) {
    if (r.hours !== null && r.hourlyCost === null) errors.push({ field: `${r.id}.hourlyCost`, message: `${r.name || 'A role'} has hours but no hourly cost.` })
    if (r.hourlyCost !== null && r.hours === null) errors.push({ field: `${r.id}.hours`, message: `${r.name || 'A role'} has an hourly cost but no hours.` })
  }

  const cost = (key: string, label: string, raw: string) => num({ key, label, raw }) ?? 0
  const vendorCosts = cost('vendorCosts', 'External vendor costs', form.vendorCosts)
  const softwareCosts = cost('softwareCosts', 'Software costs', form.softwareCosts)
  const productionCosts = cost('productionCosts', 'Production costs', form.productionCosts)
  const otherDirectCosts = cost('otherDirectCosts', 'Other direct costs', form.otherDirectCosts)
  const allocatedOverheads = cost('allocatedOverheads', 'Allocated overheads', form.allocatedOverheads)

  const contingencyPct = num({ key: 'contingencyPct', label: 'Contingency', raw: form.contingencyPct }, { max: 100 }) ?? 0
  const desired = num({ key: 'desiredMarginPct', label: 'Desired profit margin', raw: form.desiredMarginPct }, { max: 100 })
  if (desired !== null && desired >= 100) errors.push({ field: 'desiredMarginPct', message: 'Desired margin must be below 100%. A 100% margin cannot be reached with any price.' })
  const proposed = num({ key: 'proposedQuotation', label: 'Proposed quotation', raw: form.proposedQuotation })
  if (proposed !== null && proposed === 0) errors.push({ field: 'proposedQuotation', message: 'Proposed quotation must be above zero, or leave it blank.' })

  if (errors.length) return { status: 'invalid', errors }

  const validRoles = used
    .filter((r) => r.hours !== null && r.hourlyCost !== null)
    .map((r) => ({ id: r.id, name: r.name || 'Role', hours: r.hours as number, hourlyCost: r.hourlyCost as number }))
  const externalAndOverheads = vendorCosts + softwareCosts + productionCosts + otherDirectCosts + allocatedOverheads
  const labour = validRoles.reduce((s, r) => s + r.hours * r.hourlyCost, 0)

  const incomplete: FieldError[] = []
  if (desired === null) incomplete.push({ field: 'desiredMarginPct', message: 'Enter the profit margin you want.' })
  if (labour + externalAndOverheads <= 0) incomplete.push({ field: 'roles', message: 'Add at least one role with hours and an hourly cost, or enter a project cost.' })
  if (incomplete.length) {
    return { status: 'incomplete', errors: incomplete, reason: incomplete.map((e) => e.message).join(' ') }
  }

  const inputs: PricingInputs = {
    roles: validRoles,
    vendorCosts, softwareCosts, productionCosts, otherDirectCosts, allocatedOverheads,
    overheadsInHourlyCost: form.overheadsInHourlyCost,
    contingencyPct,
    desiredMarginPct: desired as number,
    proposedQuotation: proposed,
  }
  const result = calculatePricing(inputs)
  if (![result.totalCost, result.requiredQuotation, result.profit].every(isNum)) {
    return { status: 'invalid', errors: [{ field: 'roles', message: 'These values are too large to calculate reliably.' }] }
  }
  return { status: 'ok', inputs, result, errors: [] }
}
