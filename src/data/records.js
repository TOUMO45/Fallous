// Builders: a filled form → the list of records to write together
// ([{col, id, data}]). Pure functions, no Firebase. Each builder checks its
// input and throws an Error whose message is a translation key.
// Ids are made on the phone (newId) and double as idempotency keys: sending
// the same form twice writes the same documents, never a copy.
import { toC, splitAllocation, parseAmountInput } from '../engine/money.js'
import { validateBatchDates, dateForDay } from '../engine/dates.js'
import { checkCount } from '../engine/checks.js'
import { saleTotals } from '../engine/debts.js'

export const DEFAULT_SETTINGS = {
  notifyHour: 8,
  mortalityAlertPct: 1,
  unusualFactor: 3,
  saleWeightTolerancePct: 20,
  undoMinutes: 5,
  readinessWindow: [35, 45],
  vaccineTemplate: [{ dayN: 7 }, { dayN: 14 }, { dayN: 21 }],
  feedPlanTemplate: { croissanceDay: null, finitionDay: null },
  feedLowBags: { demarrage: null, croissance: null, finition: null },
  bagKgDefault: 50,
  viewerSeesMoney: false,
  whatsapp: '',
}

// The audit entry of an undo has a fixed id so the rules can require it. A
// sale, a feed purchase and a batch keep one id in two collections, so the
// collection is part of it.
export const undoAuditId = (col, id) => `undo_${col}_${id}`

export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '').slice(0, 20)
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12)
}

export class FormError extends Error {
  constructor(key, params) { super(key); this.key = key; this.params = params }
}
const fail = (key, params) => { throw new FormError(key, params) }

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== ''))
const num = (v) => (v === '' || v == null ? null : Number(v))
const posInt = (v) => Number.isInteger(Number(v)) && Number(v) > 0

// A payment made at the same time as a purchase or a sale.
export function paymentWrite({ id, direction, againstId, amount, date, method }) {
  if (!amount || amount <= 0) return []
  // The payment made with a record gets an id derived from it, so sending the
  // same form again never adds a second payment.
  return [{ col: 'money', id: id || `${againstId}-pay`, data: clean({ type: 'payment', direction, againstId, amountC: toC(amount), date, method }) }]
}

export function buildBatch(form, settings = DEFAULT_SETTINGS) {
  const id = form.id || newId()
  if (!posInt(form.received)) fail('batch.err.received')
  if (!(Number(form.unitPrice) >= 0) || form.unitPrice === '' || form.unitPrice == null) fail('batch.err.unitPrice')
  if (!form.breedId) fail('batch.err.breed')
  const dateErr = validateBatchDates(form, form.today || null)
  if (dateErr) fail(dateErr)

  const received = Number(form.received)
  const batch = clean({
    type: 'batch',
    name: String(form.name || '').trim() || null,
    number: num(form.number),
    breedId: form.breedId,
    breedVersion: form.breedVersion || null,
    breedOtherName: form.breedId === 'other' ? String(form.breedOtherName || '').trim() : undefined,
    supplier: form.supplier, supplierPhone: form.supplierPhone, house: form.house, workerName: form.workerName,
    date: form.receivedDate,
    receivedDate: form.receivedDate,
    receivedTime: form.receivedTime,
    hatchDate: form.hatchDate || null,
    ageDayAtReception: form.hatchDate ? null : Number(form.ageDayAtReception),
    received,
    avgWeightAtReceptionG: num(form.avgWeightAtReceptionG),
    targetDay: num(form.targetDay),
    targetWeightG: num(form.targetWeightG),
    feedPlan: { ...(settings.feedPlanTemplate || {}) },
    notes: form.notes,
    status: 'open',
  })

  const unitPriceC = toC(form.unitPrice)
  const chicks = { col: 'money', id, data: clean({ type: 'chicks', batchId: id, count: received, unitPriceC, totalC: unitPriceC * received, date: form.receivedDate, payee: form.supplier }) }

  const schedule = (settings.vaccineTemplate || []).map((item, i) => ({
    col: 'schedule',
    id: `${id}-v${i}`,
    data: clean({ batchId: id, dayN: item.dayN, title: item.title || null, vaccineName: item.vaccineName || null, notes: item.notes, date: dateForDay(batch, item.dayN) }),
  }))

  return [
    { col: 'batches', id, data: batch },
    chicks,
    ...paymentWrite({ id: form.paymentId, direction: 'out', againstId: id, amount: Number(form.paidNow || 0), date: form.receivedDate }),
    ...schedule,
  ]
}

