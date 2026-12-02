// Closing a cycle (requirements §20). A checklist first: birds still alive or
// a count conflict block it; the rest are warnings or questions. Debts may
// stay open: they remain visible and can be collected or paid after closing.

export function closingChecklist({ result, batchId, batchFeed = {}, debts, unallocatedCount = 0 }) {
  const left = Object.values(batchFeed).reduce((s, x) => s + (Number(x?.leftKg) || 0), 0)
  const owedToUs = (debts?.receivables || []).filter((r) => r.batchId === batchId && r.dueC > 0).reduce((s, r) => s + r.dueC, 0)
  const weOwe = (debts?.payables || []).filter((r) => r.batchId === batchId && r.dueC > 0).reduce((s, r) => s + r.dueC, 0)
  const conflict = result.status === 'conflict' || (result.conflicts || []).length > 0
  return [
    { key: 'liveZero', ok: result.live === 0, blocking: true, params: { n: result.live } },
    { key: 'exitsDocumented', ok: !conflict, blocking: true },
    { key: 'feedLeftSettled', ok: left === 0, blocking: false, params: { kg: left } },
    { key: 'medicinesNoted', ok: null, blocking: false },
    { key: 'estimates', ok: !(result.flags || []).some((f) => f === 'feedCostUnknown' || f === 'feedCostEstimated'), blocking: false },
    { key: 'unallocatedBills', ok: unallocatedCount === 0, blocking: false, params: { n: unallocatedCount } },
    { key: 'customerDebts', ok: owedToUs === 0, blocking: false, params: { amountC: owedToUs } },
    { key: 'supplierDebts', ok: weOwe === 0, blocking: false, params: { amountC: weOwe } },
  ]
}

export const canClose = (list) => list.every((i) => !i.blocking || i.ok)

export function closingSnapshot(result, date) {
  const netProfitC = result.realizedProfitC
  return {
    date,
    received: result.received,
    dead: result.dead?.total ?? 0,
    sold: result.sold,
    exited: result.exited,
    salesNetC: result.salesNetC,
    otherIncomeC: result.otherIncomeC,
    productionCostC: result.productionCostC,
    sellingCostsC: result.sellingCostsC,
    netProfitC,
    marginPct: result.salesNetC > 0 && netProfitC != null ? (netProfitC / result.salesNetC) * 100 : null,
  }
}

// Closing a batch. Every member reads batches, so the batch itself only gets
// «closed» and the date; the closed figures (profit, margin…) go to a money
// record, which only those who see money can read (firestore.rules).
export const closingId = (batchId) => `closing_${batchId}`

export function closingWrites(batch, result, asOf) {
  return {
    batchPatch: { status: 'closed', closing: { date: asOf } },
    money: { col: 'money', id: closingId(batch.id), data: { type: 'closing', batchId: batch.id, date: asOf, snapshot: closingSnapshot(result, asOf), acceptedAdjustments: [] } },
  }
}

export function closingRecord(money = [], batchId) {
  return money.find((m) => m.type === 'closing' && m.batchId === batchId && !m.voided) || null
}

// After closing, a late or corrected record moves the result. Shown with
// «اعتماد التعديل» instead of changing the closed figures silently.
// `record`: the batch's closing record from money (null for those who do not
// see money: they get no drift).
export function closedDrift(batch, result, record) {
  const snap = batch?.status === 'closed' ? record?.snapshot : null
  if (!snap || result.productionCostC == null || snap.productionCostC == null) return null
  const costDeltaC = result.productionCostC - snap.productionCostC
  const profitDeltaC = result.realizedProfitC - snap.netProfitC
  if (Math.abs(costDeltaC) < 1 && Math.abs(profitDeltaC) < 1) return null
  return { costDeltaC, profitDeltaC }
}
