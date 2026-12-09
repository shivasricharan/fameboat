import { MAX_INPUT, isNum, parseNumber } from './math'

export type { Insight } from '../pricing/types'

export interface FieldError { field: string; message: string }

/** What every tool's evaluate function returns. Results exist only when status is 'ok'. */
export type Outcome<I, R> =
  | { status: 'incomplete'; errors: FieldError[]; reason: string }
  | { status: 'invalid'; errors: FieldError[] }
  | { status: 'ok'; inputs: I; result: R; errors: [] }

export interface ReadOpts {
  label: string
  /** Lowest allowed value. */
  min?: number
  /** When true the value must be strictly above min. */
  above?: boolean
  max?: number
  integer?: boolean
}

/**
 * Reads typed text into numbers and collects problems.
 * Blank input is never an error here: it returns null, and the caller decides whether blank is allowed.
 */
export class Reader {
  errors: FieldError[] = []

  num(raw: string, field: string, o: ReadOpts): number | null {
    const n = parseNumber(raw)
    if (n === null) return null
    const fail = (message: string) => { this.errors.push({ field, message }); return null }
    if (!isNum(n)) return fail(`${o.label}: enter a number, for example 2500.`)
    if (Math.abs(n) > MAX_INPUT) return fail(`${o.label} is too large to calculate reliably.`)
    if (o.integer && !Number.isInteger(n)) return fail(`${o.label} must be a whole number.`)
    if (o.min !== undefined) {
      if (o.above ? n <= o.min : n < o.min) {
        if (o.min === 0) return fail(o.above ? `${o.label} must be above zero.` : `${o.label} cannot be negative.`)
        return fail(`${o.label} must be ${o.above ? 'above' : 'at least'} ${o.min}.`)
      }
    }
    if (o.max !== undefined && n > o.max) return fail(`${o.label} cannot be more than ${o.max}.`)
    return n
  }

  add(field: string, message: string) { this.errors.push({ field, message }) }
}

/** True when a text field holds anything other than whitespace. */
export const has = (s: string) => s.trim() !== ''
