import { FREQUENCY, INTENT, INTERESTS, NEXT_STEP, ROLES, USEFULNESS, WORKAROUND, oneOf, values } from './options'
import { CAMPAIGN_TOOL_ID } from '../campaign/engine'
import { DISCOUNT_TOOL_ID } from '../discount/engine'
import { MARKETING_TOOL_ID } from '../marketing/engine'
import { MEDIA_TOOL_ID } from '../media/engine'
import { PRICING_TOOL_ID } from '../pricing/types'

// Tools that currently accept feedback.
const KNOWN_TOOLS: string[] = [PRICING_TOOL_ID, MARKETING_TOOL_ID, CAMPAIGN_TOOL_ID, MEDIA_TOOL_ID, DISCOUNT_TOOL_ID]

export interface FeedbackRecord {
  tool: string
  toolVersion: string
  usefulness: string
  role: string
  frequency: string
  intent: string
  workaround: string
  nextStep: string
  improvement: string
  interests: string[]
  futureTesting: boolean
  email: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '')

/** Validates a feedback submission. Only the first question is required. */
export function validateFeedback(body: unknown): { ok: true; record: FeedbackRecord } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'The feedback could not be read.' }
  const b = body as Record<string, unknown>
  const tool = typeof b.tool === 'string' && KNOWN_TOOLS.includes(b.tool) ? b.tool : null
  if (!tool) return { ok: false, error: 'Unknown tool.' }
  const toolVersion = typeof b.toolVersion === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(b.toolVersion) ? b.toolVersion : null
  if (!toolVersion) return { ok: false, error: 'Unknown tool version.' }
  const usefulness = oneOf(USEFULNESS, b.usefulness)
  if (!usefulness) return { ok: false, error: 'Please answer whether the tool helped you.' }

  const optional = (list: typeof ROLES, v: unknown) => (v === undefined || v === '' || v === null ? '' : oneOf(list, v))
  const role = optional(ROLES, b.role), frequency = optional(FREQUENCY, b.frequency), intent = optional(INTENT, b.intent)
  const workaround = optional(WORKAROUND, b.workaround), nextStep = optional(NEXT_STEP, b.nextStep)
  if ([role, frequency, intent, workaround, nextStep].includes(null as never)) return { ok: false, error: 'One of the answers was not recognised.' }

  const rawInterests = Array.isArray(b.interests) ? b.interests : []
  const interests = [...new Set(rawInterests.filter((x): x is string => typeof x === 'string' && values(INTERESTS).includes(x)))].slice(0, INTERESTS.length)
  const futureTesting = b.futureTesting === true
  const email = text(b.email, 150)
  if (email && !futureTesting) return { ok: false, error: 'An email address is only kept when you opt in to future testing.' }
  if (futureTesting && email && !emailPattern.test(email)) return { ok: false, error: 'Enter a valid email address, or untick future testing.' }

  return {
    ok: true,
    record: {
      tool, toolVersion, usefulness,
      role: role as string, frequency: frequency as string, intent: intent as string, workaround: workaround as string, nextStep: nextStep as string,
      improvement: text(b.improvement, 1000), interests, futureTesting: futureTesting && Boolean(email), email: futureTesting ? email : '',
    },
  }
}
