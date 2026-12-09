import type { Metadata } from 'next'
import Link from 'next/link'
import PricingCalculator from '@/components/tools/pricing/PricingCalculator'
import { calculatePricing } from '@/toolkit/pricing/engine'
import { formatMoney, formatPercent } from '@/toolkit/shared/format'
import type { PricingInputs } from '@/toolkit/pricing/types'

const title = 'Project Pricing & Profitability Planner'
const description = 'Work out what to charge for a project. Enter team hours, costs, overheads and contingency to see the quotation needed for your desired margin, then test scope and discount changes. Free, no sign-up.'

export const metadata: Metadata = { title, description, alternates: { canonical: '/tools/project-pricing-profitability-planner' }, openGraph: { title: `${title} | Fameboat`, description, url: '/tools/project-pricing-profitability-planner' } }

// The worked example is computed with the same engine as the calculator, so the page cannot drift from the maths.
const example: PricingInputs = { roles: [{ id: 'a', name: 'Team', hours: 100, hourlyCost: 800 }], vendorCosts: 0, softwareCosts: 0, productionCosts: 0, otherDirectCosts: 0, allocatedOverheads: 0, overheadsInHourlyCost: false, contingencyPct: 0, desiredMarginPct: 20, proposedQuotation: null }
const demo = calculatePricing(example)
const m = (v: number) => formatMoney(v, 'INR')

const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: title, url: 'https://fameboat.com/tools/project-pricing-profitability-planner', applicationCategory: 'BusinessApplication', operatingSystem: 'Any', description, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } }

export default function PricingPlannerPage() {
  return (
    <main id="main" className="wrap t-page">
      <nav aria-label="Breadcrumb" className="t-crumb no-print"><Link href="/tools">Tools</Link> <span aria-hidden="true">/</span> <span>{title}</span></nav>
      <header className="t-head">
        <h1>{title}</h1>
        <p className="t-lead">Work out what to charge for a project to reach the profit you want. Enter your team’s hours and your costs, and see the quotation you need, your estimated margin, and what happens if scope or price changes.</p>
      </header>

      <PricingCalculator />

      <section className="t-about no-print" aria-labelledby="how-title">
        <h2 id="how-title">How the calculation works</h2>
        <ol className="t-formulas">
          <li><b>Labour cost</b> = for each role, hours × internal hourly cost, added together.</li>
          <li><b>Direct cost</b> = labour + vendors + software + production + other direct costs.</li>
          <li><b>Base cost</b> = direct cost + allocated overheads (ignored if your hourly costs already include overheads).</li>
          <li><b>Total estimated cost</b> = base cost + contingency, where contingency = base cost × contingency %.</li>
          <li><b>Required quotation</b> = total estimated cost ÷ (1 − desired margin).</li>
          <li><b>Estimated profit</b> = quotation − total estimated cost. <b>Margin</b> = profit ÷ quotation. <b>Markup</b> = profit ÷ cost.</li>
          <li><b>Effective billing rate</b> = quotation ÷ total hours.</li>
        </ol>
        <h3>A worked example</h3>
        <p>A project with {demo.totalHours} hours at {m(800)} an hour and no other costs has an estimated cost of {m(demo.totalCost)}. To earn a {formatPercent(20, 0)} margin you would quote {m(demo.requiredQuotation)}. At that price the profit is {m(demo.profit)}, which is a {formatPercent(demo.marginPct, 0)} margin but a {formatPercent(demo.markupPct, 0)} markup on cost. That is why margin and markup should not be mixed up: a 25% markup is only a 20% margin.</p>
        <h3>Assumptions and limits</h3>
        <ul>
          <li>Results are estimates from the numbers you enter. They are not guaranteed project costs and not company-wide net profit.</li>
          <li>GST and other pass-through taxes are not included. Enter amounts excluding GST.</li>
          <li>Internal hourly cost means what an hour of a person costs your business, not what you bill the client.</li>
          <li>Scenario presets are illustrative starting points, not industry benchmarks.</li>
          <li>Currency selection changes formatting only. Nothing is converted.</li>
        </ul>
        <h3>Privacy</h3>
        <p>The calculation runs in your browser. The figures you enter and the results are not sent to Fameboat or to any other service. See the <Link href="/privacy#tools">privacy page</Link>.</p>
        <p className="t-soft">More tools are in development. <Link href="/tools">See all tools</Link>.</p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </main>
  )
}
