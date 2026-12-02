import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More, Notice, Field } from '../ui/index.jsx'
import { buildWeight, newId, parseWeights } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { weightStats, lastAvgBefore } from '../../engine/performance.js'
import { unusualWeight } from '../../engine/checks.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// «تسجيل وزن»: a sample (how many birds, total kg) or each bird's weight.
// The average shows while typing; a lower average than last time is asked about.
export default function WeightForm({ open, onClose, onSave, ctx = {} }) {
  const { t, num } = useI18n()
  const { data } = useFarm()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', date: todayAlgiers(), mode: 'total', unit: 'kg', individualText: '' })
  const [asked, setAsked] = useState(null)
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => { setAsked(null); setF((x) => ({ ...x, [k]: v })) }

  const stats = useMemo(() => {
    if (f.mode === 'individual') {
      const list = parseWeights(f.individualText, f.unit)
      return list.length ? weightStats({ individualG: list }) : null
    }
    return f.sampleCount > 0 && f.totalKg > 0 ? weightStats({ sampleCount: f.sampleCount, sampleTotalG: f.totalKg * 1000 }) : null
  }, [f])
  const weights = data.ops.filter((o) => o.batchId === f.batchId && o.type === 'weight')
  const prev = f.batchId ? lastAvgBefore(weights, f.date) : null

  function save() {
    if (!asked && stats) {
      const hint = unusualWeight({ avgG: stats.avgG, previousAvgG: prev?.avgG })
      if (hint) { setAsked(hint); return }
    }
    run(() => buildWeight({ ...f, id }), { summaryKey: 'kind.weight' })
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('actions.weight')}
      footer={<SaveBar onClose={onClose} onSave={save} disabled={!f.batchId || !stats || busy} label={asked ? t('common.yesSave') : undefined} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        <Choice value={f.mode} onChange={set('mode')} options={[{ value: 'total', label: t('weight.byTotal') }, { value: 'individual', label: t('weight.byBird') }]} />
        {f.mode === 'total' ? (
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t('weight.sampleCount')} value={f.sampleCount} onChange={set('sampleCount')} unit={t('common.birds')} />
            <AmountInput label={t('weight.totalKg')} value={f.totalKg} onChange={set('totalKg')} unit={t('common.kg')} />
          </div>
        ) : (
          <>
            <Choice value={f.unit} onChange={set('unit')} options={[{ value: 'kg', label: t('common.kg') }, { value: 'g', label: t('common.g') }]} />
            <Field label={t('weight.eachBird')} hint={t('weight.eachBirdHint')}>
              <textarea className="input min-h-[96px] tabular-nums" value={f.individualText} onChange={(e) => set('individualText')(e.target.value)} aria-label={t('weight.eachBird')} />
            </Field>
          </>
        )}
        {stats && (
          <div className="bg-corn-50 rounded-xl px-3 py-2 text-sm space-y-0.5">
            <p><b>{t('weight.avg')}: {num(stats.avgG)} {t('common.g')}</b> ({num(stats.n)} {t('common.birds')})</p>
            {stats.uniformityPct != null && <p>{t('weight.uniformity')}: {num(stats.uniformityPct, 1)} % · CV: {num(stats.cvPct, 1)} %</p>}
            {prev && <p className="text-ink-faint">{t('weight.previous')}: {num(prev.avgG)} {t('common.g')}</p>}
          </div>
        )}
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <More>
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t('weight.temp')} value={f.tempC} onChange={set('tempC')} unit="°C" />
            <AmountInput label={t('weight.humidity')} value={f.humidityPct} onChange={set('humidityPct')} unit="%" />
          </div>
          <TextInput label={t('weight.notes')} value={f.notes} onChange={set('notes')} />
        </More>
        {asked && <Notice tone="warn" title={t('common.areYouSure')}>{t(asked)}</Notice>}
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
