// Pure helpers shared by every tool. No React, no browser APIs.

/** True only for real, finite numbers (rejects NaN, Infinity and non-numbers). */
export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Largest value any input may take. Keeps sums far from overflow and precision loss. */
export const MAX_INPUT = 1e12

/**
 * Round up to a whole number, but treat values within floating-point noise of a
 * whole number as that whole number. Without this, 57 / (57 / 100) evaluates to
 * 100.00000000000001 and a plain Math.ceil reports 101.
 * Genuinely fractional values (100.001, 133.33) still round up.
 */
export function ceilSafe(x: number): number {
  if (!isNum(x)) return NaN
  const nearest = Math.round(x)
  const tolerance = 1e-9 * Math.max(1, Math.abs(x))
  return Math.abs(x - nearest) <= tolerance ? nearest : Math.ceil(x)
}

/** Division that returns null instead of NaN or Infinity. */
export function safeDiv(a: number, b: number): number | null {
  if (!isNum(a) || !isNum(b) || b === 0) return null
  const r = a / b
  return isNum(r) ? r : null
}

/** Percentage points to a decimal: 20 becomes 0.2. */
export const pctToDecimal = (p: number) => p / 100

/**
 * Parse text typed by a person. Accepts "1,00,000", "₹ 50000", "12.5".
 * Returns null for empty input and NaN for text that is not a number.
 */
export function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[₹$€£,\s]/g, '')
  if (cleaned === '') return null
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(cleaned)) return NaN
  const n = Number(cleaned)
  return isNum(n) ? n : NaN
}
