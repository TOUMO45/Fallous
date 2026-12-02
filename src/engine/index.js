// One call that turns all the farm's records into every number the app shows.
// Pages never compute; they read computeFarm's result (via useFarm().engine).
import { replayFeed } from './feed.js'
import { batchEvents } from './events.js'
import { replayBatch, batchStatus } from './batch.js'
import { debts } from './debts.js'
import { performance, growth } from './performance.js'
import { readiness } from './readiness.js'

export function computeFarm(data, { asOf, settings, withMoney }) {
  const ops = data.ops || []
  const money = withMoney ? data.money || [] : []
  const feed = replayFeed({ ops, money }, settings)
  const batches = {}
  for (const batch of data.batches || []) {
    if (batch.voided) continue
    const events = batchEvents(batch.id, { batch, ops, money, feedOpCost: feed.opCost, withMoney })
    const result = replayBatch(events, { withMoney })
    result.feed = feed.perBatch[batch.id] || {}
    const weights = ops.filter((o) => o.batchId === batch.id && o.type === 'weight' && !o.voided)
    result.readiness = readiness({
      batch, result, weights, settings, asOf,
      treatments: ops.filter((o) => o.batchId === batch.id && o.type === 'treatment' && !o.voided),
      healthNotes: ops.filter((o) => o.batchId === batch.id && o.type === 'healthNote' && !o.voided),
    })
    result.status = batchStatus(result, batch, result.readiness)
    result.growth = growth(weights, batch)
    result.performance = performance({
      batch, result, feedBatch: result.feed, weights,
      sales: money.length ? money.filter((m) => m.type === 'sale' && m.batchId === batch.id && !m.voided)
        : ops.filter((o) => o.type === 'sale' && o.batchId === batch.id && !o.voided),
    })
    batches[batch.id] = result
  }
  return { asOf, feed, batches, debts: withMoney ? debts({ money }, asOf) : null }
}
