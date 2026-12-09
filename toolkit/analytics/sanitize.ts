import { ALLOWED_WIRE_PROPERTIES } from './events'

/**
 * Final gate applied to every event just before it is sent (PostHog before_send).
 * It keeps our allowlisted properties plus the few technical fields PostHog needs,
 * and reduces any page address to origin + path with no query string or fragment.
 */
const TECHNICAL = new Set(['token', 'distinct_id', '$lib', '$lib_version', '$session_id', '$window_id', '$device_id', '$time', '$is_identified', '$process_person_profile', '$lib_rate_limit_remaining_tokens'])

const stripUrl = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined
  try { const u = new URL(v); return `${u.origin}${u.pathname}` } catch { return undefined }
}

export interface CaptureLike { event: string; properties?: Record<string, unknown>; $set?: unknown; $set_once?: unknown; [k: string]: unknown }

export function sanitizeEvent<T extends CaptureLike>(evt: T | null): T | null {
  if (!evt) return null
  const src = evt.properties ?? {}
  const props: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(src)) if (TECHNICAL.has(k) || ALLOWED_WIRE_PROPERTIES.includes(k)) props[k] = v
  const url = stripUrl(src['$current_url'])
  if (url) { props['$current_url'] = url; props['$pathname'] = new URL(url).pathname; props['$host'] = new URL(url).host }
  const ref = stripUrl(src['$referrer'])
  props['$referrer'] = ref ? new URL(ref).origin : '$direct'
  return { ...evt, properties: props, $set: undefined, $set_once: undefined }
}