export const EXPENSE_CATEGORIES = ['feed', 'medicine', 'vaccine', 'labor', 'litter', 'heating', 'electricity', 'water', 'vet', 'cleaning', 'transport', 'rent', 'other']

// Lines are {batchId, pct} or {batchId, amount (DA)} or {batchId, amountC}.
// None → a general farm cost (batchId null), not charged to any batch.
function allocate(totalC, lines = []) {
  const used = lines.filter((l) => l && (l.pct != null || l.amount != null || l.amountC != null))
  if (!used.length) return [{ batchId: null, amountC: totalC }]
  const parts = splitAllocation(totalC, used.map((l) => ({
    key: l.batchId ?? null,
    pct: l.pct != null ? Number(l.pct) : undefined,
    amountC: l.amountC != null ? l.amountC : l.amount != null ? toC(l.amount) : undefined,
  })))
  const diff = totalC - parts.reduce((s, p) => s + p.amountC, 0)
  if (diff !== 0 || parts.some((p) => p.amountC < 0)) fail('expense.err.allocationSum', { diff })
  return parts.map((p) => ({ batchId: p.key, amountC: p.amountC }))
}

export function buildExpense(form) {
  const id = form.id || newId()
  if (!EXPENSE_CATEGORIES.includes(form.category)) fail('expense.err.category')
  if (form.category === 'other' && !String(form.label || '').trim()) fail('expense.err.otherLabel')
  const byQty = form.qty != null && form.qty !== '' && form.unitPrice != null && form.unitPrice !== ''
  const totalC = byQty ? Math.round(toC(form.unitPrice) * Number(form.qty)) : toC(form.total || 0)
  if (!(totalC > 0)) fail('expense.err.amount')
  if (!form.date) fail('common.dateNeeded')
  const data = clean({
    type: 'expense',
    category: form.category,
    label: String(form.label || '').trim() || undefined,
    qty: byQty ? Number(form.qty) : undefined,
    unit: form.unit,
    unitPriceC: byQty ? toC(form.unitPrice) : undefined,
    totalC,
    allocations: allocate(totalC, form.allocations),
    payee: form.payee,
    period: form.periodFrom || form.periodTo ? clean({ from: form.periodFrom, to: form.periodTo }) : undefined,
    note: form.note,
    agreementId: form.agreementId,
    linkedOpId: form.linkedOpId,
    date: form.date,
  })
  return [
    { col: 'money', id, data },
    ...paymentWrite({ id: form.paymentId, direction: 'out', againstId: id, amount: Number(form.paidNow || 0), date: form.date }),
  ]
}

export function buildWageAgreement(form) {
  const id = form.id || newId()
  if (!String(form.workerName || '').trim()) fail('wage.err.name')
  if (!['daily', 'fixed', 'period'].includes(form.kind)) fail('wage.err.kind')
  if (!(Number(form.rate) > 0)) fail('wage.err.rate')
  const shares = (form.batchShares || []).filter((s) => s.batchId && Number(s.pct) > 0)
  if (shares.length && Math.abs(shares.reduce((s, x) => s + Number(x.pct), 0) - 100) > 0.001) fail('wage.err.shares')
  return [{ col: 'money', id, data: clean({ type: 'wageAgreement', workerName: form.workerName.trim(), kind: form.kind, rateC: toC(form.rate), batchShares: shares.map((s) => ({ batchId: s.batchId, pct: Number(s.pct) })), note: form.note, date: form.date || null }) }]
}

// What is owed to the worker for some days (daily wage) or for the period/cycle.
export function buildWageAccrual({ id, agreement, days, amount, date, note, paidNow }) {
  let total
  if (agreement.kind === 'daily') {
    if (!(Number(days) > 0)) fail('wage.err.days')
    total = (agreement.rateC * Number(days)) / 100
  } else total = amount != null && amount !== '' ? Number(amount) : agreement.rateC / 100
  return buildExpense({
    id, category: 'labor', total, date, note, paidNow,
    label: agreement.kind === 'daily' ? `${agreement.workerName} × ${days}` : agreement.workerName,
    payee: agreement.workerName,
    agreementId: agreement.id,
    allocations: (agreement.batchShares || []).map((s) => ({ batchId: s.batchId, pct: s.pct })),
  }).map((w, i) => (i === 0 ? { ...w, data: { ...w.data, days: agreement.kind === 'daily' ? Number(days) : undefined } } : w))
    .map((w) => ({ ...w, data: clean(w.data) }))
}

