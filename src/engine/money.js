// Money is kept as whole centimes (1 DA = 100 centimes) in stored records.
// Inside calculations values may carry fractions of a centime (an average cost
// per bird); they are rounded only when shown (formatDZD).
import { formatNumber } from '../i18n/format.js'

export const toC = (dinars) => Math.round(Number(dinars) * 100)
export const fromC = (c) => c / 100
export const mulC = (c, qty) => c * qty

const ARABIC = /[٠-٩]/g
const PERSIAN = /[۰-۹]/g

export function normalizeDigits(s) {
  return String(s ?? '')
    .replace(ARABIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ',') // Arabic decimal separator
    .replace(/٬/g, ' ') // Arabic thousands separator
}

// What a person typed → a number, or null. Accepts «٣٥٠٠», «3 500», «3.500,00»,
// «315,79», «315.79», «1,250.5». Negative and text are refused.
// `money`: a single «.» or «,» followed by exactly three digits is a thousands
// mark («3.500», «250.000» DA), since centimes have two digits. Not for
// weights, where «1.250» kg is 1,25.
export function parseAmountInput(input, { money = false } = {}) {
  let s = normalizeDigits(input).replace(/[\s  ]/g, '').replace(/(دج|da|dzd)$/i, '')
  if (!s || !/^[\d.,]+$/.test(s)) return null
  if (money && /^[1-9]\d{0,2}[.,]\d{3}$/.test(s)) return Number(s.replace(/[.,]/, ''))
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? ',' : '.'
    const thousands = decimal === ',' ? '.' : ','
    s = s.split(thousands).join('').replace(decimal, '.')
  } else if (lastComma >= 0) {
    s = (s.match(/,/g).length > 1) ? s.split(',').join('') : s.replace(',', '.')
  } else if (lastDot >= 0 && s.match(/\./g).length > 1) {
    s = s.split('.').join('')
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  return Number(s)
}

export function formatDZD(c, { lang = 'ar', decimals = 0 } = {}) {
  if (c == null || Number.isNaN(c)) return '—'
  const unit = lang === 'ar' ? 'دج' : 'DA'
  return `${formatNumber(fromC(c), lang, decimals)} ${unit}`
}

// Split a bill between batches. Lines give either `pct` or `amountC`.
// Percent lines are rounded to whole centimes and the rounding remainder goes
// to the last percent line, so the parts always add up to `totalC` exactly.
export function splitAllocation(totalC, parts) {
  const out = parts.map((p) => ({
    key: p.key,
    amountC: p.amountC != null ? Math.round(p.amountC) : Math.round((totalC * (p.pct || 0)) / 100),
  }))
  const pctLines = parts.map((p, i) => (p.amountC == null ? i : -1)).filter((i) => i >= 0)
  if (pctLines.length) {
    const diff = totalC - out.reduce((s, p) => s + p.amountC, 0)
    out[pctLines[pctLines.length - 1]].amountC += diff
  }
  return out
}

export const sumC = (list, pick = (x) => x) => list.reduce((s, x) => s + (pick(x) || 0), 0)
