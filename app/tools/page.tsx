import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart3, Calculator, Percent, Target, Tv, type LucideIcon } from 'lucide-react'
import { CATEGORIES, TOOLS, toolPath, type ToolIcon } from '@/toolkit/registry'

export const metadata: Metadata = {
  title: 'Tools for marketing, media and business decisions',
  description: 'Free, private decision tools for marketing, media and business professionals. No registration. Your figures stay in your browser.',
  alternates: { canonical: '/tools' },
}

const icons: Record<ToolIcon, LucideIcon> = { target: Target, compare: BarChart3, media: Tv, pricing: Calculator, discount: Percent }

export default function ToolsHome() {
  const live = TOOLS.filter((t) => t.status === 'live')
  return (
    <main id="main">
      <section className="wrap t-intro" aria-labelledby="tools-title">
        <p className="t-kicker">Fameboat Tools <span className="t-pilot">Pilot v1</span></p>
        <h1 id="tools-title" className="t-h1">Choose the decision you’re facing</h1>
        <p className="t-evolving">These tools are evolving. Your experience and feedback will help us build better versions.</p>
      </section>

      <section className="wrap t-list">
        {CATEGORIES.map((c) => (
          <div className="t-group" key={c.id} role="group" aria-labelledby={`c-${c.id}`}>
            <h2 id={`c-${c.id}`}>{c.name}</h2>
            <p className="t-blurb">{c.blurb}</p>
            <ul className="t-cards">
              {live.filter((t) => t.category === c.id).map((t) => {
                const Icon = icons[t.icon]
                return (
                  <li key={t.id} className="t-card">
                    <span className="t-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>
                    <h3><Link href={toolPath(t.slug)}>{t.name}</Link></h3>
                    <p className="t-decision">{t.decision}</p>
                    <p>{t.description}</p>
                    <Link className="btn small" href={toolPath(t.slug)} aria-label={`Open ${t.name}`}>Open tool</Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>
    </main>
  )
}
