import { MAX_INPUT, parseNumber, isNum } from '../shared/math'
import { NO_SCENARIO, type PricingScenario } from './types'

/** What the person typed into the scenario controls. Blank means "no change". */
export interface ScenarioForm {
  hoursIncreasePct: string
  extraHours: string
  vendorIncreasePct: string
  clientDiscountPct: string
  roleHours: Record<string, string>
}
export const EMPTY_SCENARIO_FORM: ScenarioForm = { hoursIncreasePct: '', extraHours: '', vendorIncreasePct: '', clientDiscountPct: '', roleHours: {} }

/**
 * Starting points only. They are illustrative assumptions, not industry benchmarks.
 * Each moves in the direction that is realistic for that driver: more hours and
 * higher vendor costs increase cost; a client discount lowers the price.
 */
export const SCENARIO_PRESETS: { id: string; label: string; apply: Partial<ScenarioForm> }[] = [
  { id: 'scope', label: 'Scope grows by 20%', apply: { hoursIncreasePct: '20' } },
  { id: 'vendor', label: 'Vendor costs rise by 20%', apply: { vendorIncreasePct: '20' } },
  { id: 'discount', label: 'Client asks for 10% off', apply: { clientDiscountPct: '10' } },
]

const RULES: { key: 'hoursIncreasePct' | 'extraHours' | 'vendorIncreasePct' | 'clientDiscountPct'; label: string; max: number }[] = [
  { key: 'hoursIncreasePct', label: 'Extra hours (%)', max: 1000 },
  { key: 'extraHours', label: 'Extra revision hours', max: 1_000_000 },
  { key: 'vendorIncreasePct', label: 'Vendor cost increase (%)', max: 1000 },
  { key: 'clientDiscountPct', label: 'Client discount (%)', max: 100 },
]

export function parseScenarioForm(f: ScenarioForm): { scenario: PricingScenario; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const out: PricingScenario = { ...NO_SCENARIO, roleHours: {} }
  for (const r of RULES) {
    const n = parseNumber(f[r.key])
    if (n === null) continue
    if (!isNum(n)) errors[r.key] = `${r.label}: enter a number.`
    else if (n < 0) errors[r.key] = `${r.label} cannot be negative.`
    else if (n > r.max) errors[r.key] = `${r.label} cannot be more than ${r.max.toLocaleString('en-IN')}.`
    else out[r.key] = n
  }
  for (const [id, raw] of Object.entries(f.roleHours)) {
    const n = parseNumber(raw)
    if (n === null) continue
    if (!isNum(n) || n < 0 || n > MAX_INPUT) errors[`role.${id}`] = 'Enter hours as a number, zero or more.'
    else out.roleHours[id] = n
  }
  return { scenario: out, errors }
}

/** Plain-language lines describing what the scenario changes, for exports. */
export function describeScenario(s: PricingScenario): string[] {
  const lines: string[] = []
  if (s.hoursIncreasePct) lines.push(`Hours on every role +${s.hoursIncreasePct}%`)
  if (s.extraHours) lines.push(`${s.extraHours} extra revision hours at the average internal hourly cost`)
  if (Object.keys(s.roleHours).length) lines.push('Hours changed for some roles')
  if (s.vendorIncreasePct) lines.push(`Vendor costs +${s.vendorIncreasePct}%`)
  if (s.clientDiscountPct) lines.push(`Client discount ${s.clientDiscountPct}% off the price`)
  return lines
}
