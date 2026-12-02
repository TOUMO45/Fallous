import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More, Notice } from '../ui/index.jsx'
import { buildSale, newId } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { saleTotals } from '../../engine/debts.js'
import { checkCount } from '../../engine/checks.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, BatchSelect, PhotoField, photoWrites, SaveBar } from './common.jsx'
import { SaleChecks } from './saleChecks.jsx'

// «تسجيل بيع»: by the head, by live kg, or by weight after slaughter (marked
// clearly). The number of birds is always required; the kg are the weighed kg.
export default function SaleForm({ open, onClose, onSave, ctx = {}, settings }) {
  const { t, lang, num } = useI18n()
  const { engine } = useFarm()
  const [id] = useState(newId)
  const [f, setF] = useState({ batchId: ctx.batchId || '', kind: 'liveKg', date: todayAlgiers() })
  const [photos, setPhotos] = useState([])
  const [gate, setGate] = useState({ ok: true }) // from SaleChecks: withdrawal / weight confirmations
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const live = f.batchId ? engine.batches[f.batchId]?.live ?? null : null
  const countErr = f.count != null ? checkCount({ count: f.count, live }) : null
  const byKg = f.kind !== 'head'
  const totals = f.unitPrice != null && f.count > 0 && (!byKg || f.weightKg > 0)
    ? saleTotals({ kind: f.kind, count: f.count, weightKg: f.weightKg, unitPriceC: toC(f.unitPrice), discountC: toC(f.discount || 0) })
    : null
  const canSave = f.batchId && f.count > 0 && !countErr && (!byKg || f.weightKg > 0) && f.unitPrice > 0 && gate.ok && !busy

  const save = () => run(() => [
    ...buildSale({ ...f, id, live, withdrawalAcknowledged: gate.withdrawalAcknowledged }),
    ...photoWrites(id, photos, f.date),
    // selling while a withdrawal runs is allowed only knowingly, and kept in the audit
    ...(gate.withdrawalAcknowledged ? [{ col: 'audit', id: `${id}-wd`, data: { action: 'create', col: 'ops', recordId: id, reason: 'withdrawalAcknowledged', date: f.date } }] : []),
  ], { summaryKey: 'kind.sale' })

  return (
    <Sheet open={open} onClose={onClose} title={t('actions.sale')} footer={<SaveBar onClose={onClose} onSave={save} disabled={!canSave} />}>
      <div className="space-y-4">
        <BatchSelect value={f.batchId} onChange={set('batchId')} />
        {live != null && <p className="text-sm text-ink-soft">{t('common.liveCount', { n: num(live) })}</p>}
        <Choice label={t('sale.kind')} value={f.kind} onChange={set('kind')} options={[
          { value: 'head', label: t('sale.head') }, { value: 'liveKg', label: t('sale.liveKg') }, { value: 'slaughterKg', label: t('sale.slaughterKg') },
        ]} />
        {f.kind === 'slaughterKg' && <Notice tone="info">{t('sale.slaughterNote')}</Notice>}
        <AmountInput label={t('sale.count')} value={f.count} onChange={set('count')} error={countErr ? t(countErr, { live }) : null} />
        {byKg && <AmountInput label={f.kind === 'liveKg' ? t('sale.weightLive') : t('sale.weightSlaughter')} value={f.weightKg} onChange={set('weightKg')} unit={t('common.kg')} />}
        <AmountInput label={byKg ? t('sale.pricePerKg') : t('sale.pricePerHead')} value={f.unitPrice} onChange={set('unitPrice')} unit={t('common.dzd')} />
        <div className="flex items-center justify-between bg-corn-50 rounded-xl px-3 py-2">
          <span className="font-semibold">{t('common.total')}</span>
          <span className="text-lg font-bold">{totals ? formatDZD(totals.netC, { lang }) : '—'}</span>
        </div>
        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <AmountInput label={t('sale.paidNow')} value={f.paidNow} onChange={set('paidNow')} unit={t('common.dzd')}
          hint={totals && f.paidNow ? `${t('common.remaining')}: ${formatDZD(totals.netC - toC(f.paidNow), { lang })}` : undefined} />

        <SaleChecks form={f} settings={settings} onGate={setGate} />

        <More>
          <TextInput label={t('sale.buyer')} value={f.buyer} onChange={set('buyer')} />
          <TextInput label={t('sale.buyerPhone')} value={f.buyerPhone} onChange={set('buyerPhone')} inputMode="tel" className="input num" />
          <AmountInput label={t('sale.discount')} value={f.discount} onChange={set('discount')} unit={t('common.dzd')} />
          <AmountInput label={t('sale.sellingCosts')} value={f.sellingCosts} onChange={set('sellingCosts')} unit={t('common.dzd')} hint={t('sale.sellingCostsHint')} />
          <DateInput label={t('sale.dueDate')} value={f.dueDate} onChange={set('dueDate')} />
          <TextInput label={t('common.notes')} value={f.note} onChange={set('note')} />
          <PhotoField label={t('sale.receipt')} photos={photos} onChange={setPhotos} />
        </More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
