// Records of one batch → the list of events the replay understands.
//   receive     the chicks (count, purchase amount)
//   cost        anything charged to the batch: its share of an expense, feed
//               issued (negative for feed returned), wages owed…
//   mortality, exit, sale (count + net amount + selling costs), otherIncome
// Voided records and payments are not events (a payment changes no cost).
// Order: by date; on the same date receive, then costs, then everything else;
// then the order the records were made in.

const RANK = { receive: 0, cost: 1, otherIncome: 2, mortality: 3, exit: 3, sale: 3 }

// A cost paid before the chicks arrive (litter, heating the shed) counts from
// the reception day: it is part of the birds' cost, not a cost after they left.
export function sortEvents(events) {
  const received = events.find((e) => e.kind === 'receive')?.date
  const when = (e) => (received && e.kind !== 'receive' && e.date < received && (e.kind === 'cost' || e.kind === 'otherIncome') ? received : e.date)
  return events.sort((x, y) => {
    const a = { ...x, date: when(x) }
    const b = { ...y, date: when(y) }
    return byDateThenKind(a, b)
  })
}

function byDateThenKind(a, b) {
  return (a.date < b.date ? -1 : a.date > b.date ? 1
    : RANK[a.kind] !== RANK[b.kind] ? RANK[a.kind] - RANK[b.kind]
      : (a.seq || 0) - (b.seq || 0))
}

export function batchEvents(batchId, { batch, ops = [], money = [], feedOpCost = new Map(), withMoney = true }) {
  const ev = []
  const chicks = money.find((m) => m.type === 'chicks' && m.batchId === batchId && !m.voided)
  ev.push({
    kind: 'receive', id: batchId, date: batch.receivedDate, seq: -1, count: Number(batch.received) || 0,
    amountC: withMoney ? (chicks ? chicks.totalC : null) : null, category: 'chicks',
  })

  for (const m of money) {
    if (m.voided) continue
    if (m.type === 'expense') {
      for (const a of m.allocations || []) {
        if (a.batchId === batchId && a.amountC) ev.push({ kind: 'cost', id: m.id, date: m.date, seq: m.seq, amountC: a.amountC, category: m.category })
      }
    } else if (m.type === 'otherIncome' && m.batchId === batchId) {
      ev.push({ kind: 'otherIncome', id: m.id, date: m.date, seq: m.seq, amountC: m.totalC })
    }
  }

  const saleMoney = new Map(money.filter((m) => m.type === 'sale' && !m.voided).map((m) => [m.id, m]))
  for (const o of ops) {
    if (o.voided || o.batchId !== batchId) continue
    switch (o.type) {
      case 'mortality': ev.push({ kind: 'mortality', id: o.id, date: o.date, seq: o.seq, count: Number(o.count) || 0, period: o.period || 'unknown' }); break
      case 'exit': ev.push({ kind: 'exit', id: o.id, date: o.date, seq: o.seq, count: Number(o.count) || 0 }); break
      case 'sale': {
        const m = saleMoney.get(o.id)
        ev.push({
          kind: 'sale', id: o.id, date: o.date, seq: o.seq, count: Number(o.count) || 0, saleKind: o.kind,
          netC: withMoney && m ? m.netC : null, sellingCostsC: withMoney && m ? m.sellingCostsC || 0 : null,
          weightKg: m?.weightKg ?? null,
        })
        break
      }
      case 'feedIssue':
      case 'feedReturn': {
        const c = feedOpCost.get(o.id)
        if (!withMoney) break
        ev.push({ kind: 'cost', id: o.id, date: o.date, seq: o.seq, amountC: c ? c.costC : null, estimated: c?.estimated, category: 'feed', feedType: o.feedType })
        break
      }
      default:
    }
  }
  return sortEvents(ev)
}
