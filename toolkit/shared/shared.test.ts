import { describe, expect, it } from 'vitest'
import { ceilSafe, isNum, parseNumber, safeDiv } from './math'
import { csvCell, toCsv } from './csv'
import { formatMoney, formatPercent } from './format'

describe('ceilSafe', () => {
  it('does not round floating-point noise up (57 / (57/100))', () => {
    expect(57 / (57 / 100)).toBeGreaterThan(100) // proves the raw bug exists
    expect(Math.ceil(57 / (57 / 100))).toBe(101)
    expect(ceilSafe(57 / (57 / 100))).toBe(100)
  })
  it('rounds genuinely fractional values up', () => {
    expect(ceilSafe(133.3333333)).toBe(134)
    expect(ceilSafe(100.001)).toBe(101)
    expect(ceilSafe(100.00001)).toBe(101)
    expect(ceilSafe(0.0001)).toBe(1)
    expect(ceilSafe(1e9 + 0.5)).toBe(1e9 + 1)
  })
  it('keeps whole numbers and handles tiny negative noise', () => {
    expect(ceilSafe(100)).toBe(100)
    expect(ceilSafe(99.99999999999999)).toBe(100)
    expect(ceilSafe(0)).toBe(0)
    expect(ceilSafe(-0.5)).toBe(-0)
  })
  it('returns NaN for non-finite input', () => {
    expect(ceilSafe(NaN)).toBeNaN()
    expect(ceilSafe(Infinity)).toBeNaN()
  })
  it('matches the exact result across many percentages', () => {
    for (let customers = 1; customers <= 500; customers++) {
      for (const pct of [1, 2, 3, 5, 7, 10, 12.5, 20, 25, 33, 40, 57, 80, 100]) {
        const exactNeed = (customers * 100) / pct // integer-numerator reference
        expect(ceilSafe(customers / (pct / 100))).toBe(Math.ceil(exactNeed - 1e-9))
      }
    }
  })
})

describe('safeDiv and isNum', () => {
  it('never returns NaN or Infinity', () => {
    expect(safeDiv(1, 0)).toBeNull()
    expect(safeDiv(NaN, 2)).toBeNull()
    expect(safeDiv(Infinity, 2)).toBeNull()
    expect(safeDiv(10, 4)).toBe(2.5)
    expect(isNum(NaN)).toBe(false)
    expect(isNum('1')).toBe(false)
  })
})

describe('parseNumber', () => {
  it('reads typed numbers', () => {
    expect(parseNumber('1,00,000')).toBe(100000)
    expect(parseNumber('₹ 50000')).toBe(50000)
    expect(parseNumber('12.5')).toBe(12.5)
    expect(parseNumber('.5')).toBe(0.5)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('  ')).toBeNull()
  })
  it('flags text and malformed numbers as NaN', () => {
    for (const bad of ['abc', '1e5', '1.2.3', '--4', '12abc', 'Infinity']) expect(parseNumber(bad)).toBeNaN()
  })
  it('keeps negatives so validation can report them', () => {
    expect(parseNumber('-5')).toBe(-5)
  })
})

describe('csv formula protection', () => {
  it('prefixes text that could run as a formula', () => {
    for (const bad of ['=SUM(A1)', '+1', '-1+2', '@cmd', '\tx', '\rx']) expect(csvCell(bad).replace(/^"/, '')).toMatch(/^'/)
  })
  it('leaves safe text and real numbers alone', () => {
    expect(csvCell('Designer')).toBe('Designer')
    expect(csvCell(-5000)).toBe('-5000')
    expect(csvCell(null)).toBe('')
    expect(csvCell(NaN)).toBe('')
  })
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(toCsv([['a', 1], ['b', 2]])).toBe('a,1\r\nb,2')
  })
})

describe('formatting', () => {
  it('uses Indian grouping for INR', () => {
    expect(formatMoney(100000)).toBe('₹1,00,000')
    expect(formatMoney(12345678)).toBe('₹1,23,45,678')
  })
  it('only changes formatting for other currencies', () => {
    expect(formatMoney(100000, 'USD')).toBe('$100,000')
    expect(formatMoney(100000, 'GBP')).toBe('£100,000')
  })
  it('never prints NaN or negative zero', () => {
    expect(formatMoney(NaN)).toBe('Not available')
    expect(formatMoney(null)).toBe('Not available')
    expect(formatMoney(-0.2)).toBe('₹0')
    expect(formatPercent(Infinity)).toBe('Not available')
    expect(formatPercent(-0.01)).toBe('0.0%')
  })
})

describe('csv number rounding', () => {
  it('rounds to 2 decimals in the file', () => {
    expect(csvCell(463466.6666666667)).toBe('463466.67')
    expect(csvCell(25.000000000000007)).toBe('25')
  })
})
