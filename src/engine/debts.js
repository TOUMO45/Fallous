// What customers owe, what the farm owes, and cash in and out.
// A payment only settles a debt: it never adds revenue or cost.
//   owed to the farm   sales (net), other income
//   owed by the farm   chick purchases, expenses (wages included), feed purchases
// Cash balance = collections − payments − selling costs paid at the sale.
// It is shown apart and labelled «ليس ربحًا».

const RECEIVABLE = { sale: (m) => m.netC, otherIncome: (m) => m.totalC }
const PAYABLE = { chicks: (m) => m.totalC, expense: (m) => m.totalC, feedPurchase: (m) => m.totalC }

export function saleTotals({ kind, count, weightKg, unitPriceC, discountC = 0 }) {
  const grossC = kind === 'head' ? Math.round(unitPriceC * Number(count)) : Math.round(unitPriceC * Number(weightKg))
  return { grossC, netC: grossC - (discountC || 0) }
}

const partyOf = (m) => m.buyer || m.payee || m.supplier || m.label || null

export function debts({ money = [] }, asOf) {
  const live = money.filter((m) => !m.voided)
  const paid = new Map()
  let collectionsC = 0
  let paymentsOutC = 0
  for (const p of live.filter((m) => m.type === 'payment')) {
    paid.set(p.againstId, (paid.get(p.againstId) || 0) + p.amountC)
    if (p.direction === 'in') collectionsC += p.amountC
    else paymentsOutC += p.amountC
  }
  const row = (m, total) => {
    const paidC = paid.get(m.id) || 0
    const dueC = total - paidC
    return {
      id: m.id, type: m.type, category: m.category, party: partyOf(m), batchId: m.batchId || m.allocations?.[0]?.batchId || null,
      shares: m.batchId ? [{ batchId: m.batchId, frac: 1 }]
        : (m.allocations || []).filter((a) => a.batchId && total).map((a) => ({ batchId: a.batchId, frac: (a.amountC || 0) / total })),
      date: m.date, totalC: total, paidC, dueC, dueDate: m.dueDate || null,
      overdue: Boolean(m.dueDate && m.dueDate < asOf && dueC > 0),
    }
  }
  const receivables = live.filter((m) => RECEIVABLE[m.type]).map((m) => row(m, RECEIVABLE[m.type](m)))
  const payables = live.filter((m) => PAYABLE[m.type]).map((m) => row(m, PAYABLE[m.type](m)))
  const sellingCostsC = live.filter((m) => m.type === 'sale').reduce((s, m) => s + (m.sellingCostsC || 0), 0)
  const sum = (list) => list.reduce((s, r) => s + Math.max(0, r.dueC), 0)
  const byDue = (a, b) => Number(b.overdue) - Number(a.overdue) || (a.dueDate || a.date || '').localeCompare(b.dueDate || b.date || '')
  return {
    receivables: receivables.sort(byDue),
    payables: payables.sort(byDue),
    receivableC: sum(receivables),
    payableC: sum(payables),
    collectionsC,
    paymentsOutC,
    sellingCostsC,
    cashC: collectionsC - paymentsOutC - sellingCostsC,
    dueOf: (id) => {
      const all = [...receivables, ...payables]
      return all.find((r) => r.id === id)?.dueC ?? null
    },
  }
}

// One batch's part of a list of debts: a bill shared between batches counts
// only that batch's share of what is owed and paid.
export function debtsOfBatch(rows = [], batchId) {
  return rows.flatMap((r) => {
    const share = (r.shares || []).find((x) => x.batchId === batchId)
    if (!share) return []
    if (share.frac === 1) return [r]
    const part = (c) => Math.round((c || 0) * share.frac)
    return [{ ...r, totalC: part(r.totalC), paidC: part(r.paidC), dueC: part(r.totalC) - part(r.paidC), shared: true }]
  })
}
