'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { applyScenario, calculatePricing, isScenarioActive } from '@/toolkit/pricing/engine'
import { EMPTY_FORM, EXAMPLE_FORM } from '@/toolkit/pricing/example'
import { pricingCsv, pricingSummaryText } from '@/toolkit/pricing/export'
import { pricingInsights } from '@/toolkit/pricing/insights'
import { EMPTY_SCENARIO_FORM, SCENARIO_PRESETS, describeScenario, parseScenarioForm, type ScenarioForm } from '@/toolkit/pricing/scenario'
import { PRICING_TOOL_ID, PRICING_TOOL_VERSION, type PricingFormState } from '@/toolkit/pricing/types'
import { evaluatePricing } from '@/toolkit/pricing/validate'
import { CURRENCIES, formatMoney, formatNumber, formatPercent, type CurrencyCode } from '@/toolkit/shared/format'
import { parseNumber } from '@/toolkit/shared/math'
import FeedbackPanel from '../FeedbackPanel'
import { CurrencyField, NumberField, PercentField, TextField, Tip } from '../fields'
import { InsightList, StackedBar, Stat } from '../results'

const MAX_ROLES = 15
const EXAMPLE_JSON = JSON.stringify(EXAMPLE_FORM)
const isBlank = (f: PricingFormState) => JSON.stringify(f) === JSON.stringify(EMPTY_FORM(f.roles[0]?.id ?? 'x')) || (f.roles.length === 1 && !f.roles[0].name && !f.roles[0].hours && !f.roles[0].hourlyCost && !f.projectName && !f.vendorCosts && !f.softwareCosts && !f.productionCosts && !f.otherDirectCosts && !f.allocatedOverheads && !f.contingencyPct && !f.desiredMarginPct && !f.proposedQuotation && !f.durationWeeks)

