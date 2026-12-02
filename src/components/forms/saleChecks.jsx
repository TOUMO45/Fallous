import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm } from '../../data/useFarm.jsx'
import { Notice } from '../ui/index.jsx'
import { lastAvgBefore } from '../../engine/performance.js'

// Checks inside the sale form (spec §17.3 and §17.13):
// - next to the weight: «تقديري: العدد × آخر متوسط = …», never written into the field;
//   a weighed weight far from it must be confirmed;
// - a medicine withdrawal still running must be acknowledged (Task 16 adds it).
// Calls onGate({ ok, withdrawalAcknowledged }).
export function SaleChecks({ form, settings, onGate }) {
  const { t, num } = useI18n()
  const { data } = useFarm()
  const [weightOk, setWeightOk] = useState(false)

  const weights = data.ops.filter((o) => o.batchId === form.batchId && o.type === 'weight')
  const last = form.batchId ? lastAvgBefore(weights, form.date) : null
  const estimateKg = last && form.count > 0 ? (form.count * last.avgG) / 1000 : null
  const tolerance = Number(settings?.saleWeightTolerancePct ?? 20)
  const far = form.kind === 'liveKg' && estimateKg && form.weightKg > 0 && Math.abs(form.weightKg - estimateKg) / estimateKg * 100 > tolerance

  useEffect(() => { setWeightOk(false) }, [form.weightKg, form.count, form.batchId])
  useEffect(() => { onGate({ ok: !far || weightOk }) }, [far, weightOk, onGate])

  return (
    <>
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
