'use client'

import { useMemo, useState } from 'react'
import {
  DISCOUNT_TOOL_ID, DISCOUNT_TOOL_VERSION, EMPTY_DISCOUNT, EXAMPLE_DISCOUNT, discountCsv, discountInsights, discountSummaryText, evaluateDiscount, sensitivityRows, type DiscountForm,
} from '@/toolkit/discount/engine'
import { formatMoney, formatNumber, formatPercent, type CurrencyCode } from '@/toolkit/shared/format'
import { parseNumber } from '@/toolkit/shared/math'
import ToolFrame from '../ToolFrame'
import { CurrencyField, NumberField, PercentField } from '../fields'
import { BarCompare, InsightList, Stat } from '../results'

const EXAMPLE_JSON = JSON.stringify(EXAMPLE_DISCOUNT)
const isBlank = (f: DiscountForm) => Object.values(f).every((v) => v.trim() === '')

export default function DiscountSimulator() {
  const [currency, setCurrency] = useState<CurrencyCode>('INR')
  const [form, setForm] = useState<DiscountForm>(EMPTY_DISCOUNT)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const outcome = useMemo(() => evaluateDiscount(form), [form])
  const base = outcome.status === 'ok' ? outcome : null
  const r = base?.result
  const rows = useMemo(() => (base ? sensitivityRows(base.inputs, base.result) : []), [base])
  const insights = useMemo(() => (base ? discountInsights(base.inputs, base.result, currency) : []), [base, currency])

  const touch = (k: string) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))
  const errorFor = useMemo(() => {
    const m: Record<string, string> = {}
    if (outcome.status === 'invalid') for (const e of outcome.errors) m[e.field] = e.message
    return (k: string) => (touched[k] ? m[k] : undefined)
  }, [outcome, touched])
  const patch = (p: Partial<DiscountForm>) => setForm((f) => ({ ...f, ...p }))
  const m = (v: number | null, d = 0) => formatMoney(v, currency, d)
  const units = (v: number | null) => formatNumber(v, currency, v !== null && Number.isInteger(v) ? 0 : 1)

  const slider = parseNumber(form.discountPct)
  const sliderValue = slider !== null && Number.isFinite(slider) ? Math.min(Math.max(slider, 0), 100) : 0

  const inputs = (
    <>
      <fieldset>
        <legend>Your product</legend>
        <CurrencyField label="Original selling price per unit" currency={currency} value={form.price} onChange={(v) => patch({ price: v })} onBlur={() => touch('price')} error={errorFor('price')} hint="Excluding GST." />
        <CurrencyField label="Variable cost per unit" currency={currency} value={form.variableCost} onChange={(v) => patch({ variableCost: v })} onBlur={() => touch('variableCost')} error={errorFor('variableCost')} tip="What each extra unit costs you: materials, delivery, payment fees, commission. Not rent or salaries. Enter 0 if there is none." />
        <NumberField label="Current sales volume" suffix="units" value={form.volume} onChange={(v) => patch({ volume: v })} onBlur={() => touch('volume')} error={errorFor('volume')} hint="Units sold in the period you are looking at, for example a month." />
      </fieldset>
      <fieldset>
        <legend>The discount</legend>
        <PercentField label="Proposed discount" value={form.discountPct} onChange={(v) => patch({ discountPct: v })} onBlur={() => touch('discountPct')} error={errorFor('discountPct')} />
        <CurrencyField label="Additional promotional costs" optional currency={currency} value={form.promoCosts} onChange={(v) => patch({ promoCosts: v })} onBlur={() => touch('promoCosts')} error={errorFor('promoCosts')} hint="Advertising or set-up costs for the promotion itself." />
      </fieldset>
    </>
  )

  const results = (
    <>
      {outcome.status !== 'ok' && (
        <div className="t-empty" role="status">
          {outcome.status === 'incomplete'
            ? <><p><b>Enter your price, cost, volume and discount.</b></p><p>{outcome.reason}</p><p className="t-soft">Want to see how it works first? Use “Load an example”.</p></>
            : <><p><b>Some entries need attention.</b></p><ul>{outcome.errors.map((e) => <li key={e.field + e.message}>{e.message}</li>)}</ul></>}
        </div>
      )}
      {base && r && (
        <>
          <div className="t-key" aria-live="polite" aria-atomic="true">
            {r.recoverability === 'yes' ? (
              <>
                <p className="t-key-label">To earn the same contribution you must sell</p>
                <p className="t-key-value">{units(r.requiredVolume)} units</p>
                <p className="t-key-note">That is {units(r.additionalVolume)} more than today’s {units(base.inputs.volume)}, an increase of {formatPercent(r.increasePct, 1)}.</p>
              </>
            ) : (
              <>
                <p className="t-key-label">Required sales volume</p>
                <p className="t-key-value">Not possible</p>
                <p className="t-key-note">{r.recoverability === 'no-new-contribution' ? 'After this discount each unit earns nothing or loses money, so selling more cannot recover the contribution you earn today.' : 'Each unit already earns nothing or loses money, so there is no positive contribution to recover.'}</p>
              </>
            )}
          </div>
          {JSON.stringify(form) === EXAMPLE_JSON && <p className="t-flag">Illustrative example. These are not real figures.</p>}

          <dl className="t-stats">
            <Stat label="Original contribution per unit" value={m(r.originalContributionPerUnit, 2)} tone={r.originalContributionPerUnit < 0 ? 'negative' : undefined} note="Price − variable cost" />
            <Stat label="Discounted selling price" value={m(r.discountedPrice, 2)} note={`After ${formatPercent(base.inputs.discountPct)} off`} />
            <Stat label="New contribution per unit" value={m(r.newContributionPerUnit, 2)} tone={r.newContributionPerUnit < 0 ? 'negative' : undefined} note="Discounted price − variable cost" />
            <Stat label="Original total contribution" value={m(r.originalTotalContribution)} tone={r.originalTotalContribution < 0 ? 'negative' : undefined} note="Per unit × current volume" />
            <Stat label="Zero-contribution discount" value={r.zeroContributionDiscountPct === null ? 'Not applicable' : formatPercent(r.zeroContributionDiscountPct)} note="Discount at which each unit earns nothing" />
            <Stat label="Contribution at today’s volume" value={m(r.newTotalAtCurrentVolume)} tone={r.newTotalAtCurrentVolume < 0 ? 'negative' : undefined} note="After this discount and promotion costs" />
          </dl>

          <h3>Contribution, before and after</h3>
          <BarCompare title="Contribution at today’s sales volume" items={[
            { key: 'orig', label: 'Before the discount', value: Math.max(r.originalTotalContribution, 0), text: m(r.originalTotalContribution) },
            { key: 'new', label: 'After, same volume', value: Math.max(r.newTotalAtCurrentVolume, 0), text: m(r.newTotalAtCurrentVolume) },
          ]} note="Negative amounts are shown in the figures but not drawn as bars." />
          {r.requiredVolume !== null && (
            <BarCompare title="Units you need to sell" items={[
              { key: 'cur', label: 'Today', value: base.inputs.volume, text: `${units(base.inputs.volume)} units` },
              { key: 'req', label: 'Required', value: r.requiredVolume, text: `${units(r.requiredVolume)} units`, highlight: true },
            ]} />
          )}

          <section className="t-scenario no-print" aria-labelledby="explore-title">
            <h3 id="explore-title">Explore other discounts</h3>
            <div className="t-slider">
              <label htmlFor="disc-slider">Discount: <output htmlFor="disc-slider">{formatPercent(sliderValue, 0)}</output></label>
              <input id="disc-slider" type="range" min={0} max={100} step={1} value={sliderValue} onChange={(e) => { patch({ discountPct: e.target.value }); touch('discountPct') }} aria-describedby="slider-hint" />
              <p id="slider-hint" className="t-hint">Moves the proposed discount above. Everything on this page updates.</p>
            </div>
          </section>

          <h3>Discount sensitivity</h3>
          <div className="t-scroll">
            <table className="t-table">
              <caption>What each discount level would require, with your price, cost and volume held fixed</caption>
              <thead><tr><th scope="col">Discount</th><th scope="col">Contribution per unit</th><th scope="col">Units needed</th><th scope="col">Sales increase needed</th><th scope="col">Contribution at today’s volume</th></tr></thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.discountPct} className={x.current ? 'key-row' : undefined}>
                    <th scope="row">{formatPercent(x.discountPct, Number.isInteger(x.discountPct) ? 0 : 1)}{x.current && <small>Your discount</small>}</th>
                    <td>{m(x.newContributionPerUnit, 2)}</td>
                    <td>{x.requiredVolume === null ? 'Not possible' : units(x.requiredVolume)}</td>
                    <td>{x.increasePct === null ? 'Not possible' : formatPercent(x.increasePct, 0)}</td>
                    <td>{m(x.totalAtCurrentVolume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="t-compare-note">The table stops at the first discount that leaves nothing per unit. Beyond it, more sales only deepen the loss.</p>

          <h3>What this means</h3>
          <InsightList insights={insights} />
        </>
      )}
    </>
  )

  return (
    <ToolFrame
      title="Discount & Profit Simulator" toolId={DISCOUNT_TOOL_ID} toolVersion={DISCOUNT_TOOL_VERSION}
      currency={currency} onCurrency={setCurrency} isBlank={isBlank(form)}
      onExample={() => { setForm(EXAMPLE_DISCOUNT); setTouched({}) }} onReset={() => { setForm(EMPTY_DISCOUNT); setTouched({}) }}
      inputsLabel="Product and discount" inputs={inputs} results={results} ok={!!base}
      getSummary={() => (base ? discountSummaryText(base.inputs, base.result, currency) : '')}
      getCsv={() => (base ? discountCsv(base.inputs, base.result, currency, rows) : '')}
      csvName="fameboat-discount-simulation.csv"
      printRecap={base ? <p>Selling price {m(base.inputs.price, 2)}; variable cost {m(base.inputs.variableCost, 2)}; volume {units(base.inputs.volume)} units; discount {formatPercent(base.inputs.discountPct)}; promotional costs {m(base.inputs.promoCosts)}. Contribution is price minus variable cost and is not net profit.</p> : null}
    />
  )
}