export default function PricingCalculator() {
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [form, setForm] = useState<PricingFormState>(() => EMPTY_FORM('role-0'))
  const [scn, setScn] = useState<ScenarioForm>(EMPTY_SCENARIO_FORM)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState('')
  const [armed, setArmed] = useState<'reset' | 'example' | null>(null)
  const [stamp, setStamp] = useState('')
  const [everCalculated, setEverCalculated] = useState(false)
  const nextId = useRef(1)
  const focusRole = useRef<string | null>(null)

  const outcome = useMemo(() => evaluatePricing(form), [form])
  const parsedScn = useMemo(() => parseScenarioForm(scn), [scn])
  const scnActive = isScenarioActive(parsedScn.scenario)
  const scnErrors = Object.keys(parsedScn.errors).length > 0

  const base = outcome.status === 'ok' ? outcome : null
  const scenarioResult = useMemo(() => {
    if (!base || !scnActive || scnErrors) return null
    return calculatePricing(applyScenario(base.inputs, base.result, parsedScn.scenario).inputs)
  }, [base, scnActive, scnErrors, parsedScn])
  const insights = useMemo(() => (base ? pricingInsights(base.inputs, base.result, currency) : []), [base, currency])

  const isExample = JSON.stringify(form) === EXAMPLE_JSON

  // Feedback is offered after the first successful calculation. Results are never gated by it.
  useEffect(() => { if (outcome.status === 'ok') setEverCalculated(true) }, [outcome.status])

  useEffect(() => {
    if (!focusRole.current) return
    document.querySelector<HTMLInputElement>(`[data-role="${focusRole.current}"] input`)?.focus()
    focusRole.current = null
  }, [form.roles.length])

  useEffect(() => {
    const stampNow = () => setStamp(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }))
    window.addEventListener('beforeprint', stampNow)
    return () => window.removeEventListener('beforeprint', stampNow)
  }, [])

  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(null), 4000); return () => clearTimeout(t) }, [armed])

  const patch = (p: Partial<PricingFormState>) => setForm((f) => ({ ...f, ...p }))
  const patchRole = (id: string, p: Partial<PricingFormState['roles'][number]>) => setForm((f) => ({ ...f, roles: f.roles.map((r) => (r.id === id ? { ...r, ...p } : r)) }))
  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))

  const errorFor = useMemo(() => {
    const m: Record<string, string> = {}
    if (outcome.status !== 'ok') for (const e of outcome.errors) m[e.field] = e.message
    return (k: string) => (touched[k] ? m[k] : undefined)
  }, [outcome, touched])

  const addRole = () => {
    if (form.roles.length >= MAX_ROLES) return
    const id = `role-${nextId.current++}`
    focusRole.current = id
    setForm((f) => ({ ...f, roles: [...f.roles, { id, name: '', hours: '', hourlyCost: '' }] }))
  }
  const removeRole = (id: string) => {
    setForm((f) => ({ ...f, roles: f.roles.length > 1 ? f.roles.filter((r) => r.id !== id) : f.roles.map((r) => ({ ...r, name: '', hours: '', hourlyCost: '' })) }))
    setScn((s) => { const { [id]: _drop, ...rest } = s.roleHours; void _drop; return { ...s, roleHours: rest } })
  }

  const loadExample = () => {
    if (!isBlank(form) && armed !== 'example') { setArmed('example'); return }
    setArmed(null); setForm(EXAMPLE_FORM); setScn(EMPTY_SCENARIO_FORM); setTouched({})
    setStatus('Example loaded. These figures are illustrative.')
  }
  const reset = () => {
    if (armed !== 'reset') { setArmed('reset'); return }
    setArmed(null); setForm(EMPTY_FORM('role-0')); setScn(EMPTY_SCENARIO_FORM); setTouched({}); setEverCalculated(false)
    setStatus('Everything has been cleared.')
  }

  const exportArgs = () => base && ({
    projectName: form.projectName.trim(), currency, inputs: base.inputs, result: base.result,
    scenario: scenarioResult ? { result: scenarioResult, summary: describeScenario(parsedScn.scenario) } : null,
  })
  const copy = async () => {
    const a = exportArgs(); if (!a) return
    try { await navigator.clipboard.writeText(pricingSummaryText(a)); setStatus('Results copied.'); }
    catch { setStatus('Your browser blocked copying. Use Download CSV or Print instead.') }
  }
  const download = () => {
    const a = exportArgs(); if (!a) return
    const url = URL.createObjectURL(new Blob([`﻿${pricingCsv(a)}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'fameboat-pricing-estimate.csv'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('CSV downloaded.')
  }
  const print = () => { setStamp(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })); setTimeout(() => window.print(), 50) }

  const weeks = parseNumber(form.durationWeeks)
  const weeksError = weeks !== null && (!Number.isFinite(weeks) || weeks <= 0 || weeks > 520) ? 'Enter a number of weeks above zero, or leave it empty.' : undefined
  const hoursPerWeek = base && weeks && Number.isFinite(weeks) && weeks > 0 && weeks <= 520 ? base.result.totalHours / weeks : null
  const r = base?.result
  const m = (v: number | null) => formatMoney(v, currency)
  const change = (a: number, b: number) => { const d = b - a; return Math.abs(d) < 0.005 ? 'No change' : `${d > 0 ? '+' : '−'}${formatMoney(Math.abs(d), currency)}` }
  const changePts = (a: number | null, b: number | null) => (a === null || b === null ? 'Not available' : Math.abs(b - a) < 0.05 ? 'No change' : `${b - a > 0 ? '+' : '−'}${Math.abs(b - a).toFixed(1)} points`)

  return (
    <div className="t-tool">
      <a className="t-jump no-print" href="#results">Skip to results</a>
      <div className="t-toolbar no-print">
        <div className="t-field t-currency">
          <div className="t-label"><label htmlFor="cur">Currency</label><Tip label="Currency">Changes how amounts are formatted and labelled. It does not convert anything: type your amounts in the currency you choose.</Tip></div>
          <select id="cur" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</select>
        </div>
        <button type="button" className="btn small outline" onClick={loadExample}>{armed === 'example' ? 'Replace my entries with the example?' : 'Load an example'}</button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>

      <div className="t-grid">
        <form className="t-inputs no-print" onSubmit={(e) => e.preventDefault()} aria-label="Project details" noValidate>
          <fieldset>
            <legend>Project</legend>
            <TextField label="Project name" optional value={form.projectName} onChange={(v) => patch({ projectName: v })} placeholder="Appears in exports only" maxLength={100} />
            <NumberField label="Project duration" optional suffix="weeks" value={form.durationWeeks} onChange={(v) => patch({ durationWeeks: v })} onBlur={() => touch('duration')} error={touched.duration ? weeksError : undefined} />
          </fieldset>

          <fieldset>
            <legend>Team <Tip label="Team">Add each role that will work on the project, the hours you expect, and what an hour of that person costs you.</Tip></legend>
            <details className="t-explain"><summary>Internal cost or billing rate?</summary><p>Internal hourly cost is what an hour of that person costs your business (salary or fee, divided by working hours). The client billing rate is what you charge. This tool works out the rate from your price, so enter costs, not rates.</p></details>
            {form.roles.map((role, i) => (
              <div className="t-role" key={role.id} data-role={role.id}>
                <TextField label={`Role ${i + 1}`} value={role.name} onChange={(v) => patchRole(role.id, { name: v })} placeholder="e.g. Designer" maxLength={60} />
                <NumberField label="Hours" value={role.hours} onChange={(v) => patchRole(role.id, { hours: v })} onBlur={() => touch(`${role.id}.hours`)} error={errorFor(`${role.id}.hours`)} />
                <CurrencyField label="Cost per hour" currency={currency} value={role.hourlyCost} onChange={(v) => patchRole(role.id, { hourlyCost: v })} onBlur={() => touch(`${role.id}.hourlyCost`)} error={errorFor(`${role.id}.hourlyCost`)} />
                <button type="button" className="text-link t-remove" onClick={() => removeRole(role.id)} aria-label={`${form.roles.length > 1 ? 'Remove' : 'Clear'} role ${i + 1}${role.name ? `, ${role.name}` : ''}`}>{form.roles.length > 1 ? 'Remove' : 'Clear'}</button>
              </div>
            ))}
            <button type="button" className="btn small outline" onClick={addRole} disabled={form.roles.length >= MAX_ROLES}>Add a role</button>
          </fieldset>

          <fieldset>
            <legend>Other direct costs <small>leave blank if none</small></legend>
            <div className="t-pair">
              <CurrencyField label="External vendors" currency={currency} value={form.vendorCosts} onChange={(v) => patch({ vendorCosts: v })} onBlur={() => touch('vendorCosts')} error={errorFor('vendorCosts')} tip="Freelancers, agencies or suppliers you pay for this project." />
              <CurrencyField label="Software" currency={currency} value={form.softwareCosts} onChange={(v) => patch({ softwareCosts: v })} onBlur={() => touch('softwareCosts')} error={errorFor('softwareCosts')} tip="Licences or subscriptions bought for this project." />
              <CurrencyField label="Production" currency={currency} value={form.productionCosts} onChange={(v) => patch({ productionCosts: v })} onBlur={() => touch('productionCosts')} error={errorFor('productionCosts')} tip="Shoots, printing, stock content, travel for production." />
              <CurrencyField label="Other direct costs" currency={currency} value={form.otherDirectCosts} onChange={(v) => patch({ otherDirectCosts: v })} onBlur={() => touch('otherDirectCosts')} error={errorFor('otherDirectCosts')} />
            </div>
          </fieldset>

          <fieldset>
            <legend>Overheads</legend>
            <label className="t-check"><input type="checkbox" checked={form.overheadsInHourlyCost} onChange={(e) => patch({ overheadsInHourlyCost: e.target.checked })} />My hourly costs already include overheads</label>
            <p className="t-hint">Tick this if rent, tools and admin are already built into the cost per hour above. The amount below is then ignored, so the same cost is not counted twice.</p>
            <CurrencyField label="Allocated overheads for this project" currency={currency} disabled={form.overheadsInHourlyCost} value={form.overheadsInHourlyCost ? '' : form.allocatedOverheads} onChange={(v) => patch({ allocatedOverheads: v })} onBlur={() => touch('allocatedOverheads')} error={errorFor('allocatedOverheads')} tip="Your share of running costs for the time this project takes." />
          </fieldset>

          <fieldset>
            <legend>Price and profit</legend>
            <div className="t-pair">
              <PercentField label="Contingency" value={form.contingencyPct} onChange={(v) => patch({ contingencyPct: v })} onBlur={() => touch('contingencyPct')} error={errorFor('contingencyPct')} tip="A buffer added on top of all costs for surprises. Your judgement; there is no standard figure." />
              <PercentField label="Desired profit margin" value={form.desiredMarginPct} onChange={(v) => patch({ desiredMarginPct: v })} onBlur={() => touch('desiredMarginPct')} error={errorFor('desiredMarginPct')} tip="Profit as a share of the price you charge. A 20% margin means profit is 20% of the price. This is not markup." />
            </div>
            <CurrencyField label="Proposed client quotation" optional currency={currency} value={form.proposedQuotation} onChange={(v) => patch({ proposedQuotation: v })} onBlur={() => touch('proposedQuotation')} error={errorFor('proposedQuotation')} hint="Excluding GST. Leave blank to see profit at the required quotation." />
          </fieldset>
          <p className="t-hint">Nothing you type here is sent anywhere or saved. Closing or refreshing the page clears it.</p>
        </form>

        <section className="t-results" id="results" aria-labelledby="results-title" tabIndex={-1}>
          <h2 id="results-title" className="t-results-title">Results</h2>

          {outcome.status !== 'ok' && (
            <div className="t-empty" role="status">
              {outcome.status === 'incomplete' ? (
                <><p><b>Enter your costs to see a quotation.</b></p><p>{outcome.reason}</p><p className="t-soft">Want to see how it works first? Use “Load an example”.</p></>
              ) : (
                <><p><b>Some entries need attention.</b></p><ul>{outcome.errors.map((e) => <li key={e.field + e.message}>{e.message}</li>)}</ul></>
              )}
            </div>
          )}

          {base && r && (
            <>
              <div className="t-key" aria-live="polite" aria-atomic="true">
                <p className="t-key-label">Required quotation</p>
                <p className="t-key-value">{m(r.requiredQuotation)}</p>
                <p className="t-key-note">to earn a {formatPercent(base.inputs.desiredMarginPct)} margin on an estimated cost of {m(r.totalCost)}. Excludes GST.</p>
              </div>
              {isExample && <p className="t-flag">Illustrative example. These are not real figures.</p>}
              <p className="t-basis">{r.quotationBasis === 'proposed' ? `Profit figures use your proposed quotation of ${m(r.quotation)}.` : `Profit figures use the required quotation, because no quotation was entered.`}</p>

              <dl className="t-stats">
                <Stat label="Estimated profit" value={m(r.profit)} tone={r.profit < 0 ? 'negative' : undefined} note={r.profit < 0 ? 'Loss at this price' : undefined} />
                <Stat label="Margin" value={formatPercent(r.marginPct)} note="Profit ÷ price" />
                <Stat label="Markup" value={formatPercent(r.markupPct)} note="Profit ÷ cost" />
                <Stat label="Effective billing rate" value={r.effectiveRate === null ? 'Not available' : `${m(r.effectiveRate)} / hour`} note={r.effectiveRate === null ? 'No hours entered' : `Price ÷ ${formatNumber(r.totalHours, currency, 1)} hours`} />
              </dl>
              {hoursPerWeek !== null && <p className="t-soft">About {formatNumber(hoursPerWeek, currency, 1)} team hours per week over {formatNumber(weeks as number, currency, 1)} weeks.</p>}

              <h3>Where the cost goes</h3>
              <StackedBar title="Estimated cost breakdown" currency={currency} segments={[
                { key: 'labour', label: 'Labour', value: r.labourCost }, { key: 'external', label: 'External and direct costs', value: r.externalCosts },
                { key: 'overheads', label: 'Overheads', value: r.overheads }, { key: 'contingency', label: 'Contingency', value: r.contingency },
              ]} />
              <p className="t-total">Total estimated cost: <b>{m(r.totalCost)}</b></p>

              <h3>What this means</h3>
              <InsightList insights={insights} />

              <section className="t-scenario no-print" aria-labelledby="scn-title">
                <h3 id="scn-title">What if…?</h3>
                <p className="t-flag">Hypothetical. Changing these never overwrites the figures you entered.</p>
                <div className="t-presets" role="group" aria-label="Scenario presets">
                  {SCENARIO_PRESETS.map((p) => <button key={p.id} type="button" className="btn small outline" onClick={() => setScn((s) => ({ ...s, ...p.apply }))}>{p.label}</button>)}
                </div>
                <p className="t-hint">Presets are illustrative starting points, not industry benchmarks. Change any value.</p>
                <div className="t-pair">
                  <PercentField label="More hours on every role" value={scn.hoursIncreasePct} onChange={(v) => setScn({ ...scn, hoursIncreasePct: v })} error={parsedScn.errors.hoursIncreasePct} tip="Scope creep or extra rounds of work. Raises labour cost; the price stays the same." />
                  <NumberField label="Extra revision hours" value={scn.extraHours} onChange={(v) => setScn({ ...scn, extraHours: v })} error={parsedScn.errors.extraHours} tip="Costed at your average internal hourly cost." />
                  <PercentField label="Vendor costs rise" value={scn.vendorIncreasePct} onChange={(v) => setScn({ ...scn, vendorIncreasePct: v })} error={parsedScn.errors.vendorIncreasePct} />
                  <PercentField label="Client discount" value={scn.clientDiscountPct} onChange={(v) => setScn({ ...scn, clientDiscountPct: v })} error={parsedScn.errors.clientDiscountPct} tip="Taken off the price used above." />
                </div>
                <details className="t-explain">
                  <summary>Change hours by role (team mix)</summary>
                  <div className="t-pair">
                    {base.inputs.roles.filter((x) => x.id !== 'extra-revisions').map((role) => (
                      <NumberField key={role.id} label={`${role.name} hours`} placeholder={String(role.hours)} value={scn.roleHours[role.id] ?? ''} onChange={(v) => setScn({ ...scn, roleHours: { ...scn.roleHours, [role.id]: v } })} error={parsedScn.errors[`role.${role.id}`]} hint={`Entered: ${role.hours}`} />
                    ))}
                  </div>
                </details>
                <button type="button" className="btn small outline" disabled={!scnActive && !Object.values(scn).some((v) => v && typeof v === 'string')} onClick={() => setScn(EMPTY_SCENARIO_FORM)}>Restore original assumptions</button>

                {scenarioResult ? (
                  <table className="t-table">
                    <caption>Your entered figures against the hypothetical scenario</caption>
                    <thead><tr><th scope="col">Measure</th><th scope="col">Entered</th><th scope="col">Scenario</th><th scope="col">Change</th></tr></thead>
                    <tbody>
                      <tr><th scope="row">Total cost</th><td>{m(r.totalCost)}</td><td>{m(scenarioResult.totalCost)}</td><td>{change(r.totalCost, scenarioResult.totalCost)}</td></tr>
                      <tr><th scope="row">Price</th><td>{m(r.quotation)}</td><td>{m(scenarioResult.quotation)}</td><td>{change(r.quotation, scenarioResult.quotation)}</td></tr>
                      <tr><th scope="row">Profit</th><td>{m(r.profit)}</td><td>{m(scenarioResult.profit)}</td><td>{change(r.profit, scenarioResult.profit)}</td></tr>
                      <tr><th scope="row">Margin</th><td>{formatPercent(r.marginPct)}</td><td>{formatPercent(scenarioResult.marginPct)}</td><td>{changePts(r.marginPct, scenarioResult.marginPct)}</td></tr>
                    </tbody>
                  </table>
                ) : <p className="t-soft">{scnErrors ? 'Fix the highlighted scenario values to compare.' : 'Choose a preset or enter a change to compare it with your figures.'}</p>}
                {scenarioResult && scenarioResult.profit < 0 && <p className="t-flag warn">In this scenario the project makes a loss.</p>}
              </section>

              <div className="t-actions no-print" role="group" aria-label="Use these results">
                <button type="button" className="btn small" onClick={copy}>Copy results</button>
                <button type="button" className="btn small outline" onClick={download}>Download CSV</button>
                <button type="button" className="btn small outline" onClick={print}>Print or save as PDF</button>
              </div>
            </>
          )}

          <div className="t-actions no-print">
            <button type="button" className="text-link" onClick={reset}>{armed === 'reset' ? 'Click again to clear everything' : 'Reset'}</button>
          </div>

          {base && r && (
            <div className="print-only" aria-hidden="true">
              <h2>Project Pricing &amp; Profitability Planner{form.projectName.trim() ? `: ${form.projectName.trim()}` : ''}</h2>
              <p>Prepared {stamp}. Currency: {currency} (formatting only). Estimate from the costs entered; excludes GST; not company-wide net profit.</p>
              <table><thead><tr><th>Role</th><th>Hours</th><th>Internal cost per hour</th></tr></thead><tbody>
                {base.inputs.roles.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.hours}</td><td>{m(x.hourlyCost)}</td></tr>)}
              </tbody></table>
              <p>Vendors {m(base.inputs.vendorCosts)}; software {m(base.inputs.softwareCosts)}; production {m(base.inputs.productionCosts)}; other {m(base.inputs.otherDirectCosts)}; overheads {m(r.overheads)}; contingency {formatPercent(base.inputs.contingencyPct)}; desired margin {formatPercent(base.inputs.desiredMarginPct)}.</p>
              {scenarioResult && <p>Hypothetical scenario shown above: {describeScenario(parsedScn.scenario).join('; ')}.</p>}
            </div>
          )}

          {everCalculated && <FeedbackPanel toolId={PRICING_TOOL_ID} toolVersion={PRICING_TOOL_VERSION} />}
        </section>
      </div>
    </div>
  )
}