const kgOf = (form) => (form.kg != null && form.kg !== '' ? Number(form.kg) : Number(form.bags || 0) * Number(form.bagKg || 0))

export function buildFeedPurchase(form) {
  const id = form.id || newId()
  const bags = Number(form.bags)
  if (!(bags > 0)) fail('feed.err.bags')
  if (form.bagPrice == null || form.bagPrice === '' || !(Number(form.bagPrice) >= 0)) fail('feed.err.price')
  const bagKg = Number(form.bagKg) || 50
  if (!form.feedType) fail('feed.err.type')
  const kg = bags * bagKg
  const bagPriceC = toC(form.bagPrice)
  const writes = [
    { col: 'money', id, data: clean({ type: 'feedPurchase', feedType: form.feedType, bags, bagKg, bagPriceC, totalC: Math.round(bagPriceC * bags), supplier: form.supplier, brand: form.brand, note: form.note, date: form.date }) },
    { col: 'ops', id, data: clean({ type: 'feedIn', feedType: form.feedType, bags, bagKg, kg, batchId: null, date: form.date }) },
    ...paymentWrite({ id: form.paymentId, direction: 'out', againstId: id, amount: Number(form.paidNow || 0), date: form.date }),
  ]
  if (form.issueTo) {
    writes.push({ col: 'ops', id: `${id}-i`, data: { type: 'feedIssue', batchId: form.issueTo, feedType: form.feedType, kg: form.issueKg != null && form.issueKg !== '' ? Number(form.issueKg) : kg, date: form.date } })
  }
  return writes
}

export function buildFeedMove(form) {
  const kinds = ['feedIssue', 'feedReturn', 'feedDamage', 'feedLeft']
  if (!kinds.includes(form.kind)) fail('feed.err.kind')
  if (!form.feedType) fail('feed.err.type')
  const kg = kgOf(form)
  if (!(kg > 0) && !(form.kind === 'feedLeft' && kg === 0)) fail('feed.err.kg')
  if (form.kind !== 'feedDamage' && !form.batchId) fail('feed.err.batch')
  return [{ col: 'ops', id: form.id || newId(), data: clean({ type: form.kind, batchId: form.batchId || null, feedType: form.feedType, kg, note: form.note, date: form.date }) }]
}

function countOrFail(count, live) {
  const err = checkCount({ count, live })
  if (err) fail(err, { live })
  return Number(count)
}

export function buildMortality(form) {
  if (!form.batchId) fail('feed.err.batch')
  const count = countOrFail(form.count, form.live)
  return [{ col: 'ops', id: form.id || newId(), data: clean({
    type: 'mortality', batchId: form.batchId, count,
    period: ['day', 'night'].includes(form.period) ? form.period : 'unknown',
    foundTime: form.foundTime, notes: form.notes, suspectedCause: form.suspectedCause, vetDiagnosis: form.vetDiagnosis,
    linkId: form.linkId, date: form.date,
  }) }]
}

export function buildExit(form) {
  if (!form.batchId) fail('feed.err.batch')
  const count = countOrFail(form.count, form.live)
  if (!String(form.reason || '').trim()) fail('exit.err.reason')
  return [{ col: 'ops', id: form.id || newId(), data: clean({ type: 'exit', batchId: form.batchId, count, reason: form.reason.trim(), date: form.date }) }]
}

export function buildHealthNote(form) {
  if (!form.batchId) fail('feed.err.batch')
  if (!String(form.text || '').trim()) fail('health.err.text')
  return [{ col: 'ops', id: form.id || newId(), data: clean({ type: 'healthNote', batchId: form.batchId, text: form.text.trim(), needsReview: Boolean(form.needsReview), date: form.date }) }]
}

