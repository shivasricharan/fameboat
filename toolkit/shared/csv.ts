/**
 * CSV helpers. Text that begins with = + - @ (or a tab / carriage return) can be
 * run as a formula by Excel and Google Sheets, so it is prefixed with a quote.
 * Only strings are guarded: numbers we generate stay real numbers.
 */
export type Cell = string | number | null

const FORMULA_START = /^[=+\-@\t\r]/

export function csvCell(cell: Cell): string {
  if (cell === null) return ''
  // Rounded to 2 decimals for the file only; calculations are never rounded.
  if (typeof cell === 'number') return Number.isFinite(cell) ? String(Math.round(cell * 100) / 100) : ''
  const guarded = FORMULA_START.test(cell) ? `'${cell}` : cell
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

export const toCsv = (rows: Cell[][]): string => rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
