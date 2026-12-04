// The batch's own feed plan: the day N it moves to croissance and to finition.
// Nothing is built in (the template starts empty); no plan → no stage, no reminder.
import { dayN, dateForDay, addDays, diffDays } from './dates.js'

const STAGES = [['finition', 'finitionDay'], ['croissance', 'croissanceDay']]
const set = (v) => v != null && v !== '' && Number(v) > 0

export function feedStageOn(batch, iso) {
  const plan = batch?.feedPlan || {}
  if (!set(plan.croissanceDay) && !set(plan.finitionDay)) return null
  const n = dayN(batch, iso)
  if (n == null) return null
  for (const [stage, key] of STAGES) if (set(plan[key]) && n >= Number(plan[key])) return stage
  return 'demarrage'
}

export function feedSwitchReminders(batches, asOf) {
  const out = []
  for (const b of batches) {
    if (b.voided || b.archived || b.status === 'closed') continue
    for (const [stage, key] of [...STAGES].reverse()) {
      const n = b.feedPlan?.[key]
      if (!set(n)) continue
      const date = dateForDay(b, Number(n))
      if (!date) continue
      if (date === asOf) out.push({ batchId: b.id, toStage: stage, dayN: Number(n), date, kind: 'dayOf' })
      else if (date === addDays(asOf, 1)) out.push({ batchId: b.id, toStage: stage, dayN: Number(n), date, kind: 'dayBefore' })
    }
  }
  return out
}

const DAILY = new Set(['mortality', 'feedIssue', 'weight', 'feedLeft'])

// Days from reception to asOf (included) with no daily entry for this batch.
export function missingDays(batch, ops, asOf) {
  if (!batch?.receivedDate || asOf < batch.receivedDate) return []
  const seen = new Set(ops.filter((o) => o.batchId === batch.id && !o.voided && DAILY.has(o.type)).map((o) => o.date))
  const out = []
  const last = batch.status === 'closed' && batch.closing?.date ? batch.closing.date : asOf
  for (let i = 0; i <= diffDays(batch.receivedDate, last); i++) {
    const d = addDays(batch.receivedDate, i)
    if (!seen.has(d)) out.push(d)
  }
  return out
}
