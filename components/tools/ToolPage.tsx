import Link from 'next/link'

interface Props {
  title: string
  slug: string
  description: string
  lead: string
  children: React.ReactNode
  formulas: React.ReactNode[]
  example: React.ReactNode
  assumptions: React.ReactNode[]
}

/** Shared layout for a tool page: heading, the calculator, then how it works, limits and privacy in plain words. */
export default function ToolPage({ title, slug, description, lead, children, formulas, example, assumptions }: Props) {
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: title, url: `https://fameboat.com/tools/${slug}`, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', description, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } }
  return (
    <main id="main" className="wrap t-page">
      <nav aria-label="Breadcrumb" className="t-crumb no-print"><Link href="/tools">Tools</Link> <span aria-hidden="true">/</span> <span>{title}</span></nav>
      <header className="t-head">
        <h1>{title}</h1>
        <p className="t-lead">{lead}</p>
      </header>
      {children}
      <section className="t-about no-print" aria-labelledby="how-title">
        <h2 id="how-title">How the calculation works</h2>
        <ol className="t-formulas">{formulas.map((f, i) => <li key={i}>{f}</li>)}</ol>
        <h3>A worked example</h3>
        <p>{example}</p>
        <h3>Assumptions and limits</h3>
        <ul>{assumptions.map((a, i) => <li key={i}>{a}</li>)}<li>Currency selection changes formatting only. Nothing is converted.</li></ul>
        <h3>Privacy</h3>
        <p>The calculation runs in your browser. The figures you enter and the results are not sent to Fameboat or to any other service. See the <Link href="/privacy#tools">privacy page</Link>.</p>
        <p className="t-soft"><Link href="/tools">See all tools</Link>.</p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </main>
  )
}
