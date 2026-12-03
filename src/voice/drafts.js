// A reviewed voice draft → the records to save, built by the SAME builders as
// the forms (so totals and checks are identical). The draft id is the record
// id: confirming twice, or retrying after a lost connection, writes the same
// documents again instead of new ones.
import {
  buildBatch, buildFeedPurchase, buildFeedMove, buildMortality, buildWeight, buildVaccination,
  buildSale, buildPayment, buildExpense,
} from '../data/records.js'

// env: { settings, liveOf(batchId) → number, dueOf(debtId) → centimes|null, nextNumber, defaultName(n) }
export function draftToWrites(d, env) {
  const f = d.fields || {}
  const live = d.batchId ? env.liveOf(d.batchId) : null
  switch (d.kind) {
    case 'batch':
      return buildBatch({ ...f, id: d.id, receivedDate: d.date, number: f.number ?? env.nextNumber, name: f.name || env.defaultName?.(f.number ?? env.nextNumber) }, env.settings)
    case 'feedPurchase': {
      // bought in cash unless «كريدي» was said
      const paidNow = f.paidNow ?? (f.bagPrice != null && f.bags ? f.bagPrice * f.bags : undefined)
      return buildFeedPurchase({ ...f, paidNow, id: d.id, date: d.date, bagKg: f.bagKg || env.settings.bagKgDefault || 50 })
    }
    case 'feedIssue':
      return buildFeedMove({ kind: 'feedIssue', id: d.id, batchId: d.batchId, feedType: f.feedType, kg: f.kg, bags: f.bags, bagKg: env.settings.bagKgDefault || 50, date: d.date })
    case 'mortality': {
      if (!d.parts?.length) return buildMortality({ ...f, id: d.id, batchId: d.batchId, date: d.date, live, linkId: d.linkId })
      // «5 فالليل و3 فالنهار»: one record per part, linked, the same ids on a retry
      let left = live
      return d.parts.flatMap((part, i) => {
        const w = buildMortality({ ...part, id: `${d.id}-${i}`, batchId: d.batchId, date: d.date, live: left, linkId: d.id })
        left -= part.count
        return w
      })
    }
    case 'weight':
      return f.avgG != null
        ? buildWeight({ id: d.id, batchId: d.batchId, date: d.date, mode: 'total', sampleCount: 1, totalKg: f.avgG / 1000 })
        : buildWeight({ id: d.id, batchId: d.batchId, date: d.date, mode: 'total', sampleCount: f.sampleCount, totalKg: f.totalKg })
    case 'vaccination':
      return buildVaccination({ ...f, id: d.id, batchId: d.batchId, date: d.date, live })
    case 'sale': {
      // paid in full unless an amount paid or «كريدي» was said
      const total = f.unitPrice != null ? f.unitPrice * (f.kind === 'head' ? (f.count || 0) : (f.weightKg || 0)) : undefined
      const paidNow = f.paidAll ? total : f.paidNow
      return buildSale({ ...f, paidNow, id: d.id, batchId: d.batchId, date: d.date, live })
    }
    case 'payment':
    case 'collection':
      return buildPayment({ id: d.id, againstId: f.againstId, direction: f.direction || (d.kind === 'collection' ? 'in' : 'out'), amount: f.amount, date: d.date, dueC: f.againstId ? env.dueOf(f.againstId) : null })
    case 'expense': {
      const total = f.qty != null && f.unitPrice != null ? f.qty * f.unitPrice : f.total
      const paidNow = f.paidNow ?? (f.paid ? total : undefined)
      return buildExpense({ ...f, paidNow, id: d.id, date: d.date, allocations: d.batchId ? [{ batchId: d.batchId, pct: 100 }] : [] })
    }
    default:
      throw Object.assign(new Error('voice.err.kind'), { key: 'voice.err.kind' })
  }
}

const MONEY_TOTAL = (w) => {
  const m = w.find((x) => x.col === 'money' && x.data.type !== 'payment')
  return m ? (m.data.netC ?? m.data.totalC ?? null) : (w.find((x) => x.data.type === 'payment')?.data.amountC ?? null)
}

export function draftSummary(d, env) {
  try {
    const writes = draftToWrites(d, env)
    return { writes, totalC: MONEY_TOTAL(writes), error: null }
  } catch (err) {
    return { writes: null, totalC: null, error: err.key || 'common.saveFailed', params: err.params }
  }
}

// The farmer switches the amount to its other reading (dinars ↔ centimes),
// or types a field the reader could not hear.
export function applyChoice(d, field, value) {
  const fields = { ...d.fields, [field]: value }
  if (d.money && d.money.field === field) return { ...d, fields, money: { ...d.money, alt: d.fields[field], how: 'chosen', sure: true } }
  return { ...d, fields }
}
