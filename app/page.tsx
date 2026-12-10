import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { CATEGORIES, TOOLS, toolPath } from '@/toolkit/registry'
import { CONTACT_EMAIL } from '@/lib'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const attrs = ['Free to use', 'No registration', 'No tracking', 'Private by design']

export default function Home() {
  const live = TOOLS.filter((t) => t.status === 'live')
  return (
    <>
      <Header />
      <main id="main">
        <section className="hero wrap">
          <h1>Better tools.<br />Better decisions.</h1>
          <div className="hero-side">
            <p>Practical tools that help marketing, media and business professionals make informed decisions with confidence.</p>
            <ul className="h-attrs" aria-label="What to expect">
              {attrs.map((a) => <li key={a}>{a}</li>)}
            </ul>
            <div className="actions">
              <a className="btn" href="#tools">Explore the tools</a>
            </div>
          </div>
        </section>

        <section className="band wrap h-tools" id="tools" aria-labelledby="tools-title">
          <h2 id="tools-title">Tools for everyday decisions</h2>
          {CATEGORIES.map((c) => (
            <div className="h-group" key={c.id} role="group" aria-labelledby={`g-${c.id}`}>
              <h3 id={`g-${c.id}`}>{c.name}</h3>
              <ul className="h-cards">
                {live.filter((t) => t.category === c.id).map((t) => (
                  <li key={t.id}>
                    <Link className="h-card" href={toolPath(t.slug)}>
                      <span className="h-name">{t.name}</span>
                      <span className="h-decision">{t.decision}</span>
                      <span className="h-open" aria-hidden="true">Open tool</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="h-all"><Link href="/tools">See all tools</Link></p>
        </section>

        <section className="band navy" id="about" aria-labelledby="about-title">
          <div className="wrap h-text">
            <h2 id="about-title">About</h2>
            <div>
              <p>Fameboat builds practical products that help marketing, media and business professionals make better everyday decisions.</p>
              <p>We believe useful technology should simplify complex decisions, make information easier to understand and help people act with greater confidence.</p>
              <p>Our initial tools are part of an ongoing product discovery initiative. We are learning from real-world usage and feedback to develop more useful decision-making products.</p>
            </div>
          </div>
        </section>

        <section className="band wrap h-text" id="feedback" aria-labelledby="feedback-title">
          <h2 id="feedback-title">Help us build what’s next.</h2>
          <div>
            <p>We’re exploring everyday decision-making challenges. Your experience helps us build more useful products.</p>
            <p>Try a tool, then tell us what worked and what would help. Each tool has an optional feedback form after your result. You can also write to us directly.</p>
            <div className="actions">
              <a className="btn" href="#tools">Try a tool</a>
              <a className="text-link" href={`mailto:${CONTACT_EMAIL}?subject=Fameboat%20feedback`}>Email your feedback</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
