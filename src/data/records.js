// Builders: a filled form → the list of records to write together
// ([{col, id, data}]). Pure functions, no Firebase. Each builder checks its
// input and throws an Error whose message is a translation key.
// Ids are made on the phone (newId) and double as idempotency keys: sending
// the same form twice writes the same documents, never a copy.
import { toC, splitAllocation } from '../engine/money.js'
import { validateBatchDates, dateForDay } from '../engine/dates.js'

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
  return [{ col: 'money', id: id || newId(), data: clean({ type: 'payment', direction, againstId, amountC: toC(amount), date, method }) }]
}

export function buildBatch(form, settings = DEFAULT_SETTINGS) {
  const id = form.id || newId()
  if (!posInt(form.received)) fail('batch.err.received')
  if (!(Number(form.unitPrice) >= 0) || form.unitPrice === '' || form.unitPrice == null) fail('batch.err.unitPrice')
  if (!form.breedId) fail('batch.err.breed')
  const dateErr = validateBatchDates(form)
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

export { splitAllocation }
