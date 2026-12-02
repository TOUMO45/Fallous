// Dates are 'YYYY-MM-DD' strings on the Algiers calendar; times are 'HH:mm'.
// Day numbering: the hatch day is day 1, so day N falls on hatch + (N − 1).
// The age in completed days is N − 1 (growth references often start at day 0).

const DAY_MS = 86400000
const algiersDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' })
const algiersTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', hour: '2-digit', minute: '2-digit', hour12: false })

export const todayAlgiers = (now = new Date()) => algiersDate.format(now)
export const nowTimeAlgiers = (now = new Date()) => algiersTime.format(now).replace(/^24:/, '00:')

const toUTC = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
const fromUTC = (ms) => new Date(ms).toISOString().slice(0, 10)

export const addDays = (iso, n) => fromUTC(toUTC(iso) + n * DAY_MS)
export const diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY_MS)
export const isISODate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

export function hatchDateOf(batch) {
  if (!batch) return null
  if (isISODate(batch.hatchDate)) return batch.hatchDate
  const age = Number(batch.ageDayAtReception)
  if (isISODate(batch.receivedDate) && Number.isInteger(age) && age >= 1) return addDays(batch.receivedDate, -(age - 1))
  return null
}

export function dayN(batch, iso) {
  const hatch = hatchDateOf(batch)
  if (!hatch || !isISODate(iso)) return null
  return diffDays(hatch, iso) + 1
}

export function dateForDay(batch, n) {
  const hatch = hatchDateOf(batch)
  return hatch ? addDays(hatch, n - 1) : null
}

// `today`: when known, a reception after today is refused (a year typo would
// give negative day numbers and move every reminder).
export function validateBatchDates(batch, today = null) {
  if (!isISODate(batch?.receivedDate)) return 'batch.err.receivedDate'
  if (today && batch.receivedDate > today) return 'batch.err.receivedFuture'
  if (isISODate(batch.hatchDate)) {
    return diffDays(batch.hatchDate, batch.receivedDate) < 0 ? 'batch.err.hatchAfterReception' : null
  }
  const age = Number(batch.ageDayAtReception)
  if (batch.ageDayAtReception == null || batch.ageDayAtReception === '' || !Number.isInteger(age) || age < 1) return 'batch.err.ageNeeded'
  return null
}

export const yesterdayAlgiers = (now = new Date()) => addDays(todayAlgiers(now), -1)
