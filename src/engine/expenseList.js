// Every spending of the farm as one list: the chicks of each batch, feed
// bought for the store, and expenses (shared or not). Newest first. With a
// batch filter, the amount shown is that batch's share.
const live = (list = []) => list.filter((m) => !m.voided)

function row(m) {
  if (m.type === 'chicks') return { id: m.id, type: m.type, category: 'chicks', amountC: m.totalC, totalC: m.totalC, date: m.date, batchIds: m.batchId ? [m.batchId] : [], label: m.supplier || '', shares: m.batchId ? { [m.batchId]: m.totalC } : {} }
  if (m.type === 'feedPurchase') return { id: m.id, type: m.type, category: 'feed', amountC: m.totalC, totalC: m.totalC, date: m.date, batchIds: [], label: m.supplier || '', feedType: m.feedType, bags: m.bags, shares: {} }
  if (m.type === 'expense') {
    const shares = {}
    for (const a of m.allocations || []) if (a.batchId) shares[a.batchId] = (shares[a.batchId] || 0) + (a.amountC || 0)
    return { id: m.id, type: m.type, category: m.category || 'other', amountC: m.totalC, totalC: m.totalC, date: m.date, batchIds: Object.keys(shares), label: m.label || m.payee || '', shares }
  }
  return null
}

export function expenseRows(money = [], { batchId = null, category = null } = {}) {
  return live(money)
    .map(row)
    .filter(Boolean)
    .filter((r) => !category || r.category === category)
    .filter((r) => !batchId || r.shares[batchId] != null)
    .map((r) => (batchId ? { ...r, amountC: r.shares[batchId] } : r))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.seq || 0) - (a.seq || 0))
}

export function expenseSummary(rows) {
  const totalC = rows.reduce((s, r) => s + (r.amountC || 0), 0)
  const by = new Map()
  for (const r of rows) by.set(r.category, (by.get(r.category) || 0) + (r.amountC || 0))
  const byCategory = [...by.entries()]
    .map(([category, amountC]) => ({ category, amountC, pct: totalC > 0 ? (amountC / totalC) * 100 : 0 }))
    .sort((a, b) => b.amountC - a.amountC)
  return { totalC, count: rows.length, byCategory }
}
