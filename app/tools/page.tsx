import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart3, Calculator, Percent, Target, Tv, type LucideIcon } from 'lucide-react'
import { TOOLS, toolPath, type ToolIcon } from '@/toolkit/registry'

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Free, private tools for marketing, media and business decisions. No sign-up. Calculations stay in your browser.',
  alternates: { canonical: '/tools' },
}

const icons: Record<ToolIcon, LucideIcon> = { target: Target, compare: BarChart3, media: Tv, pricing: Calculator, discount: Percent }

export default function ToolsHome() {
  return (
    <main id="main">
      <section className="wrap hero t-hero" aria-labelledby="tools-title">
        <p className="t-kicker">Fameboat Tools <span className="t-pilot">Pilot v1</span></p>
        <h1 id="tools-title">Better tools. Better decisions.</h1>
        <div className="hero-side">
          <p>Practical tools for marketing, media and business professionals. Calculate, compare and understand your options before making your next decision.</p>
          <ul className="t-attrs" aria-label="What to expect">
            <li>Free to use</li><li>No sign-up required</li><li>Private by design</li><li>Built for real-world decisions</li>
          </ul>
        </div>
      </section>

      <section className="wrap t-list" aria-labelledby="tools-list">
        <h2 id="tools-list">Choose a decision</h2>
        <p className="t-evolving">These tools are evolving. Your experience and feedback will help us build better versions.</p>
        <ul className="t-cards">
          {TOOLS.map((t) => {
            const Icon = icons[t.icon]
            const live = t.status === 'live'
            return (
              <li key={t.id} className={`t-card${live ? '' : ' soon'}`}>
                <span className="t-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>
                <h3>{live ? <Link href={toolPath(t.slug)}>{t.name}</Link> : t.name}</h3>
                <p className="t-decision">{t.decision}</p>
                <p>{t.description}</p>
                {live ? <Link className="btn small" href={toolPath(t.slug)} aria-label={`Open ${t.name}`}>Open tool</Link> : <p className="t-soon">In development. Not available yet.</p>}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
