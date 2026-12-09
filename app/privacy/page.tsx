import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { CONTACT_EMAIL } from '@/lib'

export const metadata: Metadata = { title: 'Privacy', description: 'How Fameboat handles information shared through this website.', alternates: { canonical: '/privacy' } }

export default function Privacy() {
  return (
    <>
      <Header />
      <main id="main" className="wrap prose">
        <h1>Privacy</h1>
        <h2>What we collect</h2>
        <p>When you send an enquiry, we receive your name, business name, email address, your question, and your phone number and website if you choose to add them.</p>
        <h2>How we use it</h2>
        <p>We use it to reply to you, confirm fit and scope, and discuss a possible engagement. We do not sell your information.</p>
        <h2>Who processes it</h2>
        <p>The website is hosted on Netlify. Enquiries are passed to Google Apps Script, which stores them in a Google Sheet and sends an email notification.</p>
        <h2>Proof Lab</h2>
        <p>What you type into the Proof Lab is processed in your browser. It is not sent to us or saved.</p>
        <h2>Tracking</h2>
        <p>This website’s code does not set advertising or analytics cookies and does not use analytics services. The hosting provider may keep standard server logs.</p>
        <h2 id="tools">Fameboat Tools</h2>
        <p><b>Your calculations stay in your browser.</b> The figures you enter and the results you see are not sent to us or to any other service, and they are not saved. Refreshing or closing the page clears them. Copying, CSV download and printing all happen on your device.</p>
        <p><b>Feedback is optional.</b> After a calculation you can choose to send feedback. Nothing is sent unless you press “Send feedback”, and your results never depend on it. We receive only what you choose to submit: your answers to the questions, any text you write, and the name and version of the tool. Please do not type client names, figures or other confidential details in the text box.</p>
        <p>Feedback is sent through this website’s server to Google Apps Script and stored in a Google Sheet that only we can open. Your browser remembers only that you dismissed the feedback prompt, for the current browser session.</p>
        <p>If you tick the box for future product testing and give an email address, the address is stored on a separate sheet from your answers. It is used only to invite you to test, and is not shared. We delete these addresses when pilot testing ends or when you ask, whichever is earlier. Feedback answers, which contain no contact details, may be kept to guide what we build.</p>
        <h2>Your choices</h2>
        <p>To see, correct or delete what you have sent, including feedback or a testing email address, email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        <p>Last updated: 9 December 2026.</p>
      </main>
      <Footer />
    </>
  )
}
