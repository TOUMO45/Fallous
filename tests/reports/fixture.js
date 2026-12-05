// A small farm built with the real builders, used by report tests.
import {
  buildBatch, buildFeedPurchase, buildExpense, buildMortality, buildWeight, buildVaccination, buildSale,
  buildPayment, buildWageAgreement, buildWageAccrual, buildTreatment, DEFAULT_SETTINGS,
} from '../../src/data/records.js'
import { computeFarm } from '../../src/engine/index.js'
import { toC } from '../../src/engine/money.js'
import { BUILTIN_BREEDS } from '../../src/engine/breeds.js'

export function fixture({ shared = false } = {}) {
  let seq = 0
  const data = { batches: [], ops: [], money: [], schedule: [], breeds: BUILTIN_BREEDS.map((b) => ({ ...b })), audit: [], members: [] }
  const add = (writes) => { for (const w of writes) data[w.col].push({ id: w.id, ...w.data, seq: ++seq, createdBy: 'u1' }); return writes }
  const settings = DEFAULT_SETTINGS
  add(buildBatch({ id: 'b1', name: 'كوطة 01', number: 1, received: 1000, unitPrice: 100, breedId: 'cobb500', receivedDate: '2026-11-01', hatchDate: '2026-11-01', supplier: 'مفقسة الواحة', avgWeightAtReceptionG: 42 }, settings))
  add(buildFeedPurchase({ id: 'f1', date: '2026-11-01', feedType: 'demarrage', bags: 20, bagKg: 50, bagPrice: 3500, issueTo: 'b1', paidNow: 70000 }))
  add(buildFeedPurchase({ id: 'f2', date: '2026-11-12', feedType: 'croissance', bags: 40, bagKg: 50, bagPrice: 3600, issueTo: 'b1' }))
  add(buildExpense({ id: 'e1', category: 'litter', total: 15000, date: '2026-11-01', allocations: [{ batchId: 'b1', pct: 100 }], paidNow: 15000 }))
  add(buildExpense({ id: 'e2', category: 'heating', qty: 10, unitPrice: 450, date: '2026-11-05', allocations: [{ batchId: 'b1', pct: 100 }] }))
  const [ag] = add(buildWageAgreement({ id: 'w1', workerName: 'سليم', kind: 'daily', rate: 1500, batchShares: [{ batchId: 'b1', pct: 100 }] }))
  add(buildWageAccrual({ id: 'w1d', agreement: { id: ag.id, ...ag.data }, days: 30, date: '2026-11-30', paidNow: 20000 }))
  add(buildMortality({ id: 'm1', batchId: 'b1', count: 12, period: 'night', date: '2026-11-03', live: 1000 }))
  add(buildMortality({ id: 'm2', batchId: 'b1', count: 8, period: 'day', date: '2026-11-04', live: 988 }))
  add(buildWeight({ id: 'g1', batchId: 'b1', date: '2026-11-20', mode: 'total', sampleCount: 20, totalKg: 24 }))
  add(buildVaccination({ id: 'v1', batchId: 'b1', scheduleId: 'b1-v0', count: 980, date: '2026-11-07', live: 980 }))
  add(buildTreatment({ id: 't1', batchId: 'b1', product: 'Vitamine AD3E', startDate: '2026-11-08', lastUseDate: '2026-11-10', date: '2026-11-08' }))
  add(buildSale({ id: 's1', batchId: 'b1', kind: 'liveKg', count: 400, weightKg: 960, unitPrice: 300, buyer: 'علي', paidNow: 200000, dueDate: '2026-12-10', date: '2026-12-05', live: 980 }))
  add(buildPayment({ id: 'p9', againstId: 's1', direction: 'in', amount: 50000, date: '2026-12-08', dueC: toC(88000) }))
  if (shared) {
    // a second batch sharing a worker and the electricity bill 60/40
    add(buildBatch({ id: 'b2', name: 'كوطة 02', number: 2, received: 500, unitPrice: 100, breedId: 'cobb500', receivedDate: '2026-11-10', hatchDate: '2026-11-10' }, settings))
    const [ag2] = add(buildWageAgreement({ id: 'w2', workerName: 'كريم', kind: 'daily', rate: 1000, batchShares: [{ batchId: 'b1', pct: 60 }, { batchId: 'b2', pct: 40 }] }))
    add(buildWageAccrual({ id: 'w2d', agreement: { id: ag2.id, ...ag2.data }, days: 20, date: '2026-11-30', paidNow: 8000 }))
    add(buildExpense({ id: 'el', category: 'electricity', total: 30000, date: '2026-11-30', allocations: [{ batchId: 'b1', pct: 60 }, { batchId: 'b2', pct: 40 }], paidNow: 10000 }))
  }
  const engine = computeFarm(data, { asOf: '2026-12-12', settings, withMoney: true })
  return { data, engine, settings, farm: { name: 'مدجنة الواحة', ownerName: 'فاطمة', phone: '0550123456', settings } }
}
