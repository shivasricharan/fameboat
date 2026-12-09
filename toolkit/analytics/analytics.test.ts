import { describe, expect, it } from 'vitest'
import { ALLOWED_WIRE_PROPERTIES, buildEventProps, deviceCategory } from './events'
import { sanitizeEvent } from './sanitize'
import { cleanReferral } from '../feedback/options'

describe('event property allowlist', () => {
  it('drops unknown keys, including sensitive-looking ones', () => {
    const out = buildEventProps({ toolId: 'project-pricing-profitability-planner', revenue: 500000, projectName: 'Acme', email: 'a@b.com', quotation: 99, inputs: { a: 1 }, feedbackText: 'hello' })
    expect(out).toEqual({ tool_id: 'project-pricing-profitability-planner' })
  })
  it('drops allowed keys whose values are not from the fixed lists', () => {
    const out = buildEventProps({ toolId: 'made-up', role: 'CEO of Acme', decisionFrequency: '5', feedbackRating: 'it was great', interestCategory: 'x', referral: 'rahul@gmail.com', deviceCategory: 'iPhone 15', sessionType: 'maybe', completionStatus: 'half', toolVersion: '1.0.0-beta' })
    expect(out).toEqual({})
  })
  it('passes valid values through under the documented names', () => {
    expect(buildEventProps({ toolId: 'project-pricing-profitability-planner', toolVersion: '1.0.0', referral: 'linkedin', deviceCategory: 'mobile', role: 'agency', decisionFrequency: 'weekly', completionStatus: 'completed', feedbackRating: 'partially', sessionType: 'real', interestCategory: 'client_reports' }))
      .toEqual({ tool_id: 'project-pricing-profitability-planner', tool_version: '1.0.0', referral_source: 'linkedin', device_category: 'mobile', role_category: 'agency', decision_frequency: 'weekly', completion_status: 'completed', feedback_rating: 'partially', session_type: 'real', interest_category: 'client_reports' })
  })
  it('only ever emits allowlisted names', () => {
    const out = buildEventProps({ toolId: 'project-pricing-profitability-planner', zzz: 1 })
    for (const k of Object.keys(out)) expect(ALLOWED_WIRE_PROPERTIES).toContain(k)
  })
  it('cannot carry numbers or long text, even under allowed keys', () => {
    const out = buildEventProps({ role: 1234567, feedbackRating: 'x'.repeat(5000) })
    expect(out).toEqual({})
  })
})

describe('referral tags', () => {
  it('accepts only the six documented tags', () => {
    for (const t of ['marketing-pilot', 'agency-pilot', 'media-pilot', 'linkedin', 'whatsapp', 'youtube']) expect(cleanReferral(t)).toBe(t)
    expect(cleanReferral(' LinkedIn ')).toBe('linkedin')
  })
  it('rejects names, emails, phone numbers and anything else', () => {
    for (const t of ['rahul', 'a@b.com', '9849016794', 'linkedin?x=1', '', null, undefined, 42, ['linkedin']]) expect(cleanReferral(t)).toBeNull()
  })
})

describe('device category', () => {
  it('is derived from viewport width only', () => {
    expect(deviceCategory(390)).toBe('mobile')
    expect(deviceCategory(820)).toBe('tablet')
    expect(deviceCategory(1440)).toBe('desktop')
  })
})

describe('sanitizeEvent (last gate before sending)', () => {
  it('strips query strings, fragments and unknown properties', () => {
    const evt = sanitizeEvent({ event: 'tool_opened', properties: { token: 't', distinct_id: 'd', tool_id: 'project-pricing-profitability-planner', $current_url: 'https://fameboat.com/tools/x?name=Rahul&q=5#a', $referrer: 'https://www.linkedin.com/feed/?u=1', revenue: 123, $screen_width: 1 }, $set: { email: 'a@b.com' } })
    expect(evt?.properties).toEqual({ token: 't', distinct_id: 'd', tool_id: 'project-pricing-profitability-planner', $current_url: 'https://fameboat.com/tools/x', $pathname: '/tools/x', $host: 'fameboat.com', $referrer: 'https://www.linkedin.com' })
    expect(evt?.$set).toBeUndefined()
  })
  it('replaces missing referrers with a neutral marker and tolerates null', () => {
    expect((sanitizeEvent({ event: 'e', properties: {} })?.properties as Record<string, unknown>).$referrer).toBe('$direct')
    expect(sanitizeEvent(null)).toBeNull()
  })
})
