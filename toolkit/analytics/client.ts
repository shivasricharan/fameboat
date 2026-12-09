// Browser-only analytics runtime. Nothing here runs on the server.
// PostHog is loaded ONLY after the visitor accepts, and never on pages outside /tools.
import { buildEventProps, deviceCategory, isEventName, type EventProps } from './events'
import { sanitizeEvent, type CaptureLike } from './sanitize'
import { cleanReferral } from '../feedback/options'

export type Consent = 'granted' | 'denied' | 'unset'
const CONSENT_KEY = 'fb_tools_consent'
const REF_KEY = 'fb_tools_ref'
const CHANGE = 'fb-tools-consent-change'

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com'
const UI_HOST = HOST.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com'

/** True only when a PostHog project key has been supplied at build time. */
export const analyticsConfigured = () => Boolean(KEY)

const safeGet = (s: 'localStorage' | 'sessionStorage', k: string) => { try { return window[s].getItem(k) } catch { return null } }
const safeSet = (s: 'localStorage' | 'sessionStorage', k: string, v: string) => { try { window[s].setItem(k, v) } catch { /* storage blocked: preference lasts only for this page view */ } }

export function getConsent(): Consent {
  if (typeof window === 'undefined') return 'unset'
  const v = safeGet('localStorage', CONSENT_KEY)
  return v === 'granted' || v === 'denied' ? v : 'unset'
}

type PH = typeof import('posthog-js').default
let ph: PH | null = null
let loading: Promise<void> | null = null

async function start() {
  if (ph || loading || !KEY || typeof window === 'undefined') return loading ?? undefined
  loading = import('posthog-js').then(({ default: posthog }) => {
    posthog.init(KEY, {
      api_host: HOST,
      ui_host: UI_HOST,
      persistence: 'localStorage', // no cookies
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      person_profiles: 'identified_only', // we never identify anyone, so no profiles are created
      ip: false,
      save_referrer: false,
      save_campaign_params: false,
      respect_dnt: true,
      before_send: (e) => sanitizeEvent(e as unknown as CaptureLike) as never,
    })
    ph = posthog
  }).catch(() => { ph = null }).finally(() => { loading = null })
  return loading
}

function stop() {
  try { ph?.opt_out_capturing(); ph?.reset() } catch { /* ignore */ }
  try {
    for (const k of Object.keys(window.localStorage)) if (k.startsWith('ph_') || k.startsWith('__ph') || k.startsWith('posthog')) window.localStorage.removeItem(k)
  } catch { /* ignore */ }
  ph = null
}

export function setConsent(value: 'granted' | 'denied') {
  safeSet('localStorage', CONSENT_KEY, value)
  if (value === 'granted') void start(); else stop()
  window.dispatchEvent(new Event(CHANGE))
}

export function onConsentChange(fn: () => void) {
  window.addEventListener(CHANGE, fn)
  return () => window.removeEventListener(CHANGE, fn)
}

/** Call once on tools pages. Resumes analytics for visitors who already accepted. */
export function initAnalytics() { if (getConsent() === 'granted') void start() }

/** Reads ?ref= once and keeps only a known tag. The rest of the query string is never read. */
export function captureReferral(): string | null {
  if (typeof window === 'undefined') return null
  const fromUrl = cleanReferral(new URLSearchParams(window.location.search).get('ref'))
  if (fromUrl) safeSet('sessionStorage', REF_KEY, fromUrl)
  return cleanReferral(safeGet('sessionStorage', REF_KEY))
}
export const currentReferral = () => (typeof window === 'undefined' ? null : cleanReferral(safeGet('sessionStorage', REF_KEY)))

/** Sends one event, only if the visitor consented and analytics is configured. */
export async function track(name: string, props: EventProps = {}) {
  if (typeof window === 'undefined' || !isEventName(name) || getConsent() !== 'granted' || !KEY) return
  if (!ph) await start()
  if (!ph) return
  const wire = buildEventProps({ deviceCategory: deviceCategory(window.innerWidth), referral: currentReferral() ?? undefined, ...props })
  try { ph.capture(name, wire) } catch { /* analytics must never break a tool */ }
}
