'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { FREQUENCY, INTENT, INTERESTS, NEXT_STEP, ROLES, USEFULNESS, WORKAROUND, type Option } from '@/toolkit/feedback/options'

interface Props { toolId: string; toolVersion: string }
type Status = 'idle' | 'sending' | 'sent' | 'error'
const DISMISS = (id: string) => `fb_feedback_dismissed_${id}`

function Choice({ legend, options, value, onChange, required }: { legend: string; options: Option[]; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <fieldset className="t-choice">
      <legend>{legend}{required ? '' : <small> optional</small>}</legend>
      <div role="radiogroup" aria-label={legend}>
        {options.map((o) => (
          <label key={o.value} className={value === o.value ? 'on' : ''}>
            <input type="radio" name={legend} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Optional, dismissible feedback. Results are never hidden behind it. Success is shown only when the server confirms the save. */
export default function FeedbackPanel({ toolId, toolVersion }: Props) {
  const [dismissed, setDismissed] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [a, setA] = useState({ usefulness: '', role: '', frequency: '', intent: '', workaround: '', nextStep: '', improvement: '', email: '', futureTesting: false })
  const [interests, setInterests] = useState<string[]>([])
  const shownAt = useRef(Date.now())
  const heading = useRef<HTMLHeadingElement>(null)
  const textId = useId()

  useEffect(() => {
    let gone = false
    try { gone = window.sessionStorage.getItem(DISMISS(toolId)) === '1' } catch { /* ignore */ }
    setDismissed(gone)
    if (!gone) shownAt.current = Date.now()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (status === 'sent') heading.current?.focus() }, [status])

  if (dismissed) return null

  const dismiss = () => {
    try { window.sessionStorage.setItem(DISMISS(toolId), '1') } catch { /* ignore */ }
    setDismissed(true)
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!a.usefulness || status === 'sending') return
    setStatus('sending'); setMessage('')
    const hp = (e.currentTarget.elements.namedItem('fb_hp') as HTMLInputElement | null)?.value ?? ''
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: toolId, toolVersion, ...a, interests, fb_hp: hp, elapsedMs: Date.now() - shownAt.current }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.success !== true) throw new Error(data.error || 'failed')
      setStatus('sent')
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error && err.message !== 'failed' && err.message !== 'Failed to fetch' ? err.message : 'We could not save your feedback. Your answers are still here, so you can try again.')
    }
  }

  if (status === 'sent') {
    return (
      <section className="t-feedback no-print" aria-labelledby="fb-done">
        <h3 id="fb-done" ref={heading} tabIndex={-1}>Thank you</h3>
        <p role="status">Your feedback was saved. It helps decide which tools get built next.</p>
      </section>
    )
  }

  return (
    <section className="t-feedback no-print" aria-labelledby="fb-title">
      <h3 id="fb-title">Was this useful?</h3>
      <p className="t-soft">One question is enough. The rest is optional. Your results stay on screen either way.</p>
      <form onSubmit={submit} noValidate>
        <Choice required legend="Did this tool help you make a better decision?" options={USEFULNESS} value={a.usefulness} onChange={(v) => setA({ ...a, usefulness: v })} />
        <details className="t-more">
          <summary>Add more detail (optional)</summary>
          <Choice legend="What brought you here today?" options={INTENT} value={a.intent} onChange={(v) => setA({ ...a, intent: v })} />
          <Choice legend="What best describes your role?" options={ROLES} value={a.role} onChange={(v) => setA({ ...a, role: v })} />
          <Choice legend="How often do you make this type of decision?" options={FREQUENCY} value={a.frequency} onChange={(v) => setA({ ...a, frequency: v })} />
          <Choice legend="What would you normally use to make this decision?" options={WORKAROUND} value={a.workaround} onChange={(v) => setA({ ...a, workaround: v })} />
          <Choice legend="What did you need to do after receiving the results?" options={NEXT_STEP} value={a.nextStep} onChange={(v) => setA({ ...a, nextStep: v })} />
          <div className="t-field">
            <div className="t-label"><label htmlFor={textId}>What would make this tool more useful in your everyday work? <small>optional</small></label></div>
            <textarea id={textId} rows={3} maxLength={1000} value={a.improvement} onChange={(e) => setA({ ...a, improvement: e.target.value })} />
            <p className="t-hint">Please do not include client names, figures or other confidential details.</p>
          </div>
          <fieldset className="t-choice">
            <legend>Help shape the next version <small>optional</small></legend>
            <p className="t-hint">These are ideas we may build. None of them exist yet. Tick any you would use.</p>
            <div>
              {INTERESTS.map((o) => (
                <label key={o.value} className={interests.includes(o.value) ? 'on' : ''}>
                  <input type="checkbox" checked={interests.includes(o.value)} onChange={(e) => setInterests(e.target.checked ? [...interests, o.value] : interests.filter((x) => x !== o.value))} />{o.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="t-field">
            <label className="t-check"><input type="checkbox" checked={a.futureTesting} onChange={(e) => setA({ ...a, futureTesting: e.target.checked })} />I would like to take part in future product testing</label>
            {a.futureTesting && (
              <div className="t-input"><input type="email" aria-label="Email address for future testing" autoComplete="email" maxLength={150} value={a.email} placeholder="you@example.com" onChange={(e) => setA({ ...a, email: e.target.value })} /></div>
            )}
            <p className="t-hint">Only used to invite you to test. Stored separately from your answers, and never shared with anyone else.</p>
          </div>
        </details>
        <input type="text" name="fb_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trap" />
        {status === 'error' && <p className="error" role="alert">{message}</p>}
        <div className="t-feedback-actions">
          <button type="submit" className="btn small" disabled={!a.usefulness || status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send feedback'}</button>
          <button type="button" className="text-link" onClick={dismiss}>Not now</button>
        </div>
      </form>
    </section>
  )
}
