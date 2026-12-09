'use client'

import { formatMoney, formatPercent, type CurrencyCode } from '@/toolkit/shared/format'
import type { Insight } from '@/toolkit/pricing/types'

export function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'negative' }) {
  return (
    <div className={`t-stat${tone === 'negative' ? ' neg' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}{tone === 'negative' && <span className="t-sr"> (a loss)</span>}</dd>
      {note && <p>{note}</p>}
    </div>
  )
}

const TONE_LABEL = { note: 'Note', check: 'Check', warning: 'Warning' } as const
const TONE_MARK = { note: 'i', check: '?', warning: '!' } as const

/** Text label and a different mark per tone, so meaning never depends on colour alone. */
export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="t-insights">
      {insights.map((i) => (
        <li key={i.id} className={`tone-${i.tone}`}>
          <span className="t-mark" aria-hidden="true">{TONE_MARK[i.tone]}</span>
          <div><h4><span className="t-tonelabel">{TONE_LABEL[i.tone]}:</span> {i.title}</h4><p>{i.body}</p></div>
        </li>
      ))}
    </ul>
  )
}

export interface Segment { key: string; label: string; value: number }

/** Simple stacked bar. The legend lists every value, so the chart adds shape but is not the only source. */
export function StackedBar({ segments, currency, title }: { segments: Segment[]; currency: CurrencyCode; title: string }) {
  const parts = segments.filter((s) => s.value > 0)
  const total = parts.reduce((s, p) => s + p.value, 0)
  if (total <= 0) return null
  let x = 0
  const width = 600
  const gap = 2
  const summary = parts.map((p) => `${p.label} ${formatPercent((p.value / total) * 100, 0)}`).join(', ')
  return (
    <figure className="t-chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${width} 44`} role="img" aria-label={`${title}: ${summary}`} preserveAspectRatio="none">
        {parts.map((p, i) => {
          const w = (p.value / total) * width
          const rect = <rect key={p.key} x={x} y={0} width={Math.max(w - (i < parts.length - 1 ? gap : 0), 1)} height={44} className={`seg seg-${p.key}`} />
          x += w
          return rect
        })}
      </svg>
      <ul className="t-legend">
        {parts.map((p) => (
          <li key={p.key}><span className={`dot seg-${p.key}`} aria-hidden="true" />{p.label}: <b>{formatMoney(p.value, currency)}</b> <span className="t-soft">({formatPercent((p.value / total) * 100, 0)})</span></li>
        ))}
      </ul>
    </figure>
  )
}

/** Horizontal bars with the value written beside each, so the numbers never depend on the picture. */
export function BarCompare({ title, items, note }: { title: string; items: { key: string; label: string; value: number | null; text: string; highlight?: boolean }[]; note?: string }) {
  const max = Math.max(...items.map((i) => (i.value !== null && i.value > 0 ? i.value : 0)), 0)
  if (max <= 0) return null
  return (
    <figure className="t-bars">
      <figcaption>{title}</figcaption>
      <ul>
        {items.map((i, n) => (
          <li key={i.key}>
            <span className="t-bar-label">{i.label}</span>
            <span className="t-bar-track" aria-hidden="true"><span className={`t-bar-fill b${n % 3}${i.highlight ? ' hl' : ''}`} style={{ width: `${i.value !== null && i.value > 0 ? Math.max((i.value / max) * 100, 2) : 0}%` }} /></span>
            <b className="t-bar-value">{i.text}</b>
          </li>
        ))}
      </ul>
      {note && <p className="t-hint">{note}</p>}
    </figure>
  )
}
