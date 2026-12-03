// Numbers and dates the same way in Arabic and French: Latin digits (0-9),
// a no-break space between thousands, a comma for decimals, dates as dd/mm/yyyy.
// Algerian farmers read Latin digits in both languages.

const NBSP = /[  ]/g

export function formatNumber(n, lang = 'ar', decimals = 0) {
  if (n == null || Number.isNaN(n)) return ''
  const s = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    numberingSystem: 'latn',
  }).format(n)
  // U+00A0 (not a plain space): it keeps the digit groups in one piece inside
  // Arabic text; a plain space lets the screen reorder them («000 485 1»).
  return s.replace(NBSP, ' ')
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
