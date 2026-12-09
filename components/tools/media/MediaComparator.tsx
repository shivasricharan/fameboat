'use client'

import { Fragment, useMemo, useRef, useState } from 'react'
import {
  CHANNELS, EMPTY_MEDIA, EXAMPLE_MEDIA, MAX_PROPOSALS, MEDIA_METRICS, MEDIA_TOOL_ID, MEDIA_TOOL_VERSION, OBJECTIVES, SOURCES, bestComparable, channelLabel, emptyProposal, evaluateMedia,
  formatMediaMetric, mediaCsv, mediaInsights, mediaSummaryText, objectiveLabel, proposalLabel, sourceLabel, type MediaForm, type MediaFormItem,
} from '@/toolkit/media/engine'
import { formatMoney, type CurrencyCode } from '@/toolkit/shared/format'
import ToolFrame from '../ToolFrame'
import { CurrencyField, NumberField, SelectField, TextField } from '../fields'
import { BarCompare, InsightList } from '../results'

const EXAMPLE_JSON = JSON.stringify(EXAMPLE_MEDIA)
const isBlank = (f: MediaForm) => f.proposals.every((c) => Object.entries(c).every(([k, v]) => k === 'id' || v === ''))
const GROUPS = MEDIA_METRICS.reduce<string[]>((acc, d) => (acc.includes(d.group) ? acc : [...acc, d.group]), [])

