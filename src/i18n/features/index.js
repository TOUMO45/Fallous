// Every feature file exports { ar: {...}, fr: {...} } with the same keys.
import batch from './batch.js'
import farm from './farm.js'
import money from './money.js'
import finance from './finance.js'
import daily from './daily.js'
import sales from './sales.js'
import closing from './closing.js'
import growth from './growth.js'
import health from './health.js'
import alerts from './alerts.js'
import voice from './voice.js'
import dashboard from './dashboard.js'
import report from './report.js'
import settings from './settings.js'
import access from './access.js'
import home from './home.js'
import expenses from './expenses.js'
import voiceFlow from './voiceFlow.js'
import batchActions from './batchActions.js'
import advisor from './advisor.js'
import recovery from './recovery.js'

export default [batch, farm, money, finance, daily, sales, closing, growth, health, alerts, voice, dashboard, report, settings, access, home, expenses, voiceFlow, batchActions, advisor, recovery]

// Deep merge: two feature files may add keys to the same section.
export function mergeDeep(...objs) {
  const out = {}
  for (const o of objs) {
    for (const [k, v] of Object.entries(o || {})) {
      out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' ? mergeDeep(out[k], v) : v
    }
  }
  return out
}
