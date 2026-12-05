// Feed stock of the farm, per feed type, valued at the weighted average cost.
//
// - A purchase (op feedIn + money feedPurchase, same id) adds kg and value to
//   the store. It is NOT a batch cost.
// - Issuing feed to a batch (feedIssue) takes kg out at the average cost at
//   that moment: that value is what the batch is charged (never twice).
// - A return (feedReturn) puts kg back at the batch's average issue cost.
// - Damage in the store (feedDamage, no batch) is a farm loss.
// - feedLeft is a count of what is still in the shed (information only).
// Events are replayed by date; on the same date purchases come first, then by
// creation order. Without money records (a worker) quantities are still right
// and every value is null.

export const FEED_TYPES = ['demarrage', 'croissance', 'finition']

const order = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1
  : (a.type === 'feedIn') !== (b.type === 'feedIn') ? (a.type === 'feedIn' ? -1 : 1)
    : (a.seq || 0) - (b.seq || 0))

const emptyType = () => ({
  purchasedBags: 0, purchasedKg: 0, purchasedC: 0, issuedKg: 0, returnedKg: 0,
  damagedStoreKg: 0, damagedStoreC: 0, stockKg: 0, stockValueC: 0, avgCPerKg: null, bagKg: null, low: false,
})
const emptyBatchType = () => ({ issuedKg: 0, returnedKg: 0, costC: 0, costEstimated: false, costUnknown: false, unpricedKg: 0, leftKg: null })

