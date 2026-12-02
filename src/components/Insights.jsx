import { useI18n } from '../i18n/I18nProvider.jsx'
import { biggestCost, perBirdChange, mortalityImpact } from '../engine/analytics.js'
import { formatDZD } from '../engine/money.js'

// Plain sentences from the numbers (requirements §16). A biggest cost is a
// fact, not a judgement; nothing is said when the data is not there.
export default function Insights({ result }) {
  const { t, lang, num } = useI18n()
  const money = (c, d = 0) => formatDZD(c, { lang, decimals: d })
  const lines = []
  const big = biggestCost(result)
  if (big) lines.push(t('insight.biggest', { cat: big.category === 'chicks' ? t('kind.chicks') : t(`cat.${big.category}`), amount: money(big.amountC), pct: num(big.pct, 1) }))
  const change = perBirdChange(result)
  if (change) lines.push(t(change.toC >= change.fromC ? 'insight.perBirdUp' : 'insight.perBirdDown', { from: money(change.fromC, 2), to: money(change.toC, 2) }))
  const m = mortalityImpact(result)
  if (m) lines.push(t('insight.mortality', { without: money(m.perBirdWithoutDeathsC, 2), now: money(m.perBirdC, 2), delta: money(m.deltaC, 2) }))
  if (!lines.length) return null
  return (
    <section className="card space-y-1">
      <h3 className="font-bold">{t('insight.title')}</h3>
      <ul className="list-disc ps-5 text-sm space-y-1">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
    </section>
  )
}
