import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More } from '../ui/index.jsx'
import { buildFeedPurchase, newId } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { formatNumber } from '../../i18n/format.js'
import { todayAlgiers } from '../../engine/dates.js'
import { FEED_TYPES } from '../../engine/feed.js'
import { useSubmit, FormError, BatchSelect, PhotoField, photoWrites, SaveBar } from './common.jsx'

// «إضافة علف» = buying feed into the store. Optional: issue it straight to a
// batch («شراء واستهلاك للكوطة»): one purchase + one issue, the cost counted once.
export default function FeedPurchaseForm({ open, onClose, onSave, ctx = {}, settings }) {
  const { t, lang } = useI18n()
  const [id] = useState(newId)
  const [f, setF] = useState({
    feedType: ctx.feedType || 'demarrage', bagKg: settings?.bagKgDefault || 50, date: todayAlgiers(),
    alsoIssue: Boolean(ctx.batchId), issueTo: ctx.batchId || '',
  })
  const [photos, setPhotos] = useState([])
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const totalC = f.bags != null && f.bagPrice != null ? Math.round(toC(f.bagPrice) * f.bags) : null
  const totalKg = f.bags != null ? f.bags * (f.bagKg || 0) : null
  const canSave = f.bags > 0 && f.bagPrice != null && (!f.alsoIssue || f.issueTo) && !busy

  const save = () => run(() => [
    ...buildFeedPurchase({ ...f, id, issueTo: f.alsoIssue ? f.issueTo : null }),
    ...photoWrites(id, photos, f.date),
  ], { summaryKey: 'kind.feedIn' })

  return (
    <Sheet open={open} onClose={onClose} title={t('feed.buy')} footer={<SaveBar onClose={onClose} onSave={save} disabled={!canSave} />}>
      <div className="space-y-4">
        <Choice label={t('feed.type')} value={f.feedType} onChange={set('feedType')} options={FEED_TYPES.map((x) => ({ value: x, label: t(`feed.${x}`) }))} />
        <div className="grid grid-cols-2 gap-2">
          <AmountInput label={t('feed.bags')} value={f.bags} onChange={set('bags')} />
          <AmountInput label={t('feed.bagPrice')} value={f.bagPrice} onChange={set('bagPrice')} unit={t('common.dzd')} />
        </div>
        <AmountInput label={t('feed.bagKg')} value={f.bagKg} onChange={set('bagKg')} unit={t('common.kg')} />
        <div className="grid grid-cols-2 gap-2 bg-corn-50 rounded-xl px-3 py-2">
          <div><p className="text-xs text-ink-faint">{t('feed.totalPrice')}</p><p className="font-bold" data-testid="feed-total">{totalC == null ? '—' : formatDZD(totalC, { lang })}</p></div>
          <div><p className="text-xs text-ink-faint">{t('feed.totalKg')}</p><p className="font-bold">{totalKg == null ? '—' : `${formatNumber(totalKg, lang, totalKg % 1 ? 1 : 0)} ${t('common.kg')}`}</p></div>
        </div>
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />

        <label className="flex items-center gap-2 min-h-tap">
          <input type="checkbox" className="w-5 h-5" checked={f.alsoIssue} onChange={(e) => set('alsoIssue')(e.target.checked)} />
          {t('feed.alsoIssue')}
        </label>
        {f.alsoIssue && <BatchSelect value={f.issueTo} onChange={set('issueTo')} />}

        <More>
          <AmountInput label={t('expense.paidNow')} value={f.paidNow} onChange={set('paidNow')} unit={t('common.dzd')} />
          <TextInput label={t('feed.supplier')} value={f.supplier} onChange={set('supplier')} />
          <TextInput label={t('feed.brand')} value={f.brand} onChange={set('brand')} />
          <TextInput label={t('common.notes')} value={f.note} onChange={set('note')} />
          <PhotoField label={t('expense.photo')} photos={photos} onChange={setPhotos} />
        </More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
