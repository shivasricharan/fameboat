import { NextRequest, NextResponse } from 'next/server'
import { validateFeedback } from '@/toolkit/feedback/validate'

// Spreadsheet formula guard, same idea as the contact form.
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v)
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// Best-effort limit per instance: 5 submissions per 10 minutes per visitor address.
// Serverless instances do not share memory, so this slows casual abuse; it is not a guarantee.
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 500) for (const [k, v] of hits) if (v.every((t) => now - t > 10 * 60 * 1000)) hits.delete(k)
  return recent.length > 5
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (origin && host && new URL(origin).host !== host) return fail('Feedback could not be sent from this address.', 403)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return fail('The feedback could not be read. Please try again.', 400)
  // Spam traps: a hidden field real visitors never fill, and a form that was submitted impossibly fast.
  if ((body as Record<string, unknown>).fb_hp) return fail('The feedback was not sent.', 400)
  const elapsed = Number((body as Record<string, unknown>).elapsedMs)
  if (Number.isFinite(elapsed) && elapsed < 800) return fail('That was very quick. Please try again.', 400)

  const checked = validateFeedback(body)
  if (!checked.ok) return fail(checked.error, 400)

  const scriptUrl = process.env.GOOGLE_SCRIPT_URL
  const secret = process.env.FEEDBACK_SECRET
  if (!scriptUrl || !secret) {
    console.error('Feedback is not configured: GOOGLE_SCRIPT_URL or FEEDBACK_SECRET missing')
    return fail('Feedback is not available right now. Your results are not affected.', 503)
  }

  const ip = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  if (limited(ip)) return fail('Too many submissions. Please try again later.', 429)

  const r = checked.record
  try {
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'feedback', secret, feedbackId: crypto.randomUUID(),
        tool: r.tool, toolVersion: r.toolVersion, usefulness: r.usefulness, role: r.role, frequency: r.frequency,
        intent: r.intent, workaround: r.workaround, nextStep: r.nextStep, improvement: safe(r.improvement),
        interests: r.interests.join('; '), referral: r.referral, sessionType: r.sessionType, futureTesting: r.futureTesting, email: safe(r.email),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    })
    // Apps Script answers 200 even when saving fails, so check the body. Never report an unsaved response as saved.
    const result = await response.json()
    if (!response.ok || result?.success !== true) throw new Error(result?.error || `Script responded with ${response.status}`)
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Feedback error:', err instanceof Error ? err.message : 'unknown')
    return fail('We could not save your feedback. Please try again in a moment.', 502)
  }
}