// «جولة اليوم»: one screen for all open batches. Each batch's lines become
// their own records (ids `<roundId>-<batch>-<what>`), so a retry rewrites the
// same documents and an empty batch writes nothing.
export function buildRound(rows, date, roundIds = {}) {
  const writes = []
  for (const row of rows) {
    const base = roundIds[row.batchId] || (roundIds[row.batchId] = newId())
    const deaths = ['day', 'night', 'unknown'].map((p) => [p, Number(row[p]) || 0]).filter(([, n]) => n > 0)
    const total = deaths.reduce((s, [, n]) => s + n, 0)
    if (total > 0) {
      const err = checkCount({ count: total, live: row.live })
      if (err) fail(err, { live: row.live })
    }
    for (const [period, count] of deaths) {
      writes.push({ col: 'ops', id: `${base}-${row.batchId}-m-${period}`, data: { type: 'mortality', batchId: row.batchId, count, period, date, linkId: base } })
    }
    const fed = Number(row.feedKg) > 0 && row.feedType
    if (fed) {
      writes.push({ col: 'ops', id: `${base}-${row.batchId}-f`, data: { type: 'feedIssue', batchId: row.batchId, feedType: row.feedType, kg: Number(row.feedKg), date } })
    }
    // «لا نفوق اليوم»: a 0 typed on purpose still marks the day as recorded
    const saidZero = ['day', 'night', 'unknown'].some((p) => row[p] !== null && row[p] !== undefined && row[p] !== '' && Number(row[p]) === 0)
    if (!total && !fed && saidZero) {
      writes.push({ col: 'ops', id: `${base}-${row.batchId}-m-none`, data: { type: 'mortality', batchId: row.batchId, count: 0, period: 'day', date, linkId: base } })
    }
  }
  if (!writes.length) fail('round.nothing')
  return writes
}

// A weighing: either the number of birds in the sample and their total
// weight, or each bird's weight (gives spread and uniformity). Stored in grams.
export function parseWeights(text, unit = 'g') {
  return String(text || '')
    .split(/[\s;]+/)
    .map((x) => parseAmountInput(x))
    .filter((x) => x != null && x > 0)
    .map((x) => Math.round(unit === 'kg' ? x * 1000 : x))
}

export function buildWeight(form) {
  if (!form.batchId) fail('feed.err.batch')
  let data
  if (form.mode === 'individual') {
    const list = parseWeights(form.individualText, form.unit)
    if (!list.length) fail('weight.err.sample')
    data = { individualG: list, sampleCount: list.length, sampleTotalG: list.reduce((s, x) => s + x, 0) }
  } else {
    const n = Number(form.sampleCount)
    const g = Math.round(Number(form.totalKg) * 1000)
    if (!(n > 0) || !Number.isInteger(n) || !(g > 0)) fail('weight.err.sample')
    data = { sampleCount: n, sampleTotalG: g }
  }
  return [{ col: 'ops', id: form.id || newId(), data: clean({
    type: 'weight', batchId: form.batchId, ...data, tempC: num(form.tempC) ?? undefined, humidityPct: num(form.humidityPct) ?? undefined,
    notes: form.notes, date: form.date,
  }) }]
}

// A vaccination done (all or part of the birds). Its cost is either an
// expense already recorded (link) or one new expense — never both.
export function buildVaccination(form) {
  const id = form.id || newId()
  if (!form.batchId) fail('feed.err.batch')
  const count = countOrFail(form.count, form.live)
  const writes = []
  let expenseId = form.cost?.mode === 'link' ? form.cost.expenseId : undefined
  if (form.cost?.mode === 'new' && Number(form.cost.amount) > 0) {
    expenseId = `${id}-x`
    writes.push(...buildExpense({ id: expenseId, category: 'vaccine', total: form.cost.amount, date: form.date, label: form.vaccineName, linkedOpId: id, allocations: [{ batchId: form.batchId, pct: 100 }] }))
  }
  writes.unshift({ col: 'ops', id, data: clean({
    type: 'vaccination', batchId: form.batchId, scheduleId: form.scheduleId, vaccineName: String(form.vaccineName || '').trim() || undefined,
    count, by: form.by, lotNo: form.lotNo, time: form.time, notes: form.notes, expenseId, date: form.date,
  }) })
  return writes
}