export function replayFeed({ ops = [], money = [] }, { feedLowBags = {}, bagKg = 50 } = {}) {
  const withMoney = money.length > 0
  const purchaseMoney = new Map(money.filter((m) => m.type === 'feedPurchase' && !m.voided).map((m) => [m.id, m]))
  const byType = Object.fromEntries(FEED_TYPES.map((t) => [t, emptyType()]))
  const perBatch = {}
  const opCost = new Map()
  const warnings = []
  const unpriced = Object.fromEntries(FEED_TYPES.map((t) => [t, []])) // issued before any price
  const bt = (batchId, type) => {
    perBatch[batchId] = perBatch[batchId] || {}
    perBatch[batchId][type] = perBatch[batchId][type] || emptyBatchType()
    return perBatch[batchId][type]
  }

  const events = ops.filter((o) => !o.voided && o.type?.startsWith('feed') && FEED_TYPES.includes(o.feedType)).sort(order)

  for (const e of events) {
    const s = byType[e.feedType]
    let kg = Number(e.kg) || 0
    switch (e.type) {
      case 'feedIn': {
        const m = purchaseMoney.get(e.id)
        s.purchasedBags += Number(e.bags) || 0
        s.purchasedKg += kg
        s.stockKg += kg
        s.bagKg = Number(e.bagKg) || s.bagKg
        if (m) { s.purchasedC += m.totalC; s.stockValueC += m.totalC }
        // Feed handed out before this purchase was entered (none in the store,
        // or more than the store held) is priced by this purchase: its value
        // leaves the store and goes to that batch, replacing any provisional cost.
        if (m && kg > 0) {
          const perKg = m.totalC / kg
          for (const u of unpriced[e.feedType].splice(0)) {
            if (u.kg <= 1e-9) continue
            const costC = u.kg * perKg
            const prev = opCost.get(u.id)
            opCost.set(u.id, { costC: (prev?.costC || 0) - u.provC + costC, estimated: true })
            const b = bt(u.batchId, e.feedType)
            b.costC += costC - u.provC
            if (u.unpriced) b.unpricedKg -= u.kg
            b.costUnknown = b.unpricedKg > 1e-9
            b.costEstimated = true
            s.stockValueC -= costC
          }
        }
        if (s.stockKg > 0 && m) s.avgCPerKg = s.stockValueC / s.stockKg
        break
      }
      case 'feedIssue': {
        const b = bt(e.batchId, e.feedType)
        b.issuedKg += kg
        s.issuedKg += kg
        let cost = { costC: null, estimated: true }
        const short = Math.max(0, kg - Math.max(0, s.stockKg))
        if (withMoney && s.avgCPerKg != null) {
          // what the store held leaves at its average; the kg it did not hold
          // are charged at that average for now and re-priced by the next purchase
          cost = { costC: kg * s.avgCPerKg, estimated: short > 0 }
          const fromStoreC = (kg - short) * s.avgCPerKg
          s.stockValueC -= fromStoreC
          if (short > 0) unpriced[e.feedType].push({ id: e.id, batchId: e.batchId, kg: short, provC: short * s.avgCPerKg, unpriced: false })
        }
        if (kg > s.stockKg) warnings.push({ key: 'feed.warn.negativeStock', feedType: e.feedType, date: e.date })
        s.stockKg -= kg
        if (Math.abs(s.stockKg) < 1e-9 || s.stockKg < 0) s.stockValueC = 0
        if (Math.abs(s.stockKg) < 1e-9) s.stockKg = 0
        opCost.set(e.id, cost)
        if (cost.costC == null) {
          b.costUnknown = true
          if (withMoney) { b.unpricedKg += kg; unpriced[e.feedType].push({ id: e.id, batchId: e.batchId, kg, provC: 0, unpriced: true }) }
        } else b.costC += cost.costC
        if (cost.estimated) b.costEstimated = true
        break
      }
      case 'feedReturn': {
        const b = bt(e.batchId, e.feedType)
        // returned before the purchase that prices it was entered: the batch
        // simply kept less of the feed still waiting for a price
        if (withMoney && b.unpricedKg > 1e-9) {
          let rest = kg
          for (const u of [...unpriced[e.feedType]].reverse()) {
            if (rest <= 1e-9) break
            if (!u.unpriced || u.batchId !== e.batchId) continue
            const take = Math.min(rest, u.kg)
            u.kg -= take
            b.unpricedKg -= take
            rest -= take
            if (u.kg <= 1e-9) opCost.set(u.id, { costC: 0, estimated: true }) // all given back
          }
          const netted = kg - rest
          b.returnedKg += netted
          s.returnedKg += netted
          s.stockKg += netted
          b.costUnknown = b.unpricedKg > 1e-9
          opCost.set(e.id, { costC: 0, estimated: true })
          if (rest <= 1e-9) break
          kg = rest // the rest goes back as a normal return
        }
        const netKg = b.issuedKg - b.returnedKg
        const perKg = netKg > 0 && !b.costUnknown ? b.costC / netKg : null
        b.returnedKg += kg
        s.returnedKg += kg
        s.stockKg += kg
        const cost = perKg == null || !withMoney ? { costC: null, estimated: true } : { costC: -kg * perKg, estimated: false }
        if (cost.costC != null) { s.stockValueC += -cost.costC; b.costC += cost.costC }
        if (s.stockKg > 0 && withMoney && s.avgCPerKg != null) s.avgCPerKg = s.stockValueC / s.stockKg
        opCost.set(e.id, cost)
        break
      }
      case 'feedDamage': {
        if (e.batchId) { opCost.set(e.id, { costC: 0, estimated: false }); break } // already charged to the batch
        s.damagedStoreKg += kg
        const value = withMoney && s.avgCPerKg != null ? kg * s.avgCPerKg : null
        if (value != null) { s.damagedStoreC += value; s.stockValueC -= value }
        s.stockKg -= kg
        opCost.set(e.id, { costC: value, estimated: value == null })
        break
      }
      case 'feedLeft': {
        bt(e.batchId, e.feedType).leftKg = kg
        break
      }
      default:
    }
  }

  for (const t of FEED_TYPES) {
    const s = byType[t]
    if (!withMoney) { s.purchasedC = null; s.stockValueC = null; s.damagedStoreC = null; s.avgCPerKg = null }
    const threshold = feedLowBags?.[t]
    s.low = threshold != null && threshold !== '' && s.stockKg / (s.bagKg || bagKg) < Number(threshold)
  }
  if (!withMoney) {
    for (const b of Object.values(perBatch)) for (const x of Object.values(b)) { x.costC = null; x.costUnknown = true }
  }
  return { byType, perBatch, opCost, warnings }
}
