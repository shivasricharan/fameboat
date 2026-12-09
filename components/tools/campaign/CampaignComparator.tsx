'use client'

import { Fragment, useMemo, useRef, useState } from 'react'
import {
  CAMPAIGN_TOOL_ID, CAMPAIGN_TOOL_VERSION, EMPTY_CAMPAIGNS, EXAMPLE_CAMPAIGNS, MAX_CAMPAIGNS, METRICS, OBJECTIVES, OBJECTIVE_METRICS, bestIndex, campaignCsv, campaignInsights, campaignLabel,
  campaignSummaryText, emptyCampaign, evaluateCampaigns, formatMetric, objectiveLabel, type CampaignForm, type CampaignFormItem, type ObjectiveValue,
} from '@/toolkit/campaign/engine'
import type { CurrencyCode } from '@/toolkit/shared/format'
import ToolFrame from '../ToolFrame'
import { CurrencyField, NumberField, PercentField, SelectField, TextField } from '../fields'
import { BarCompare, InsightList } from '../results'

const EXAMPLE_JSON = JSON.stringify(EXAMPLE_CAMPAIGNS)
const isBlank = (f: CampaignForm) => f.campaigns.every((c) => Object.entries(c).every(([k, v]) => k === 'id' || v === ''))

export default function CampaignComparator() {
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [form, setForm] = useState<CampaignForm>(EMPTY_CAMPAIGNS)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const nextId = useRef(2)

  const outcome = useMemo(() => evaluateCampaigns(form), [form])
  const base = outcome.status === 'ok' ? outcome.result : null
  const insights = useMemo(() => (base ? campaignInsights(base, currency) : []), [base, currency])
  const keys = base ? OBJECTIVE_METRICS[base.primary] : []

  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))
  const errorFor = useMemo(() => {
    const m: Record<string, string> = {}
    if (outcome.status === 'invalid') for (const e of outcome.errors) m[e.field] = e.message
    return (k: string) => (touched[k] ? m[k] : undefined)
  }, [outcome, touched])
  const patch = (id: string, p: Partial<CampaignFormItem>) => setForm((f) => ({ ...f, campaigns: f.campaigns.map((c) => (c.id === id ? { ...c, ...p } : c)) }))
  const add = () => setForm((f) => (f.campaigns.length >= MAX_CAMPAIGNS ? f : { ...f, campaigns: [...f.campaigns, emptyCampaign(`c${nextId.current++}`)] }))
  const remove = (id: string) => setForm((f) => (f.campaigns.length <= 2 ? f : { ...f, campaigns: f.campaigns.filter((c) => c.id !== id) }))

  const field = (c: CampaignFormItem, k: keyof CampaignFormItem) => ({ value: c[k], onChange: (v: string) => patch(c.id, { [k]: v }), onBlur: () => touch(`${c.id}.${k}`), error: errorFor(`${c.id}.${k}`) })

  const inputs = (
    <>
      <fieldset>
        <legend>What are you comparing them for?</legend>
        <SelectField label="Primary objective" value={form.primary} onChange={(v) => setForm((f) => ({ ...f, primary: v as ObjectiveValue }))} options={OBJECTIVES} placeholder="Choose one" />
        <p className="t-hint">This decides which metrics are highlighted. It does not rank the campaigns overall. Leave any field blank if you do not have it; only metrics your figures support are shown.</p>
      </fieldset>
      <div className={`t-cols${form.campaigns.length === 2 ? ' two' : ''}`}>
        {form.campaigns.map((c, i) => (
          <fieldset key={c.id} className="t-camp">
            <legend>{campaignLabel(c.name, i)}</legend>
            <TextField label="Campaign name" optional value={c.name} onChange={(v) => patch(c.id, { name: v })} placeholder={`Campaign ${String.fromCharCode(65 + i)}`} maxLength={60} />
            <SelectField label="Campaign objective" optional value={c.objective} onChange={(v) => patch(c.id, { objective: v })} options={OBJECTIVES} />
            <NumberField label="Duration" optional suffix="days" {...field(c, 'durationDays')} />
            <CurrencyField label="Media spend" currency={currency} {...field(c, 'mediaSpend')} tip="What you paid the platform or publisher. Required to compare." />
            <CurrencyField label="Additional costs" optional currency={currency} {...field(c, 'additionalCosts')} hint="Creative, tools, fees." />
            <NumberField label="Impressions" optional {...field(c, 'impressions')} />
            <NumberField label="Clicks" optional {...field(c, 'clicks')} />
            <NumberField label="Leads" optional {...field(c, 'leads')} />
            <NumberField label="Conversions" optional {...field(c, 'conversions')} />
            <CurrencyField label="Attributed revenue" optional currency={currency} {...field(c, 'revenue')} tip="Revenue the platform or your analytics credits to this campaign. Not necessarily extra revenue." />
            <PercentField label="Contribution margin" optional {...field(c, 'marginPct')} tip="Share of each sale left after direct costs. Needed for contribution and ROI." />
            <details className="t-explain">
              <summary>Measurement details (optional)</summary>
              <TextField label="Attribution window" optional value={c.attributionWindow} onChange={(v) => patch(c.id, { attributionWindow: v })} placeholder="e.g. 30 days" maxLength={60} />
              <TextField label="Conversion definition" optional value={c.conversionDefinition} onChange={(v) => patch(c.id, { conversionDefinition: v })} placeholder="e.g. Paid order" maxLength={80} />
              <p className="t-hint">Used to warn you if the campaigns measure results differently.</p>
            </details>
            {form.campaigns.length > 2 && <button type="button" className="text-link" onClick={() => remove(c.id)} aria-label={`Remove ${campaignLabel(c.name, i)}`}>Remove this campaign</button>}
          </fieldset>
        ))}
      </div>
      {form.campaigns.length < MAX_CAMPAIGNS && <button type="button" className="btn small outline" onClick={add}>Add a third campaign</button>}
    </>
  )

  const statements = base
    ? keys.flatMap((k) => {
        const def = METRICS.find((d) => d.key === k)
        const bi = bestIndex(k, base.campaigns)
        if (!def || bi === null) return []
        const others = base.campaigns.filter((_, i) => i !== bi)
        return [`${def.label}: ${base.campaigns[bi].inputs.name} is ${def.better === 'lower' ? 'lowest' : 'highest'} at ${formatMetric(def.kind, base.campaigns[bi].metrics[k] as number | null, currency)}, against ${others.map((o) => `${o.inputs.name} at ${formatMetric(def.kind, o.metrics[k] as number | null, currency)}`).join(' and ')}.`]
      })
    : []

  const barKey = base ? keys.find((k) => base.campaigns.filter((c) => c.metrics[k] !== null).length >= 2) : undefined
  const barDef = barKey ? METRICS.find((d) => d.key === barKey) : undefined
  const barBest = base && barKey ? bestIndex(barKey, base.campaigns) : null

  const groups = METRICS.reduce<string[]>((acc, d) => (acc.includes(d.group) ? acc : [...acc, d.group]), [])

  const results = (
    <>
      {outcome.status !== 'ok' && (
        <div className="t-empty" role="status">
          {outcome.status === 'incomplete'
            ? <><p><b>Enter figures for at least two campaigns.</b></p><p>{outcome.reason}</p><p className="t-soft">Media spend is required for each campaign. Everything else is optional. Use “Load an example” to see how it works.</p></>
            : <><p><b>Some entries need attention.</b></p><ul>{outcome.errors.map((e) => <li key={e.field + e.message}>{e.message}</li>)}</ul></>}
        </div>
      )}
      {base && (
        <>
          <div className="t-key" aria-live="polite" aria-atomic="true">
            <p className="t-key-label">Comparing {base.campaigns.length} campaigns on</p>
            <p className="t-key-value">{objectiveLabel(base.primary)}</p>
            <p className="t-key-note">No overall winner is declared. Highlights show relative position on the figures you entered, not which campaign is better.</p>
          </div>
          {JSON.stringify(form) === EXAMPLE_JSON && <p className="t-flag">Illustrative example. These are not real figures.</p>}

          <h3>Against {objectiveLabel(base.primary).toLowerCase()}</h3>
          {statements.length > 0
            ? <ul className="t-statements">{statements.map((s) => <li key={s}>{s}</li>)}</ul>
            : <p className="t-soft">The figures entered do not allow a comparison on {objectiveLabel(base.primary).toLowerCase()} yet. The full table below shows what is available.</p>}
          {barDef && barKey && (
            <BarCompare title={`${barDef.label}: ${barDef.basis.toLowerCase()}`} items={base.campaigns.map((c, i) => ({ key: c.inputs.id, label: c.inputs.name, value: c.metrics[barKey] as number | null, text: formatMetric(barDef.kind, c.metrics[barKey] as number | null, currency), highlight: barBest === i }))} />
          )}

          <h3>Side by side</h3>
          <div className="t-scroll">
            <table className="t-table">
              <caption>Every metric your figures support, with the cost basis of each</caption>
              <thead><tr><th scope="col">Metric</th>{base.campaigns.map((c) => <th scope="col" key={c.inputs.id}>{c.inputs.name}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">Objective entered</th>{base.campaigns.map((c) => <td key={c.inputs.id}>{c.inputs.objective ? objectiveLabel(c.inputs.objective) : 'Not stated'}</td>)}</tr>
                <tr><th scope="row">Duration</th>{base.campaigns.map((c) => <td key={c.inputs.id}>{c.inputs.durationDays === null ? 'Not stated' : `${c.inputs.durationDays} days`}</td>)}</tr>
                {groups.map((g) => {
                  const defs = METRICS.filter((d) => d.group === g && base.campaigns.some((c) => c.metrics[d.key] !== null))
                  if (defs.length === 0) return null
                  return (
                    <Fragment key={g}>
                      <tr className="grp"><th colSpan={base.campaigns.length + 1} scope="colgroup">{g}</th></tr>
                      {defs.map((d) => {
                        const primary = keys.includes(d.key)
                        const bi = primary ? bestIndex(d.key, base.campaigns) : null
                        return (
                          <tr key={d.key}>
                            <th scope="row">{d.label}<small>{d.basis}{primary ? '. Used for this objective' : ''}</small></th>
                            {base.campaigns.map((c, i) => (
                              <td key={c.inputs.id} className={bi === i ? 'best' : undefined}>
                                {formatMetric(d.kind, c.metrics[d.key] as number | null, currency)}
                                {bi === i && <span className="tag">{d.better === 'lower' ? 'Lowest here' : 'Highest here'}</span>}
                              </td>
                            ))}
                          </tr>
                        )
                      })}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="t-compare-note">Each metric shows its cost basis. Revenue is not profit: contribution and ROI use the margin you entered. Missing figures are left out rather than guessed.</p>

          <h3>What this means</h3>
          <InsightList insights={insights} />
        </>
      )}
    </>
  )

  return (
    <ToolFrame
      stack title="Campaign Performance Comparator" toolId={CAMPAIGN_TOOL_ID} toolVersion={CAMPAIGN_TOOL_VERSION}
      currency={currency} onCurrency={setCurrency} isBlank={isBlank(form)}
      onExample={() => { setForm(EXAMPLE_CAMPAIGNS); setTouched({}) }} onReset={() => { setForm(EMPTY_CAMPAIGNS); setTouched({}) }}
      inputsLabel="Campaign figures" inputs={inputs} results={results} ok={!!base}
      getSummary={() => (base ? campaignSummaryText(base, currency) : '')} getCsv={() => (base ? campaignCsv(base, currency) : '')} csvName="fameboat-campaign-comparison.csv"
    />
  )
}
