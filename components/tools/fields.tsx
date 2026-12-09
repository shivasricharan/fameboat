'use client'

import { useEffect, useId, useState } from 'react'
import { currencySymbol, formatNumber, type CurrencyCode } from '@/toolkit/shared/format'
import { parseNumber } from '@/toolkit/shared/math'

/** A "?" button that reveals a short explanation. Works with keyboard and touch; Escape closes it. */
export function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])
  return (
    <span className="t-tip">
      <button type="button" aria-expanded={open} aria-controls={id} aria-label={`About: ${label}`} onClick={() => setOpen(!open)}>?</button>
      {open && <span id={id} role="note" className="t-tip-text">{children}</span>}
    </span>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  error?: string
  hint?: string
  tip?: React.ReactNode
  optional?: boolean
  disabled?: boolean
  placeholder?: string
  prefix?: string
  suffix?: string
  /** When set, shows the typed amount in that currency's grouping, e.g. "₹1,00,000". */
  echo?: CurrencyCode
  max?: number
  name?: string
}

export function NumberField({ label, value, onChange, onBlur, error, hint, tip, optional, disabled, placeholder, prefix, suffix, echo, name }: FieldProps) {
  const id = useId()
  const parsed = echo ? parseNumber(value) : null
  const shown = echo && parsed !== null && Number.isFinite(parsed) && parsed >= 1000 ? formatNumber(parsed, echo) : null
  const describedBy = [error ? `${id}-e` : '', hint || shown ? `${id}-h` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className={`t-field${error ? ' has-error' : ''}`}>
      <div className="t-label">
        <label htmlFor={id}>{label}{optional && <small> optional</small>}</label>
        {tip && <Tip label={label}>{tip}</Tip>}
      </div>
      <div className="t-input">
        {prefix && <span aria-hidden="true" className="t-affix">{prefix}</span>}
        <input id={id} name={name} type="text" inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} disabled={disabled}
          aria-invalid={error ? true : undefined} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
        {suffix && <span aria-hidden="true" className="t-affix">{suffix}</span>}
      </div>
      {(hint || shown) && <p id={`${id}-h`} className="t-hint">{shown ? `= ${shown}` : ''}{shown && hint ? ' · ' : ''}{hint}</p>}
      {error && <p id={`${id}-e`} className="t-error">{error}</p>}
    </div>
  )
}

export const CurrencyField = (p: FieldProps & { currency: CurrencyCode }) => <NumberField {...p} prefix={currencySymbol(p.currency)} echo={p.currency} />
export const PercentField = (p: FieldProps) => <NumberField {...p} suffix="%" />

export function TextField({ label, value, onChange, optional, placeholder, maxLength = 100 }: { label: string; value: string; onChange: (v: string) => void; optional?: boolean; placeholder?: string; maxLength?: number }) {
  const id = useId()
  return (
    <div className="t-field">
      <div className="t-label"><label htmlFor={id}>{label}{optional && <small> optional</small>}</label></div>
      <div className="t-input"><input id={id} type="text" value={value} maxLength={maxLength} placeholder={placeholder} autoComplete="off" onChange={(e) => onChange(e.target.value)} /></div>
    </div>
  )
}

export function SelectField({ label, value, onChange, options, optional, placeholder = 'Not stated' }: { label: string; value: string; onChange: (v: string) => void; options: readonly { value: string; label: string }[]; optional?: boolean; placeholder?: string }) {
  const id = useId()
  return (
    <div className="t-field">
      <div className="t-label"><label htmlFor={id}>{label}{optional && <small> optional</small>}</label></div>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}
