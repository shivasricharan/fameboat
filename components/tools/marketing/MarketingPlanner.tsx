'use client'

import { useMemo, useState } from 'react'
import {
  DEFAULT_CONSERVATIVE, DEFAULT_OPTIMISTIC, EMPTY_MARKETING, EXAMPLE_MARKETING, MARKETING_TOOL_ID, MARKETING_TOOL_VERSION, applyMarketingScenario, calculateMarketing, evaluateMarketing,
  marketingCsv, marketingDrivers, marketingInsights, marketingSummaryText, parseMarketingScenario, type MarketingForm, type MarketingScenarioForm,
} from '@/toolkit/marketing/engine'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '@/toolkit/shared/format'
import ToolFrame from '../ToolFrame'
import { CurrencyField, NumberField, PercentField } from '../fields'
import { InsightList, StackedBar, Stat } from '../results'

const EXAMPLE_JSON = JSON.stringify(EXAMPLE_MARKETING)
const isBlank = (f: MarketingForm) => Object.values(f).every((v) => v.trim() === '')

export default function MarketingPlanner() {
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [form, setForm] = useState<MarketingForm>(EMPTY_MARKETING)
  const [cons, setCons] = useState<MarketingScenarioForm>(DEFAULT_CONSERVATIVE)
  const [opt, setOpt] = useState<MarketingScenarioForm>(DEFAULT_OPTIMISTIC)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const outcome = useMemo(() => evaluateMarketing(form), [form])
  const base = outcome.status === 'ok' ? outcome : null
  const r = base?.result
  const drivers = useMemo(() => (base ? marketingDrivers(base.inputs, base.result) : []), [base])
  const insights = useMemo(() => (base ? marketingInsights(base.inputs, base.result, currency, drivers) : []), [base, currency, drivers])

  const scenarios = useMemo(() => {
    if (!base) return null
    const run = (f: MarketingScenarioForm, prefix: string) => {
      const p = parseMarketingScenario(f, base.inputs, prefix)
      if (!p.values) return { errors: p.errors, inputs: null, result: null }
      const inputs = applyMarketingScenario(base.inputs, p.values)
      return { errors: p.errors, inputs, result: calculateMarketing(inputs) }
    }
    return { cons: run(cons, 'cons'), opt: run(opt, 'opt') }
  }, [base, cons, opt])

  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))
  const errorFor = useMemo(() => {
    const m: Record<string, string> = {}
    if (outcome.status === 'invalid') for (const e of outcome.errors) m[e.field] = e.message
    return (k: string) => (touched[k] ? m[k] : undefined)
  }, [outcome, touched])
  const patch = (p: Partial<MarketingForm>) => setForm((f) => ({ ...f, ...p }))
  const m = (v: number | null, d = 0) => formatMoney(v, currency, d)

  const named = () => {
    const out: { name: string; result: NonNullable<typeof r> }[] = []
    if (scenarios?.cons.result) out.push({ name: 'Conservative', result: scenarios.cons.result })
    if (r) out.push({ name: 'Base', result: r })
    if (scenarios?.opt.result) out.push({ name: 'Optimistic', result: scenarios.opt.result })
    return out
  }

  const scenarioField = (prefix: 'cons' | 'opt', s: MarketingScenarioForm, set: (v: MarketingScenarioForm) => void) => (
    <div className="t-pair">
      <PercentField label="Conversion rate change" value={s.conv} onChange={(v) => set({ ...s, conv: v })} error={scenarios?.[prefix].errors[`${prefix}.conv`]} tip="Relative to your entered rate. −20 means 20% lower, so 10% becomes 8%." />
      <PercentField label="Cost per lead change" value={s.cpl} onChange={(v) => set({ ...s, cpl: v })} error={scenarios?.[prefix].errors[`${prefix}.cpl`]} tip="Relative to your entered cost. 20 means 20% higher." />
      <PercentField label="Order value change" value={s.aov} onChange={(v) => set({ ...s, aov: v })} error={scenarios?.[prefix].errors[`${prefix}.aov`]} tip="Relative to your entered average order value." />
    </div>
  )

  const inputs = (
    <>
      <fieldset>
        <legend>Your goal</legend>
        <CurrencyField label="Target revenue" currency={currency} value={form.targetRevenue} onChange={(v) => patch({ targetRevenue: v })} onBlur={() => touch('targetRevenue')} error={errorFor('targetRevenue')} tip="The revenue you want this campaign to bring in. Excluding GST." />
        <CurrencyField label="Average order value" currency={currency} value={form.avgOrderValue} onChange={(v) => patch({ avgOrderValue: v })} onBlur={() => touch('avgOrderValue')} error={errorFor('avgOrderValue')} tip="What a typical customer spends on one order or transaction." />
        <NumberField label="Campaign duration" optional suffix="months" value={form.durationMonths} onChange={(v) => patch({ durationMonths: v })} onBlur={() => touch('durationMonths')} error={errorFor('durationMonths')} hint="Used to spread the investment over time." />
      </fieldset>
      <fieldset>
        <legend>Your assumptions</legend>
        <PercentField label="Lead-to-customer conversion rate" value={form.conversionRatePct} onChange={(v) => patch({ conversionRatePct: v })} onBlur={() => touch('conversionRatePct')} error={errorFor('conversionRatePct')} tip="Out of 100 leads, how many become paying customers. Use your own history if you have it." />
        <CurrencyField label="Estimated cost per lead" currency={currency} value={form.costPerLead} onChange={(v) => patch({ costPerLead: v })} onBlur={() => touch('costPerLead')} error={errorFor('costPerLead')} tip="What you expect to pay to get one lead. Enter 0 if leads cost nothing." />
        <CurrencyField label="Additional campaign costs" optional currency={currency} value={form.additionalCosts} onChange={(v) => patch({ additionalCosts: v })} onBlur={() => touch('additionalCosts')} error={errorFor('additionalCosts')} hint="Creative, tools, agency fees and anything else beyond paying for leads." />
        <PercentField label="Contribution margin" optional value={form.contributionMarginPct} onChange={(v) => patch({ contributionMarginPct: v })} onBlur={() => touch('contributionMarginPct')} error={errorFor('contributionMarginPct')} tip="What share of each sale is left after the direct cost of delivering it. It is not net profit. Leave blank to skip contribution." />
      </fieldset>
    </>
  )

  const results = (
    <>
      {outcome.status !== 'ok' && (
        <div className="t-empty" role="status">
          {outcome.status === 'incomplete'
            ? <><p><b>Enter your goal and assumptions to see the investment.</b></p><p>{outcome.reason}</p><p className="t-soft">Want to see how it works first? Use “Load an example”.</p></>
            : <><p><b>Some entries need attention.</b></p><ul>{outcome.errors.map((e) => <li key={e.field + e.message}>{e.message}</li>)}</ul></>}
        </div>
      )}
      {base && r && (
        <>
          <div className="t-key" aria-live="polite" aria-atomic="true">
            <p className="t-key-label">Estimated marketing investment</p>
            <p className="t-key-value">{m(r.totalInvestment)}</p>
            <p className="t-key-note">to win {formatNumber(r.customers)} customers from {formatNumber(r.leads)} leads and reach about {m(r.modelledRevenue)} of revenue.</p>
          </div>
          {JSON.stringify(form) === EXAMPLE_JSON && <p className="t-flag">Illustrative example. These are not real figures.</p>}
          <dl className="t-stats">
            <Stat label="Required customers" value={formatNumber(r.customers)} note="Target ÷ order value, rounded up" />
            <Stat label="Required leads" value={formatNumber(r.leads)} note="Customers ÷ conversion rate, rounded up" />
            <Stat label="Acquisition cost per customer" value={m(r.cac)} note="Total investment ÷ customers" />
            <Stat label="Modelled revenue" value={m(r.modelledRevenue)} note="Customers × order value" />
            <Stat label="Contribution after marketing" value={r.contributionAfter === null ? 'Add a margin' : m(r.contributionAfter)} tone={r.contributionAfter !== null && r.contributionAfter < 0 ? 'negative' : undefined} note={r.contributionAfter === null ? 'Needs a contribution margin' : 'Revenue × margin − marketing. Not net profit'} />
            <Stat label="Lead-generation spend" value={m(r.leadSpend)} note="Leads × cost per lead" />
          </dl>

          <h3>Where the investment goes</h3>
          <StackedBar title="Estimated investment" currency={currency} segments={[{ key: 'labour', label: 'Lead generation', value: r.leadSpend }, { key: 'external', label: 'Additional campaign costs', value: base.inputs.additionalCosts }]} />
          <p className="t-total">Total marketing investment: <b>{m(r.totalInvestment)}</b></p>

          {r.perMonth !== null && base.inputs.durationMonths !== null && (
            <>
              <h3>Over {formatNumber(base.inputs.durationMonths, currency, Number.isInteger(base.inputs.durationMonths) ? 0 : 1)} {base.inputs.durationMonths === 1 ? 'month' : 'months'}</h3>
              <dl className="t-stats">
                <Stat label="Per month" value={m(r.perMonth)} note="Spread evenly. Real spend varies" />
                <Stat label="Per week" value={m(r.perWeek)} note="Spread evenly" />
                <Stat label="Leads per month" value={formatNumber(r.leadsPerMonth, currency, 0)} note="At an even pace" />
              </dl>
            </>
          )}

          <h3>What this means</h3>
          <InsightList insights={insights} />

          <h3>Which assumption matters most?</h3>
          <div className="t-scroll">
            <table className="t-table">
              <caption>Effect on the investment if one assumption turns out 10% worse</caption>
              <thead><tr><th scope="col">Assumption</th><th scope="col">If it is</th><th scope="col">Investment</th><th scope="col">Change</th></tr></thead>
              <tbody>{drivers.map((d) => <tr key={d.id}><th scope="row">{d.label}</th><td>{d.adverse}</td><td>{m(d.investment)}</td><td>{d.changePct === null ? 'Not available' : `${d.changePct > 0 ? '+' : d.changePct < 0 ? '−' : ''}${formatPercent(Math.abs(d.changePct))}`}</td></tr>)}</tbody>
            </table>
          </div>

          <section className="t-scenario no-print" aria-labelledby="scn-title">
            <h3 id="scn-title">Conservative, base and optimistic</h3>
            <p className="t-flag">Hypothetical. Your entered figures are never changed.</p>
            <p className="t-hint">The starting values below are illustrative, not industry benchmarks. Change any of them to reflect what you believe.</p>
            <div className="t-cols two">
              <fieldset><legend>Conservative</legend>{scenarioField('cons', cons, setCons)}</fieldset>
              <fieldset><legend>Optimistic</legend>{scenarioField('opt', opt, setOpt)}</fieldset>
            </div>
            <button type="button" className="btn small outline" onClick={() => { setCons(DEFAULT_CONSERVATIVE); setOpt(DEFAULT_OPTIMISTIC) }}>Restore illustrative values</button>
            <div className="t-scroll">
              <table className="t-table">
                <caption>Base figures against the two hypothetical scenarios</caption>
                <thead><tr><th scope="col">Measure</th><th scope="col">Conservative</th><th scope="col">Base</th><th scope="col">Optimistic</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Conversion rate</th><td>{scenarios?.cons.inputs ? formatPercent(scenarios.cons.inputs.conversionRatePct) : '—'}</td><td>{formatPercent(base.inputs.conversionRatePct)}</td><td>{scenarios?.opt.inputs ? formatPercent(scenarios.opt.inputs.conversionRatePct) : '—'}</td></tr>
                  <tr><th scope="row">Cost per lead</th><td>{scenarios?.cons.inputs ? m(scenarios.cons.inputs.costPerLead, 2) : '—'}</td><td>{m(base.inputs.costPerLead, 2)}</td><td>{scenarios?.opt.inputs ? m(scenarios.opt.inputs.costPerLead, 2) : '—'}</td></tr>
                  <tr><th scope="row">Order value</th><td>{scenarios?.cons.inputs ? m(scenarios.cons.inputs.avgOrderValue) : '—'}</td><td>{m(base.inputs.avgOrderValue)}</td><td>{scenarios?.opt.inputs ? m(scenarios.opt.inputs.avgOrderValue) : '—'}</td></tr>
                  <tr className="key-row"><th scope="row">Marketing investment</th><td>{m(scenarios?.cons.result?.totalInvestment ?? null)}</td><td>{m(r.totalInvestment)}</td><td>{m(scenarios?.opt.result?.totalInvestment ?? null)}</td></tr>
                  <tr><th scope="row">Customers</th><td>{scenarios?.cons.result ? formatNumber(scenarios.cons.result.customers) : '—'}</td><td>{formatNumber(r.customers)}</td><td>{scenarios?.opt.result ? formatNumber(scenarios.opt.result.customers) : '—'}</td></tr>
                  <tr><th scope="row">Leads</th><td>{scenarios?.cons.result ? formatNumber(scenarios.cons.result.leads) : '—'}</td><td>{formatNumber(r.leads)}</td><td>{scenarios?.opt.result ? formatNumber(scenarios.opt.result.leads) : '—'}</td></tr>
                  <tr><th scope="row">Cost per customer</th><td>{m(scenarios?.cons.result?.cac ?? null)}</td><td>{m(r.cac)}</td><td>{m(scenarios?.opt.result?.cac ?? null)}</td></tr>
                  <tr><th scope="row">Contribution after marketing</th><td>{r.contributionAfter === null ? '—' : m(scenarios?.cons.result?.contributionAfter ?? null)}</td><td>{r.contributionAfter === null ? 'Add a margin' : m(r.contributionAfter)}</td><td>{r.contributionAfter === null ? '—' : m(scenarios?.opt.result?.contributionAfter ?? null)}</td></tr>
                </tbody>
              </table>
            </div>
            {(scenarios?.cons.result?.contributionAfter ?? 0) < 0 && r.contributionAfter !== null && <p className="t-flag warn">In the conservative scenario marketing costs more than the contribution it earns.</p>}
          </section>
        </>
      )}
    </>
  )

  return (
    <ToolFrame
      title="Marketing Investment Planner" toolId={MARKETING_TOOL_ID} toolVersion={MARKETING_TOOL_VERSION}
      currency={currency} onCurrency={setCurrency} isBlank={isBlank(form)}
      onExample={() => { setForm(EXAMPLE_MARKETING); setCons(DEFAULT_CONSERVATIVE); setOpt(DEFAULT_OPTIMISTIC); setTouched({}) }}
      onReset={() => { setForm(EMPTY_MARKETING); setCons(DEFAULT_CONSERVATIVE); setOpt(DEFAULT_OPTIMISTIC); setTouched({}) }}
      inputsLabel="Goal and assumptions" inputs={inputs} results={results} ok={!!base}
      getSummary={() => (base ? marketingSummaryText(base.inputs, base.result, currency, named().filter((x) => x.name !== 'Base')) : '')}
      getCsv={() => (base ? marketingCsv(base.inputs, base.result, currency, named()) : '')}
      csvName="fameboat-marketing-investment.csv"
      printRecap={base ? <p>Target revenue {m(base.inputs.targetRevenue)}; average order value {m(base.inputs.avgOrderValue)}; conversion {formatPercent(base.inputs.conversionRatePct)}; cost per lead {m(base.inputs.costPerLead, 2)}; additional costs {m(base.inputs.additionalCosts)}; contribution margin {base.inputs.contributionMarginPct === null ? 'not entered' : formatPercent(base.inputs.contributionMarginPct)}.</p> : null}
    />
  )
}
