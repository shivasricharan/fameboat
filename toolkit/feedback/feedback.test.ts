import { describe, expect, it } from 'vitest'
import { validateFeedback } from './validate'

const ok = { tool: 'project-pricing-profitability-planner', toolVersion: '1.0.0', usefulness: 'yes' }

describe('feedback validation', () => {
  it('needs only the first question', () => {
    const r = validateFeedback(ok)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.record).toMatchObject({ usefulness: 'yes', role: '', improvement: '', interests: [], futureTesting: false, email: '' })
  })
  it('rejects a missing or invalid usefulness answer', () => {
    expect(validateFeedback({ ...ok, usefulness: undefined }).ok).toBe(false)
    expect(validateFeedback({ ...ok, usefulness: 'amazing' }).ok).toBe(false)
  })
  it('rejects unknown tools, versions and answers', () => {
    expect(validateFeedback({ ...ok, tool: 'other' }).ok).toBe(false)
    expect(validateFeedback({ ...ok, toolVersion: 'latest' }).ok).toBe(false)
    expect(validateFeedback({ ...ok, role: 'ceo' }).ok).toBe(false)
    expect(validateFeedback(null).ok).toBe(false)
    expect(validateFeedback('x').ok).toBe(false)
  })
  it('keeps an email only with opt-in, and validates it', () => {
    expect(validateFeedback({ ...ok, email: 'a@b.com' }).ok).toBe(false)
    expect(validateFeedback({ ...ok, futureTesting: true, email: 'nope' }).ok).toBe(false)
    const r = validateFeedback({ ...ok, futureTesting: true, email: 'a@b.com' })
    expect(r.ok && r.record.email).toBe('a@b.com')
  })
  it('opt-in without an email is not recorded as an opt-in', () => {
    const r = validateFeedback({ ...ok, futureTesting: true })
    expect(r.ok && r.record.futureTesting).toBe(false)
  })
  it('limits text, removes control characters, drops bad referral tags and interests', () => {
    const r = validateFeedback({ ...ok, improvement: `x\u0000${'y'.repeat(2000)}`, referral: 'someone@x.com', interests: ['client_reports', 'client_reports', 'bogus'] })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.record.improvement.length).toBe(1000)
      expect(r.record.improvement).not.toContain('\u0000')
      expect(r.record.referral).toBe('')
      expect(r.record.interests).toEqual(['client_reports'])
    }
  })
})
