export const PRICING_TOOL_ID = 'project-pricing-profitability-planner'
export const PRICING_TOOL_VERSION = '1.0.0'

/** What the person typed, as text. Blank means "not entered". */
export interface PricingFormState {
  projectName: string
  durationWeeks: string
  roles: { id: string; name: string; hours: string; hourlyCost: string }[]
  vendorCosts: string
  softwareCosts: string
  productionCosts: string
  otherDirectCosts: string
  allocatedOverheads: string
  /** True when the hourly costs above already contain overheads. Overheads are then ignored. */
  overheadsInHourlyCost: boolean
  contingencyPct: string
  desiredMarginPct: string
  proposedQuotation: string
}

/** Parsed numeric inputs. null means blank. */
export interface PricingInputs {
  roles: { id: string; name: string; hours: number; hourlyCost: number }[]
  vendorCosts: number
  softwareCosts: number
  productionCosts: number
  otherDirectCosts: number
  allocatedOverheads: number
  overheadsInHourlyCost: boolean
  contingencyPct: number
  desiredMarginPct: number
  proposedQuotation: number | null
}

export interface PricingResult {
  totalHours: number
  labourCost: number
  externalCosts: number // vendors + software + production + other direct
  directCost: number
  overheads: number
  baseCost: number
  contingency: number
  totalCost: number
  requiredQuotation: number
  /** The price the profit figures are based on. */
  quotation: number
  quotationBasis: 'proposed' | 'required'
  profit: number
  marginPct: number | null
  markupPct: number | null
  /** quotation / total hours. null when no hours are entered. */
  effectiveRate: number | null
  /** total cost / total hours. null when no hours are entered. */
  costPerHour: number | null
  /** Labour only: labour cost / hours. */
  blendedHourlyCost: number | null
  requiredRate: number | null
}

export interface FieldError { field: string; message: string }

export type PricingOutcome =
  | { status: 'incomplete'; errors: FieldError[]; reason: string }
  | { status: 'invalid'; errors: FieldError[] }
  | { status: 'ok'; inputs: PricingInputs; result: PricingResult; errors: [] }

export interface PricingScenario {
  /** Extra hours as a percentage of every role's entered hours. */
  hoursIncreasePct: number
  /** Extra revision hours added at the blended internal hourly cost. */
  extraHours: number
  vendorIncreasePct: number
  clientDiscountPct: number
  /** Replacement hours per role id. Missing means "same as entered". */
  roleHours: Record<string, number>
}

export const NO_SCENARIO: PricingScenario = { hoursIncreasePct: 0, extraHours: 0, vendorIncreasePct: 0, clientDiscountPct: 0, roleHours: {} }

export interface Insight {
  id: string
  tone: 'note' | 'check' | 'warning'
  title: string
  body: string
}
