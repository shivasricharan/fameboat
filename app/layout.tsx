import type { Metadata, Viewport } from 'next'
// Self-hosted fonts: Poppins echoes the wordmark, Figtree keeps long text easy to read.
import '@fontsource/poppins/600.css'
import '@fontsource-variable/figtree'
import './globals.css'

const title = 'Fameboat | Better tools. Better decisions.'
const description = 'Free, private decision tools for marketing, media and business professionals. No registration. Your figures stay in your browser.'

export const metadata: Metadata = {
  metadataBase: new URL('https://fameboat.com'),
  title: { default: title, template: '%s | Fameboat' },
  description,
  openGraph: { title, description, url: '/', siteName: 'Fameboat', locale: 'en_IN', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Fameboat. Better tools. Better decisions.' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
}

export const viewport: Viewport = { themeColor: '#0E1F3D' }

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': 'https://fameboat.com/#org', name: 'Fameboat', url: 'https://fameboat.com', logo: 'https://fameboat.com/fameboat-logo.png', description: 'Fameboat builds practical products that help marketing, media and business professionals make better everyday decisions.' },
    { '@type': 'WebSite', '@id': 'https://fameboat.com/#site', url: 'https://fameboat.com', name: 'Fameboat', inLanguage: 'en-IN', publisher: { '@id': 'https://fameboat.com/#org' } },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </body>
    </html>
  )
}
