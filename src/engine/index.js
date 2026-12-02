// One call that turns all the farm's records into every number the app shows.
// Pages never compute; they read computeFarm's result (via useFarm().engine).
import { replayFeed } from './feed.js'
import { batchEvents } from './events.js'
import { replayBatch, batchStatus } from './batch.js'
import { debts } from './debts.js'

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
    result.status = batchStatus(result, batch)
    batches[batch.id] = result
  }
  return { asOf, feed, batches, debts: withMoney ? debts({ money }, asOf) : null }
}
