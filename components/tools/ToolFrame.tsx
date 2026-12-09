'use client'

import { useEffect, useState } from 'react'
import { CURRENCIES, type CurrencyCode } from '@/toolkit/shared/format'
import FeedbackPanel from './FeedbackPanel'
import { Tip } from './fields'

interface Props {
  title: string
  toolId: string
  toolVersion: string
  currency: CurrencyCode
  onCurrency: (c: CurrencyCode) => void
  /** True when nothing has been entered, so loading an example needs no confirmation. */
  isBlank: boolean
  onExample: () => void
  onReset: () => void
  inputsLabel: string
  inputs: React.ReactNode
  /** Shown above the results when results exist: the figure that matters most. */
  results: React.ReactNode
  /** True when valid inputs produced results. Controls export buttons and the feedback prompt. */
  ok: boolean
  getSummary: () => string
  getCsv: () => string
  csvName: string
  /** Printed above the results, because the input panel is not printed. */
  printRecap?: React.ReactNode
  /** Put the inputs above the results instead of beside them. For wide comparison tools. */
  stack?: boolean
}

const today = () => new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Everything the tools share: currency, example, reset, copy, CSV, print, status messages and the feedback prompt.
 * Calculations stay in each tool. Nothing here sends data anywhere except the optional feedback panel.
 */
export default function ToolFrame(p: Props) {
  const [status, setStatus] = useState('')
  const [armed, setArmed] = useState<'reset' | 'example' | null>(null)
  const [stamp, setStamp] = useState('')
  const [everCalculated, setEverCalculated] = useState(false)

  useEffect(() => { if (p.ok) setEverCalculated(true) }, [p.ok])
  useEffect(() => {
    const on = () => setStamp(today())
    window.addEventListener('beforeprint', on)
    return () => window.removeEventListener('beforeprint', on)
  }, [])
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(null), 4000); return () => clearTimeout(t) }, [armed])

  const example = () => {
    if (!p.isBlank && armed !== 'example') { setArmed('example'); return }
    setArmed(null); p.onExample(); setStatus('Example loaded. These figures are illustrative.')
  }
  const reset = () => {
    if (armed !== 'reset') { setArmed('reset'); return }
    setArmed(null); p.onReset(); setEverCalculated(false); setStatus('Everything has been cleared.')
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(p.getSummary()); setStatus('Results copied.') }
    catch { setStatus('Your browser blocked copying. Use Download CSV or Print instead.') }
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([`﻿${p.getCsv()}`], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = p.csvName; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('CSV downloaded.')
  }
  const print = () => { setStamp(today()); setTimeout(() => window.print(), 50) }

  return (
    <div className="t-tool">
      <a className={`t-jump no-print${p.stack ? ' always' : ''}`} href="#results">Skip to results</a>
      <div className="t-toolbar no-print">
        <div className="t-field t-currency">
          <div className="t-label"><label htmlFor="cur">Currency</label><Tip label="Currency">Changes how amounts are formatted and labelled. It does not convert anything: type your amounts in the currency you choose.</Tip></div>
          <select id="cur" value={p.currency} onChange={(e) => p.onCurrency(e.target.value as CurrencyCode)}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</select>
        </div>
        <button type="button" className="btn small outline" onClick={example}>{armed === 'example' ? 'Replace my entries with the example?' : 'Load an example'}</button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>

      <div className={`t-grid${p.stack ? ' stack' : ''}`}>
        <form className="t-inputs no-print" onSubmit={(e) => e.preventDefault()} aria-label={p.inputsLabel} noValidate>
          {p.inputs}
          <p className="t-hint">Nothing you type here is sent anywhere or saved. Closing or refreshing the page clears it.</p>
        </form>

        <section className="t-results" id="results" aria-labelledby="results-title" tabIndex={-1}>
          <h2 id="results-title" className="t-results-title">Results</h2>
          <div className="print-only" aria-hidden="true">
            <h2>{p.title}</h2>
            <p>Prepared {stamp}. Currency: {p.currency} (formatting only). A planning estimate from the figures entered; excludes GST; not a forecast.</p>
            {p.printRecap}
          </div>
          {p.results}
          {p.ok && (
            <div className="t-actions no-print" role="group" aria-label="Use these results">
              <button type="button" className="btn small" onClick={copy}>Copy results</button>
              <button type="button" className="btn small outline" onClick={download}>Download CSV</button>
              <button type="button" className="btn small outline" onClick={print}>Print or save as PDF</button>
            </div>
          )}
          <div className="t-actions no-print">
            <button type="button" className="text-link" onClick={reset}>{armed === 'reset' ? 'Click again to clear everything' : 'Reset'}</button>
          </div>
          {everCalculated && <FeedbackPanel toolId={p.toolId} toolVersion={p.toolVersion} />}
        </section>
      </div>
    </div>
  )
}
