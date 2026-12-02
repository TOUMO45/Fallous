import { useState } from 'react'
import { Sun, Moon, HelpCircle } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More, Notice } from '../ui/index.jsx'
import { buildMortality, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { checkCount, unusualMortality, mortalityStats } from '../../engine/checks.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, PhotoField, photoWrites, SaveBar } from './common.jsx'

// «تسجيل نفوق»: how many, day / night / unknown. When the dead were found and
// what was seen are optional; a suspected cause and a vet's diagnosis are
// separate fields. The app never names a disease.
export default function MortalityForm({ open, onClose, onSave, ctx = {}, settings }) {
  const { t, num } = useI18n()
  const { data, engine } = useFarm()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', period: ctx.period || 'day', date: todayAlgiers(), count: ctx.count ?? null })
  const [photos, setPhotos] = useState([])
  const [askedHint, setAskedHint] = useState(null)
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => { setAskedHint(null); setF((x) => ({ ...x, [k]: v })) }

  const live = f.batchId ? engine.batches[f.batchId]?.live ?? null : null
  const countErr = f.count != null ? checkCount({ count: f.count, live }) : null
  const batch = data.batches.find((b) => b.id === f.batchId)
  const canSave = f.batchId && f.count > 0 && !countErr && !busy

  function save() {
    if (!askedHint && batch) {
      const stats = mortalityStats(data.ops, batch, f.date, settings)
      const hint = unusualMortality({ count: f.count, recentDaily: stats.recentDaily, factor: settings.unusualFactor })
      if (hint) { setAskedHint(hint); return }
    }
    run(() => [...buildMortality({ ...f, id, live }), ...photoWrites(id, photos, f.date)], { summaryKey: 'kind.mortality' })
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('actions.mortality')}
      footer={<SaveBar onClose={onClose} onSave={save} disabled={!canSave} label={askedHint ? t('common.yesSave') : undefined} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        {live != null && <p className="text-sm text-ink-soft">{t('common.liveCount', { n: num(live) })}</p>}
        <AmountInput label={t('mortality.count')} value={f.count} onChange={set('count')} error={countErr ? t(countErr, { live }) : null} />
        <Choice label={t('mortality.period')} value={f.period} onChange={set('period')} options={[
          { value: 'day', label: t('mortality.day'), icon: Sun },
          { value: 'night', label: t('mortality.night'), icon: Moon },
          { value: 'unknown', label: t('mortality.unknown'), icon: HelpCircle },
        ]} />
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <More>
          <TextInput label={t('mortality.foundTime')} type="time" value={f.foundTime} onChange={set('foundTime')} className="input num"
            hint={t('mortality.foundTimeHint')} />
          <TextInput label={t('mortality.notes')} value={f.notes} onChange={set('notes')} />
          <TextInput label={t('mortality.suspectedCause')} value={f.suspectedCause} onChange={set('suspectedCause')} />
          <TextInput label={t('mortality.vetDiagnosis')} value={f.vetDiagnosis} onChange={set('vetDiagnosis')} />
          <PhotoField label={t('mortality.photo')} photos={photos} onChange={setPhotos} />
        </More>
        {askedHint && <Notice tone="warn" title={t('common.areYouSure')}>{t(askedHint)}</Notice>}
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
