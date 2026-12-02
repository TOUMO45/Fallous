import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More } from '../ui/index.jsx'
import { buildFeedMove, newId } from '../../data/records.js'
import { todayAlgiers } from '../../engine/dates.js'
import { FEED_TYPES } from '../../engine/feed.js'
import { feedStageOn } from '../../engine/feedPlan.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, SaveBar } from './common.jsx'

// Feed leaving the store for a batch, coming back, lost, or a count of what is
// left in the shed. Workers use this too (quantities only, never prices).
const TITLES = { feedIssue: 'feed.issue', feedReturn: 'feed.ret', feedDamage: 'feed.damage', feedLeft: 'feed.left' }

export default function FeedMoveForm({ open, onClose, onSave, ctx = {}, settings }) {
  const { t } = useI18n()
  const { data } = useFarm()
  const kind = ctx.kind || 'feedIssue'
  const batch = data.batches.find((b) => b.id === ctx.batchId)
  const [id] = useState(newId)
  const [f, setF] = useState({
    batchId: ctx.batchId || '', date: todayAlgiers(), unit: 'bags', bagKg: settings?.bagKgDefault || 50,
    feedType: ctx.feedType || feedStageOn(batch, todayAlgiers()) || 'demarrage',
    inStore: kind === 'feedDamage' && !ctx.batchId,
  })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const kg = f.unit === 'kg' ? f.kg : (f.bags != null ? f.bags * (f.bagKg || 0) : null)
  const needsBatch = !(kind === 'feedDamage' && f.inStore)
  const canSave = (kg > 0 || (kind === 'feedLeft' && kg === 0)) && (!needsBatch || f.batchId) && !busy

  const save = () => run(() => buildFeedMove({
    id, kind, feedType: f.feedType, date: f.date, note: f.note,
    batchId: needsBatch ? f.batchId : null,
    kg: f.unit === 'kg' ? f.kg : null, bags: f.unit === 'bags' ? f.bags : null, bagKg: f.bagKg,
  }), { summaryKey: `kind.${kind}` })

  return (
    <Sheet open={open} onClose={onClose} title={t(TITLES[kind])} footer={<SaveBar onClose={onClose} onSave={save} disabled={!canSave} />}>
      <div className="space-y-4">
        {kind === 'feedDamage' && (
          <Choice value={f.inStore ? 'store' : 'batch'} onChange={(v) => set('inStore')(v === 'store')}
            options={[{ value: 'store', label: t('feed.inStore') }, { value: 'batch', label: t('batch.title') }]} />
        )}
        {needsBatch && <BatchSelect value={f.batchId} onChange={set('batchId')} />}
        <Choice label={t('feed.type')} value={f.feedType} onChange={set('feedType')} options={FEED_TYPES.map((x) => ({ value: x, label: t(`feed.${x}`) }))} />
        <Choice value={f.unit} onChange={set('unit')} options={[{ value: 'bags', label: t('feed.byBags') }, { value: 'kg', label: t('feed.byKg') }]} />
        {f.unit === 'bags' ? (
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t('feed.bags')} value={f.bags} onChange={set('bags')} hint={kg ? `= ${kg} ${t('common.kg')}` : undefined} />
            <AmountInput label={t('feed.bagKg')} value={f.bagKg} onChange={set('bagKg')} unit={t('common.kg')} />
          </div>
        ) : (
          <AmountInput label={t('feed.kg')} value={f.kg} onChange={set('kg')} unit={t('common.kg')} />
        )}
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <More><TextInput label={t('common.notes')} value={f.note} onChange={set('note')} /></More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
