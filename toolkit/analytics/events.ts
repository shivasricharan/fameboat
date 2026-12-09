import { FREQUENCY, INTERESTS, ROLES, USEFULNESS, cleanReferral, oneOf } from '../feedback/options'
import { PRICING_TOOL_ID } from '../pricing/types'

/** Documented in docs/FAMEBOAT_TOOLS_ANALYTICS.md. Add here first, then document. */
export const EVENT_NAMES = [
  'tools_directory_viewed', 'tool_opened', 'tool_started', 'tool_calculation_completed', 'tool_example_loaded',
  'tool_scenario_explored', 'tool_results_copied', 'tool_results_exported', 'tool_reset',
  'tool_feedback_prompt_viewed', 'tool_feedback_dismissed', 'tool_feedback_submitted',
  'tool_advanced_feature_interest', 'pilot_contact_opt_in',
] as const
export type EventName = (typeof EVENT_NAMES)[number]

export const KNOWN_TOOLS: string[] = [PRICING_TOOL_ID]

/** The ONLY properties an event may carry. Anything else is discarded before sending. */
export interface EventProps {
  toolId?: string
  toolVersion?: string
  referral?: string
  deviceCategory?: string
  role?: string
  decisionFrequency?: string
  completionStatus?: string
  feedbackRating?: string
  sessionType?: string
  interestCategory?: string
}

type Check = (v: unknown) => string | null
const CHECKS: Record<keyof EventProps, [wire: string, check: Check]> = {
  toolId: ['tool_id', (v) => (typeof v === 'string' && KNOWN_TOOLS.includes(v) ? v : null)],
  toolVersion: ['tool_version', (v) => (typeof v === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v) ? v : null)],
  referral: ['referral_source', (v) => cleanReferral(v)],
  deviceCategory: ['device_category', (v) => (v === 'mobile' || v === 'tablet' || v === 'desktop' ? v : null)],
  role: ['role_category', (v) => oneOf(ROLES, v)],
  decisionFrequency: ['decision_frequency', (v) => oneOf(FREQUENCY, v)],
  completionStatus: ['completion_status', (v) => (v === 'started' || v === 'completed' ? v : null)],
  feedbackRating: ['feedback_rating', (v) => oneOf(USEFULNESS, v)],
  sessionType: ['session_type', (v) => (v === 'example' || v === 'real' ? v : null)],
  interestCategory: ['interest_category', (v) => oneOf(INTERESTS, v)],
}

/**
 * Builds the exact property bag that may leave the browser.
 * Unknown keys are dropped. Known keys with unexpected values are dropped.
 * Because values must match fixed lists, free text and numbers cannot get through.
 */
export function buildEventProps(props: EventProps | Record<string, unknown> = {}): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of Object.keys(CHECKS) as (keyof EventProps)[]) {
    const [wire, check] = CHECKS[key]
    const clean = check((props as Record<string, unknown>)[key])
    if (clean !== null) out[wire] = clean
  }
  return out
}

export const isEventName = (n: unknown): n is EventName => typeof n === 'string' && (EVENT_NAMES as readonly string[]).includes(n)

export const ALLOWED_WIRE_PROPERTIES = Object.values(CHECKS).map(([wire]) => wire)

export const deviceCategory = (width: number): 'mobile' | 'tablet' | 'desktop' => (width < 768 ? 'mobile' : width < 1100 ? 'tablet' : 'desktop')
