// Numbers and dates the same way in Arabic and French: Latin digits (0-9),
// a space between thousands, a comma for decimals, dates as dd/mm/yyyy.
// Algerian farmers read Latin digits in both languages.

const NBSP = /[  ]/g

export function formatNumber(n, lang = 'ar', decimals = 0) {
  if (n == null || Number.isNaN(n)) return ''
  const s = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    numberingSystem: 'latn',
  }).format(n)
  return s.replace(NBSP, ' ')
}

export function formatDate(iso, lang = 'ar') {
  if (!iso) return ''
  const [y, m, d] = String(iso).slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

export function formatDateTime(isoDateTime, lang = 'ar') {
  if (!isoDateTime) return ''
  const [date, time = ''] = String(isoDateTime).split('T')
  return time ? `${formatDate(date, lang)} ${time.slice(0, 5)}` : formatDate(date, lang)
}
