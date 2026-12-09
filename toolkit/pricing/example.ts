import type { PricingFormState } from './types'

/** Illustrative only. Not a benchmark and not based on any real project. */
export const EXAMPLE_FORM: PricingFormState = {
  projectName: 'Example: website refresh',
  durationWeeks: '6',
  roles: [
    { id: 'ex-1', name: 'Strategist', hours: '20', hourlyCost: '1500' },
    { id: 'ex-2', name: 'Designer', hours: '60', hourlyCost: '1000' },
    { id: 'ex-3', name: 'Developer', hours: '80', hourlyCost: '1200' },
  ],
  vendorCosts: '40000',
  softwareCosts: '10000',
  productionCosts: '20000',
  otherDirectCosts: '0',
  allocatedOverheads: '60000',
  overheadsInHourlyCost: false,
  contingencyPct: '10',
  desiredMarginPct: '25',
  proposedQuotation: '',
}

export const EMPTY_FORM = (firstRoleId: string): PricingFormState => ({
  projectName: '',
  durationWeeks: '',
  roles: [{ id: firstRoleId, name: '', hours: '', hourlyCost: '' }],
  vendorCosts: '',
  softwareCosts: '',
  productionCosts: '',
  otherDirectCosts: '',
  allocatedOverheads: '',
  overheadsInHourlyCost: false,
  contingencyPct: '',
  desiredMarginPct: '',
  proposedQuotation: '',
})
