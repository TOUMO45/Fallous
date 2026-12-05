// Deleting and editing a batch. Nothing is erased: «حذف» cancels (voids) the
// batch and every record that belongs only to it, each with the reason, so
// the change log keeps it. A bill shared with other batches is kept, and
// this batch's share of it moves to the batches left (batchReshares).
import { toC } from './money.js'

const alive = (r) => r && !r.voided

// → [[collection, id], …], the batch itself last
export function batchRemovalPlan(batchId, data) {
  const out = []
  const ops = (data.ops || []).filter((o) => alive(o) && o.batchId === batchId)
  const money = (data.money || []).filter(alive)
  const own = money.filter((m) => m.batchId === batchId
    || (m.type === 'expense' && (m.allocations || []).length > 0 && (m.allocations || []).every((a) => a.batchId === batchId)))
  const ownIds = new Set([...own.map((m) => m.id), ...ops.map((o) => o.id)])
  const payments = money.filter((m) => m.type === 'payment' && ownIds.has(m.againstId))
  for (const o of ops) out.push(['ops', o.id])
  for (const m of own) out.push(['money', m.id])
  for (const p of payments) if (!own.includes(p)) out.push(['money', p.id])
  for (const s of (data.schedule || []).filter((x) => alive(x) && x.batchId === batchId)) out.push(['schedule', s.id])
  out.push(['batches', batchId])
  return out
}

// The bills and workers this batch shares with others: its part moves to the
// batches left, in their own proportions, so no cost is left charged to a
// cancelled batch. → [{ col, id, patch, prev }]
export function batchReshares(batchId, data) {
  const out = []
  for (const m of (data.money || []).filter(alive)) {
    if (m.type === 'expense') {
      const lines = m.allocations || []
      const mine = lines.filter((a) => a.batchId === batchId)
      const rest = lines.filter((a) => a.batchId !== batchId)
      if (!mine.length || !rest.length) continue
      const freed = mine.reduce((s, a) => s + (a.amountC || 0), 0)
      const base = rest.reduce((s, a) => s + (a.amountC || 0), 0)
      const next = rest.map((a) => ({ ...a, amountC: Math.round((a.amountC || 0) + (base > 0 ? (freed * (a.amountC || 0)) / base : freed / rest.length)) }))
      next[next.length - 1].amountC += (m.totalC ?? base + freed) - next.reduce((s, a) => s + a.amountC, 0)
      out.push({ col: 'money', id: m.id, patch: { allocations: next }, prev: { allocations: lines } })
    } else if (m.type === 'wageAgreement') {
      const shares = m.batchShares || []
      const rest = shares.filter((x) => x.batchId !== batchId)
      if (rest.length === shares.length || !rest.length) continue
      const base = rest.reduce((s, x) => s + (Number(x.pct) || 0), 0)
      const next = rest.map((x) => ({ ...x, pct: base > 0 ? Math.round(((Number(x.pct) || 0) * 10000) / base) / 100 : Math.round(10000 / rest.length) / 100 }))
      next[next.length - 1].pct = Math.round((100 - next.slice(0, -1).reduce((s, x) => s + x.pct, 0)) * 100) / 100
      out.push({ col: 'money', id: m.id, patch: { batchShares: next }, prev: { batchShares: shares } })
    }
  }
  return out
}

// form: the fields changed. → { batch: patch, chicks: patch | null }
export function batchEditPlan(batch, form, { chicks, result } = {}) {
  const patch = {}
  for (const [k, v] of Object.entries(form)) {
    if (k === 'unitPrice') continue
    if (v !== undefined && v !== batch[k]) patch[k] = v
  }
  const received = patch.received != null ? Number(patch.received) : Number(batch.received)
  if (patch.received != null) {
    const used = (result?.dead?.total || 0) + (result?.sold || 0) + (result?.exited || 0)
    if (!(received > 0) || received < used) throw Object.assign(new Error('batch.err.receivedBelowUsed'), { key: 'batch.err.receivedBelowUsed', params: { used } })
    patch.received = received
  }
  let chicksPatch = null
  const priceChanged = form.unitPrice != null && chicks && toC(form.unitPrice) !== chicks.unitPriceC
  if (chicks && (patch.received != null || priceChanged)) {
    const unitPriceC = form.unitPrice != null ? toC(form.unitPrice) : chicks.unitPriceC
    chicksPatch = { count: received, unitPriceC, totalC: unitPriceC * received }
  }
  return { batch: patch, chicks: chicksPatch }
}
