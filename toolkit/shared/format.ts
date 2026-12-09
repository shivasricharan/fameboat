export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP'

export const CURRENCIES: { code: CurrencyCode; label: string; locale: string; symbol: string }[] = [
  { code: 'INR', label: 'INR (₹)', locale: 'en-IN', symbol: '₹' },
  { code: 'USD', label: 'USD ($)', locale: 'en-US', symbol: '$' },
  { code: 'EUR', label: 'EUR (€)', locale: 'en-IE', symbol: '€' },
  { code: 'GBP', label: 'GBP (£)', locale: 'en-GB', symbol: '£' },
]

const info = (c: CurrencyCode) => CURRENCIES.find((x) => x.code === c) ?? CURRENCIES[0]

/** Formatting only. Choosing another currency never converts a value. */
export function formatMoney(value: number | null | undefined, currency: CurrencyCode = 'INR', decimals = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not available'
  const { locale } = info(currency)
  const rounded = Math.abs(value) < 0.5 * 10 ** -decimals ? 0 : value // avoids "-₹0"
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(rounded)
}

export function formatNumber(value: number | null | undefined, currency: CurrencyCode = 'INR', decimals = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not available'
  return new Intl.NumberFormat(info(currency).locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value)
}

export function formatPercent(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Not available'
  const rounded = Math.abs(value) < 0.5 * 10 ** -decimals ? 0 : value
  return `${rounded.toFixed(decimals)}%`
}

export const currencySymbol = (c: CurrencyCode) => info(c).symbol
