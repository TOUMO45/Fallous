import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm } from '../../data/useFarm.jsx'
import { Notice } from '../ui/index.jsx'
import { lastAvgBefore } from '../../engine/performance.js'
import { saleWithdrawalWarning } from '../../engine/readiness.js'

// Checks inside the sale form (spec §17.3 and §17.13):
// - next to the weight: «تقديري: العدد × آخر متوسط = …», never written into the field;
//   a weighed weight far from it must be confirmed;
// - a medicine withdrawal still running (or of unknown length) must be acknowledged;
//   the acknowledgement is written to the audit with the sale.
// Calls onGate({ ok, withdrawalAcknowledged }).
export function SaleChecks({ form, settings, onGate }) {
  const { t, num, dateTime } = useI18n()
  const { data, engine } = useFarm()
  const [weightOk, setWeightOk] = useState(false)
  const [ack, setAck] = useState(false)
  const warn = form.batchId ? saleWithdrawalWarning(engine.batches[form.batchId]?.readiness, form.date) : null

  const weights = data.ops.filter((o) => o.batchId === form.batchId && o.type === 'weight')
  const last = form.batchId ? lastAvgBefore(weights, form.date) : null
  const estimateKg = last && form.count > 0 ? (form.count * last.avgG) / 1000 : null
  const tolerance = Number(settings?.saleWeightTolerancePct ?? 20)
  const far = form.kind === 'liveKg' && estimateKg && form.weightKg > 0 && Math.abs(form.weightKg - estimateKg) / estimateKg * 100 > tolerance

  useEffect(() => { setWeightOk(false) }, [form.weightKg, form.count, form.batchId])
  useEffect(() => { setAck(false) }, [form.batchId, form.date])
  const hasWarn = Boolean(warn)
  const isFar = Boolean(far)
  useEffect(() => { onGate({ ok: (!isFar || weightOk) && (!hasWarn || ack), withdrawalAcknowledged: hasWarn && ack }) }, [isFar, weightOk, hasWarn, ack, onGate])

  return (
    <>
      {warn && (
        <Notice tone="alert" title={warn.until ? t('ready.withdrawalRunning') : t('ready.checkWithdrawal')}>
          {warn.until && <p>{t('sale.withdrawalUntil', { date: dateTime(warn.until) })}</p>}
          {warn.items.map((i) => <p key={i.id}>{i.product}: {dateTime(i.until)}</p>)}
          {warn.unknownItems.map((i) => <p key={i.id}>{i.product}: {t('ready.checkWithdrawal')}</p>)}
          <p className="mt-1">{form.kind === 'liveKg' || form.kind === 'head' ? t('sale.withdrawalLive') : t('sale.withdrawalSlaughter')}</p>
          <label className="flex items-center gap-2 min-h-tap font-semibold">
            <input type="checkbox" className="w-5 h-5" checked={ack} onChange={(e) => setAck(e.target.checked)} />
            {t('sale.withdrawalAck')}
          </label>
        </Notice>
      )}
      {form.kind === 'liveKg' && estimateKg != null && (
        <p className="text-sm text-ink-soft">{t('sale.estimate', { n: num(form.count), avg: `${num(last.avgG)} ${t('common.g')}`, kg: `${num(estimateKg)} ${t('common.kg')}` })}</p>
      )}
      {far && (
        <Notice tone="warn" title={t('hint.saleWeight')}>
          <label className="flex items-center gap-2 min-h-tap">
            <input type="checkbox" className="w-5 h-5" checked={weightOk} onChange={(e) => setWeightOk(e.target.checked)} />
            {t('sale.weightConfirm')}
          </label>
        </Notice>
      )}
    </>
  )
}
