// The demo farm (demo build only, labelled «بيانات تجريبية» everywhere).
// Built with the same builders as the forms, dated around today, the same
// every time for a given day. No totals are stored: the engine computes them.
import {
  buildBatch, buildFeedPurchase, buildExpense, buildMortality, buildWeight, buildVaccination, buildSale,
  buildPayment, buildWageAgreement, buildWageAccrual, buildTreatment, buildFeedMove, buildHealthNote, DEFAULT_SETTINGS,
} from '../data/records.js'
import { addDays } from '../engine/dates.js'
import { BUILTIN_BREEDS } from '../engine/breeds.js'
import { computeFarm } from '../engine/index.js'
import { closingSnapshot } from '../engine/closing.js'

function prng(seedText) {
  let a = [...seedText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seedDemo(asOf) {
  const rand = prng(asOf)
  const cols = { batches: {}, ops: {}, money: {}, schedule: {}, breeds: {}, audit: {}, members: {} }
  let seq = 0
  const uid = 'demo-owner'
  const put = (writes) => {
    for (const w of writes) {
      seq += 1
      cols[w.col][w.id] = { ...w.data, createdBy: uid, createdAt: Date.parse(`${w.data.date || asOf}T08:00:00Z`) + seq, seq }
    }
    return writes
  }
  const settings = DEFAULT_SETTINGS
  const d = (n) => addDays(asOf, n)
  const liveOf = {}
  BUILTIN_BREEDS.forEach((b) => { cols.breeds[b.id] = { ...b, createdBy: uid, seq: ++seq } })
  cols.members[uid] = { role: 'owner', name: 'مربي تجريبي', seq: ++seq }

  function batch(id, number, breedId, received, price, start, extra = {}) {
    put(buildBatch({ id, name: `كوطة ${String(number).padStart(2, '0')}`, number, breedId, received, unitPrice: price, receivedDate: start, hatchDate: start, supplier: 'مفقسة النخيل', house: `حظيرة ${number}`, avgWeightAtReceptionG: 42, targetDay: 42, targetWeightG: 2500, ...extra }, settings))
    liveOf[id] = received
  }
  function deaths(id, from, to) {
    for (let day = from; day <= to; day++) {
      const n = Math.floor(rand() * 4)
      if (!n) continue
      const night = Math.floor(n * rand())
      if (night) { put(buildMortality({ id: `${id}-m${day}n`, batchId: id, count: night, period: 'night', date: d(day), live: liveOf[id] })); liveOf[id] -= night }
      if (n - night) { put(buildMortality({ id: `${id}-m${day}d`, batchId: id, count: n - night, period: rand() < 0.15 ? 'unknown' : 'day', date: d(day), live: liveOf[id] })); liveOf[id] -= n - night }
    }
  }
  const CURVE = [[7, 180], [14, 460], [21, 900], [28, 1450], [35, 2000], [42, 2550]]
  function weights(id, start, uptoDay) {
    for (const [day, g] of CURVE) {
      const date = addDays(start, day - 1)
      if (date > asOf || day > uptoDay) break
      put(buildWeight({ id: `${id}-w${day}`, batchId: id, date, mode: 'total', sampleCount: 20, totalKg: Math.round(20 * g * (0.95 + rand() * 0.1)) / 1000 }))
    }
  }
  function vaccinate(id, start, days, partial) {
    days.forEach((day, i) => {
      const date = addDays(start, day - 1)
      if (date > asOf) return
      const count = partial && i === days.length - 1 ? liveOf[id] - 120 : liveOf[id]
      put(buildVaccination({ id: `${id}-vac${day}`, batchId: id, scheduleId: `${id}-v${i}`, vaccineName: 'حسب وصفة البيطري', count, date, time: '08:30', live: liveOf[id] }))
    })
  }

  // — Batch 01: closed cycle, two sales —
  const aStart = d(-60)
  batch('demoA', 1, 'cobb500', 1500, 95, aStart)
  put(buildFeedPurchase({ id: 'demoA-f1', date: aStart, feedType: 'demarrage', bags: 30, bagKg: 50, bagPrice: 3500, issueTo: 'demoA', paidNow: 105000 }))
  put(buildFeedPurchase({ id: 'demoA-f2', date: d(-50), feedType: 'croissance', bags: 50, bagKg: 50, bagPrice: 3600, issueTo: 'demoA', paidNow: 180000 }))
  put(buildFeedPurchase({ id: 'demoA-f3', date: d(-36), feedType: 'finition', bags: 50, bagKg: 50, bagPrice: 3500, issueTo: 'demoA', paidNow: 175000 }))
  put(buildExpense({ id: 'demoA-x1', category: 'litter', label: 'نشارة الخشب', total: 18000, date: aStart, allocations: [{ batchId: 'demoA', pct: 100 }], paidNow: 18000 }))
  put(buildExpense({ id: 'demoA-x2', category: 'heating', label: 'قارورات غاز', qty: 14, unitPrice: 450, date: d(-58), allocations: [{ batchId: 'demoA', pct: 100 }], paidNow: 6300 }))
  put(buildExpense({ id: 'demoA-x3', category: 'electricity', total: 9500, date: d(-30), allocations: [{ batchId: 'demoA', pct: 100 }], paidNow: 9500 }))
  put(buildExpense({ id: 'demoA-x4', category: 'vet', label: 'زيارة البيطري', total: 3000, date: d(-45), allocations: [{ batchId: 'demoA', pct: 100 }], paidNow: 3000 }))
  deaths('demoA', -60, -19)
  weights('demoA', aStart, 42)
  vaccinate('demoA', aStart, [7, 14, 21], false)
  put(buildTreatment({ id: 'demoA-t1', batchId: 'demoA', product: 'Vitamine AD3E', reason: 'دعم بعد التلقيح', startDate: d(-46), lastUseDate: d(-44), withdrawalValue: 0, withdrawalUnit: 'days', withdrawalSource: 'النشرة' }))
  const sold1 = 800
  put(buildSale({ id: 'demoA-s1', batchId: 'demoA', kind: 'liveKg', count: sold1, weightKg: 2010, unitPrice: 280, buyer: 'الحاج عمر', paidNow: 450000, dueDate: d(-10), date: d(-18), live: liveOf.demoA }))
  liveOf.demoA -= sold1
  const rest = liveOf.demoA
  put(buildSale({ id: 'demoA-s2', batchId: 'demoA', kind: 'liveKg', count: rest, weightKg: Math.round(rest * 2.62), unitPrice: 270, buyer: 'مذبح الواحة', paidNow: 300000, dueDate: d(5), date: d(-15), live: rest }))
  liveOf.demoA = 0
  put(buildPayment({ id: 'demoA-p1', againstId: 'demoA-s1', direction: 'in', amount: 112800, date: d(-8) }))
  put(buildFeedMove({ id: 'demoA-left', kind: 'feedLeft', batchId: 'demoA', feedType: 'finition', kg: 0, date: d(-15) }))
  put(buildExpense({ id: 'demoA-x5', category: 'cleaning', label: 'تنظيف وتعقيم بعد البيع', total: 4000, date: d(-14), allocations: [{ batchId: 'demoA', pct: 100 }], paidNow: 4000 }))

  // — Batch 02: day 25, running —
  const bStart = d(-24)
  batch('demoB', 2, 'ross308', 2000, 105, bStart)
  put(buildFeedPurchase({ id: 'demoB-f1', date: bStart, feedType: 'demarrage', bags: 40, bagKg: 50, bagPrice: 3550, issueTo: 'demoB', paidNow: 142000 }))
  put(buildFeedPurchase({ id: 'demoB-f2', date: d(-14), feedType: 'croissance', bags: 60, bagKg: 50, bagPrice: 3650 }))
  put(buildFeedMove({ id: 'demoB-i2', kind: 'feedIssue', batchId: 'demoB', feedType: 'croissance', kg: 2400, date: d(-14) }))
  put(buildExpense({ id: 'demoB-x1', category: 'litter', label: 'نشارة الخشب', total: 22000, date: bStart, allocations: [{ batchId: 'demoB', pct: 100 }], paidNow: 22000 }))
  put(buildExpense({ id: 'demoB-x2', category: 'heating', label: 'قارورات غاز', qty: 16, unitPrice: 450, date: d(-22), allocations: [{ batchId: 'demoB', pct: 100 }] }))
  deaths('demoB', -24, 0)
  weights('demoB', bStart, 21)
  vaccinate('demoB', bStart, [7, 14, 21], true)
  put(buildTreatment({ id: 'demoB-t1', batchId: 'demoB', product: 'مضاد حيوي (حسب الوصفة)', reason: 'وصفة البيطري', startDate: d(-5), lastUseDate: d(-2), withdrawalValue: 5, withdrawalUnit: 'days', withdrawalSource: 'وصفة البيطري', vet: 'د. بن علي' }))
  put(buildHealthNote({ id: 'demoB-h1', batchId: 'demoB', text: 'قلة الشرب في الحظيرة الشمالية', needsReview: true, date: d(-1) }))

  // — Batch 03: young —
  const cStart = d(-4)
  batch('demoC', 3, 'arborAcres', 1000, 110, cStart)
  put(buildFeedPurchase({ id: 'demoC-f1', date: cStart, feedType: 'demarrage', bags: 20, bagKg: 50, bagPrice: 3550, issueTo: 'demoC' }))
  put(buildExpense({ id: 'demoC-x1', category: 'litter', label: 'تبن', total: 9000, date: cStart, allocations: [{ batchId: 'demoC', pct: 100 }], paidNow: 9000 }))
  deaths('demoC', -4, 0)

  // shared electricity bill, worker wages
  put(buildExpense({ id: 'demo-elec', category: 'electricity', label: 'فاتورة سونلغاز', total: 14000, date: d(-3), periodFrom: d(-33), periodTo: d(-3), allocations: [{ batchId: 'demoB', pct: 70 }, { batchId: 'demoC', pct: 30 }] }))
  const [ag] = put(buildWageAgreement({ id: 'demo-wage', workerName: 'سليم', kind: 'daily', rate: 1500, batchShares: [{ batchId: 'demoB', pct: 70 }, { batchId: 'demoC', pct: 30 }], date: d(-24) }))
  put(buildWageAccrual({ id: 'demo-wage-1', agreement: { id: ag.id, ...ag.data }, days: 15, date: d(-10), paidNow: 22500 }))
  put(buildWageAccrual({ id: 'demo-wage-2', agreement: { id: ag.id, ...ag.data }, days: 10, date: d(0) }))

  // close batch 01 with its snapshot, like the closing screen does
  const data = Object.fromEntries(Object.entries(cols).map(([c, m]) => [c, Object.entries(m).map(([id, v]) => ({ id, ...v }))]))
  const engine = computeFarm(data, { asOf, settings, withMoney: true })
  cols.batches.demoA = { ...cols.batches.demoA, status: 'closed', closing: { date: d(-12), snapshot: closingSnapshot(engine.batches.demoA, d(-12)), acceptedAdjustments: [] } }

  return { farm: { name: 'مدجنة النخيل (تجريبية)', ownerName: 'مربي تجريبي', ownerUid: uid, settings: { ...settings, feedLowBags: { demarrage: 5, croissance: 10, finition: 10 } }, demo: true }, cols }
}

