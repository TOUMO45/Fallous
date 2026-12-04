// Vaccination reminders of a batch: the farmer's own programme (days 7, 14 and
// 21 by default), never a medical protocol. Dates come from the birds' age
// (hatch day = day 1). Opening a reminder or postponing is not vaccinating.
import { dateForDay, addDays } from './dates.js'

export function scheduleView(item, batch, vaccinationOps, live, asOf) {
  const base = dateForDay(batch, item.dayN)
  const date = item.state === 'postponed' && item.postponedTo ? item.postponedTo : base
  const vaccinated = vaccinationOps
    .filter((o) => o.type === 'vaccination' && !o.voided && o.scheduleId === item.id)
    .reduce((s, o) => s + (Number(o.count) || 0), 0)
  const remaining = Math.max(0, (live ?? 0) - vaccinated)
  let status
  if (item.state === 'cancelled') status = 'cancelled'
  else if (vaccinated > 0) status = remaining === 0 ? 'done' : 'partial'
  else if (item.state === 'postponed') status = 'postponed'
  else if (!date) status = 'upcoming'
  else if (batch.receivedDate && base && base < batch.receivedDate) status = 'checkPrior'
  else if (date === asOf) status = 'today'
  else if (date < asOf) status = 'overdue'
  else status = 'upcoming'
  return { id: item.id, dayN: item.dayN, date, baseDate: base, status, vaccinated, remaining, title: item.title, vaccineName: item.vaccineName, notes: item.notes, cancelReason: item.cancelReason }
}

const OPEN = new Set(['upcoming', 'today', 'overdue', 'partial', 'postponed'])

export function vaccineAlerts(batches, schedule, ops, results, asOf) {
  const out = []
  for (const b of batches) {
    if (b.voided || b.archived || b.status === 'closed') continue
    const live = results[b.id]?.live ?? 0
    if (live <= 0) continue
    for (const item of schedule.filter((s) => s.batchId === b.id && !s.voided)) {
      const v = scheduleView(item, b, ops, live, asOf)
      if (!OPEN.has(v.status) || !v.date) continue
      let kind = null
      if (v.date === addDays(asOf, 1)) kind = 'dayBefore'
      else if (v.date === asOf) kind = 'dayOf'
      else if (v.date < asOf) kind = 'overdue'
      if (kind) out.push({ batchId: b.id, scheduleId: item.id, kind, date: v.date, status: v.status, params: { batch: b.name, n: item.dayN, live, remaining: v.remaining } })
    }
  }
  return out
}