export default function MediaComparator() {
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [form, setForm] = useState<MediaForm>(EMPTY_MEDIA)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const nextId = useRef(2)

  const outcome = useMemo(() => evaluateMedia(form), [form])
  const base = outcome.status === 'ok' ? outcome.result : null
  const insights = useMemo(() => (base ? mediaInsights(base, currency) : []), [base, currency])

  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))
  const errorFor = useMemo(() => {
    const m: Record<string, string> = {}
    if (outcome.status === 'invalid') for (const e of outcome.errors) m[e.field] = e.message
    return (k: string) => (touched[k] ? m[k] : undefined)
  }, [outcome, touched])
  const patch = (id: string, p: Partial<MediaFormItem>) => setForm((f) => ({ proposals: f.proposals.map((c) => (c.id === id ? { ...c, ...p } : c)) }))
  const add = () => setForm((f) => (f.proposals.length >= MAX_PROPOSALS ? f : { proposals: [...f.proposals, emptyProposal(`m${nextId.current++}`)] }))
  const remove = (id: string) => setForm((f) => (f.proposals.length <= 2 ? f : { proposals: f.proposals.filter((c) => c.id !== id) }))
  const field = (c: MediaFormItem, k: keyof MediaFormItem) => ({ value: c[k], onChange: (v: string) => patch(c.id, { [k]: v }), onBlur: () => touch(`${c.id}.${k}`), error: errorFor(`${c.id}.${k}`) })

  const inputs = (
    <>
      <p className="t-hint">Enter what each vendor has proposed. Only the total cost is required. Add whatever audience figures you have; metrics that need a missing figure are left out.</p>
      <div className={`t-cols${form.proposals.length === 2 ? ' two' : ''}`}>
        {form.proposals.map((c, i) => (
          <fieldset key={c.id} className="t-camp">
            <legend>{proposalLabel(c.name, i)}</legend>
            <TextField label="Proposal name" optional value={c.name} onChange={(v) => patch(c.id, { name: v })} placeholder={`Proposal ${String.fromCharCode(65 + i)}`} maxLength={60} />
            <SelectField label="Media channel" value={c.channel} onChange={(v) => patch(c.id, { channel: v })} options={CHANNELS} />
            <SelectField label="Campaign objective" optional value={c.objective} onChange={(v) => patch(c.id, { objective: v })} options={OBJECTIVES} />
            <CurrencyField label="Total cost" currency={currency} {...field(c, 'totalCost')} hint="As quoted, excluding GST." />
            <NumberField label="Campaign duration" optional suffix="days" {...field(c, 'durationDays')} />
            <NumberField label="Target audience size" optional {...field(c, 'audienceSize')} tip="How many people you are trying to reach, in the market the proposal covers." />
            <NumberField label="Estimated unique reach" optional {...field(c, 'uniqueReach')} tip="People expected to see the campaign at least once. Not the same as impressions." />
            <NumberField label="Estimated impressions" optional {...field(c, 'impressions')} tip="Total opportunities to see, counting repeat exposure to the same person." />
            <NumberField label="Estimated rating points" optional {...field(c, 'ratingPoints')} tip="As quoted by the vendor, for example TRPs or GRPs. Definitions vary by medium." />
            <NumberField label="Estimated clicks or responses" optional {...field(c, 'responses')} />
            <NumberField label="Placements or deliverables" optional {...field(c, 'placements')} tip="Spots, insertions, sites, posts or videos you would receive." />
            <SelectField label="Where do the figures come from?" optional value={c.source} onChange={(v) => patch(c.id, { source: v })} options={SOURCES} />
            <TextField label="Notes" optional value={c.notes} onChange={(v) => patch(c.id, { notes: v })} placeholder="Placement quality, audience fit, flexibility…" maxLength={300} />
            {form.proposals.length > 2 && <button type="button" className="text-link" onClick={() => remove(c.id)} aria-label={`Remove ${proposalLabel(c.name, i)}`}>Remove this proposal</button>}
          </fieldset>
        ))}
      </div>
      {form.proposals.length < MAX_PROPOSALS && <button type="button" className="btn small outline" onClick={add}>Add a third proposal</button>}
    </>
  )

  const costs = base ? base.proposals.map((p) => p.inputs.totalCost) : []
  const sameChannel = !!base && base.proposals.every((p) => p.inputs.channel !== null && p.inputs.channel === base.proposals[0].inputs.channel)
  const reachItems = base ? base.proposals.map((p) => ({ key: p.inputs.id, label: p.inputs.name, value: p.metrics.uniqueReach, text: p.metrics.uniqueReach === null ? 'Not provided' : formatMediaMetric('int', p.metrics.uniqueReach, currency), highlight: false })) : []

  const results = (
    <>
      {outcome.status !== 'ok' && (
        <div className="t-empty" role="status">
          {outcome.status === 'incomplete'
            ? <><p><b>Enter at least two proposals.</b></p><p>{outcome.reason}</p><p className="t-soft">Total cost is required for each. Use “Load an example” to see how it works.</p></>
            : <><p><b>Some entries need attention.</b></p><ul>{outcome.errors.map((e) => <li key={e.field + e.message}>{e.message}</li>)}</ul></>}
        </div>
      )}
      {base && (
        <>
          <div className="t-key" aria-live="polite" aria-atomic="true">
            <p className="t-key-label">Investment across {base.proposals.length} proposals</p>
            <p className="t-key-value">{formatMoney(Math.min(...costs), currency)} to {formatMoney(Math.max(...costs), currency)}</p>
            <p className="t-key-note">{sameChannel ? `All proposals use ${channelLabel(base.proposals[0].inputs.channel ?? '').toLowerCase()}, so cost efficiency is highlighted where the figures allow.` : 'The proposals use different or unstated channels, so figures are shown for reference and not ranked.'} All audience figures are estimates.</p>
          </div>
          {JSON.stringify(form) === EXAMPLE_JSON && <p className="t-flag">Illustrative example. These are not real figures.</p>}

          <h3>Reach and cost at a glance</h3>
          <BarCompare title="Estimated unique reach (people reached at least once)" items={reachItems} note="Reach is shown per proposal and never added together, because the same people may be reached by more than one." />

          <h3>Side by side</h3>
          <div className="t-scroll">
            <table className="t-table">
              <caption>Every metric your figures support. Estimates, not verified results.</caption>
              <thead><tr><th scope="col">Item</th>{base.proposals.map((p) => <th scope="col" key={p.inputs.id}>{p.inputs.name}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">Channel</th>{base.proposals.map((p) => <td key={p.inputs.id}>{channelLabel(p.inputs.channel ?? '')}</td>)}</tr>
                <tr><th scope="row">Objective</th>{base.proposals.map((p) => <td key={p.inputs.id}>{objectiveLabel(p.inputs.objective)}</td>)}</tr>
                <tr><th scope="row">Source of figures</th>{base.proposals.map((p) => <td key={p.inputs.id}>{sourceLabel(p.inputs.source)}</td>)}</tr>
                {GROUPS.map((g) => {
                  const defs = MEDIA_METRICS.filter((d) => d.group === g && base.proposals.some((p) => p.metrics[d.key] !== null))
                  if (defs.length === 0) return null
                  return (
                    <Fragment key={g}>
                      <tr className="grp"><th colSpan={base.proposals.length + 1} scope="colgroup">{g}</th></tr>
                      {defs.map((d) => {
                        const bi = bestComparable(d.key, base.proposals)
                        return (
                          <tr key={d.key}>
                            <th scope="row">{d.label}<small>{d.basis}</small></th>
                            {base.proposals.map((p, i) => (
                              <td key={p.inputs.id} className={bi === i ? 'best' : undefined}>
                                {formatMediaMetric(d.kind, p.metrics[d.key] as number | null, currency)}
                                {bi === i && <span className="tag">{d.better === 'lower' ? 'Lowest here' : 'Highest here'}</span>}
                              </td>
                            ))}
                          </tr>
                        )
                      })}
                    </Fragment>
                  )
                })}
                {base.proposals.some((p) => p.inputs.notes) && <tr className="key-row"><th scope="row">Your notes</th>{base.proposals.map((p) => <td key={p.inputs.id}>{p.inputs.notes || '—'}</td>)}</tr>}
              </tbody>
            </table>
          </div>
          <p className="t-compare-note">“Lowest here” and “Highest here” appear only when every proposal with that figure uses the same channel. Different channels measure audiences differently.</p>

          <h3>What this means</h3>
          <InsightList insights={insights} />
        </>
      )}
    </>
  )

  return (
    <ToolFrame
      stack title="Media Plan Comparator" toolId={MEDIA_TOOL_ID} toolVersion={MEDIA_TOOL_VERSION}
      currency={currency} onCurrency={setCurrency} isBlank={isBlank(form)}
      onExample={() => { setForm(EXAMPLE_MEDIA); setTouched({}) }} onReset={() => { setForm(EMPTY_MEDIA); setTouched({}) }}
      inputsLabel="Media proposals" inputs={inputs} results={results} ok={!!base}
      getSummary={() => (base ? mediaSummaryText(base, currency) : '')} getCsv={() => (base ? mediaCsv(base, currency) : '')} csvName="fameboat-media-plan-comparison.csv"
    />
  )
}