export function buildScheduleItem(form, batch) {
  const dayN = Number(form.dayN)
  if (!Number.isInteger(dayN) || dayN < 1) fail('vaccine.err.day')
  return [{ col: 'schedule', id: form.id || newId(), data: clean({
    batchId: form.batchId, dayN, title: String(form.title || '').trim() || undefined, vaccineName: String(form.vaccineName || '').trim() || undefined,
    notes: form.notes, date: dateForDay(batch, dayN),
  }) }]
}

// A treatment actually given (buying a medicine is not giving it). The
// withdrawal period is typed from the leaflet or the vet; empty = unknown.
export function buildTreatment(form) {
  if (!form.batchId) fail('feed.err.batch')
  if (!String(form.product || '').trim()) fail('treatment.err.product')
  if (!form.startDate || !form.lastUseDate) fail('treatment.err.dates')
  if (form.lastUseDate < form.startDate) fail('treatment.err.dates')
  const v = form.withdrawalValue
  const withdrawal = v == null || v === '' ? null : { value: Number(v), unit: form.withdrawalUnit === 'hours' ? 'hours' : 'days' }
  return [{ col: 'ops', id: form.id || newId(), data: clean({
    type: 'treatment', batchId: form.batchId, product: form.product.trim(), reason: form.reason,
    startDate: form.startDate, lastUseDate: form.lastUseDate, lastUseTime: form.lastUseTime,
    withdrawal, withdrawalSource: form.withdrawalSource, vet: form.vet, expenseId: form.expenseId, date: form.date || form.startDate,
  }) }]
}

export const SALE_KINDS = ['head', 'liveKg', 'slaughterKg']

// A sale: the count (op, seen by workers) and the money (prices, buyer) with
// the same id, written together. The weight is the weighed weight — an
// estimate is never put in its place.
export function buildSale(form) {
  const id = form.id || newId()
  if (!form.batchId) fail('feed.err.batch')
  if (!SALE_KINDS.includes(form.kind)) fail('sale.err.kind')
  const count = countOrFail(form.count, form.live)
  const byKg = form.kind !== 'head'
  if (byKg && !(Number(form.weightKg) > 0)) fail('sale.err.weight')
  if (form.unitPrice == null || form.unitPrice === '' || !(Number(form.unitPrice) > 0)) fail('sale.err.price')
  const unitPriceC = toC(form.unitPrice)
  const discountC = toC(form.discount || 0)
  const { grossC, netC } = saleTotals({ kind: form.kind, count, weightKg: form.weightKg, unitPriceC, discountC })
  if (netC < 0) fail('sale.err.discount')
  return [
    { col: 'ops', id, data: { type: 'sale', batchId: form.batchId, count, kind: form.kind, date: form.date } },
    { col: 'money', id, data: clean({
      type: 'sale', batchId: form.batchId, kind: form.kind, count, weightKg: byKg ? Number(form.weightKg) : undefined,
      unitPriceC, grossC, discountC, netC, sellingCostsC: toC(form.sellingCosts || 0),
      buyer: form.buyer, buyerPhone: form.buyerPhone, dueDate: form.dueDate, note: form.note,
      withdrawalAcknowledged: form.withdrawalAcknowledged || undefined, date: form.date,
    }) },
    ...paymentWrite({ id: form.paymentId, direction: 'in', againstId: id, amount: Number(form.paidNow || 0), date: form.date }),
  ]
}

// Settling a debt (collection from a customer, payment to a supplier or worker).
export function buildPayment({ id, againstId, direction, amount, date, method, dueC }) {
  if (!againstId) fail('payment.err.target')
  if (!(Number(amount) > 0)) fail('payment.err.amount')
  if (dueC != null && toC(amount) > dueC) fail('payment.err.overDue')
  return paymentWrite({ id, direction, againstId, amount: Number(amount), date, method })
}

export function buildOtherIncome(form) {
  const id = form.id || newId()
  if (!form.batchId) fail('feed.err.batch')
  if (!String(form.label || '').trim()) fail('income.err.label')
  if (!(Number(form.total) > 0)) fail('payment.err.amount')
  return [
    { col: 'money', id, data: clean({ type: 'otherIncome', batchId: form.batchId, label: form.label.trim(), totalC: toC(form.total), buyer: form.buyer, dueDate: form.dueDate, note: form.note, date: form.date }) },
    ...paymentWrite({ direction: 'in', againstId: id, amount: Number(form.paidNow || 0), date: form.date }),
  ]
}

export { splitAllocation }
