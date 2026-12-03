import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More } from '../ui/index.jsx'
import { CategoryIcon, lookOf } from '../../lib/categoryLook.jsx'
import { buildExpense, newId, EXPENSE_CATEGORIES } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { todayAlgiers } from '../../engine/dates.js'
import AllocationEditor, { allocationCheck } from './AllocationEditor.jsx'
import { useSubmit, FormError, useOpenBatches, PhotoField, photoWrites, SaveBar } from './common.jsx'

// «إضافة مصروف»: category, amount (or quantity × unit price), which batch.
// Feed is bought on its own form (stock); here «العلف» is for other feed costs.
export default function ExpenseForm({ open, onClose, onSave, ctx = {} }) {
  const { t, lang } = useI18n()
  const batches = useOpenBatches()
  const [id] = useState(newId)
  const [f, setF] = useState({ category: ctx.category || '', date: todayAlgiers(), byQty: false })
  const [alloc, setAlloc] = useState(ctx.batchId ? { mode: 'one', batchId: ctx.batchId } : batches.length ? { mode: 'one', batchId: batches[0].id } : { mode: 'farm' })
  const [photos, setPhotos] = useState([])
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const totalC = f.byQty
    ? (f.qty != null && f.unitPrice != null ? Math.round(toC(f.unitPrice) * f.qty) : null)
    : (f.total != null ? toC(f.total) : null)
  const check = useMemo(() => allocationCheck(totalC, alloc), [totalC, alloc])
  const remainingC = totalC != null ? totalC - toC(f.paidNow || 0) : null
  const canSave = f.category && totalC > 0 && check.ok && (f.category !== 'other' || f.label?.trim()) && !busy

  const save = () => run(() => [
    ...buildExpense({ ...f, id, qty: f.byQty ? f.qty : null, unitPrice: f.byQty ? f.unitPrice : null, total: f.byQty ? null : f.total, allocations: check.lines }),
    ...photoWrites(id, photos, f.date),
  ], { summaryKey: 'kind.expense' })

  return (
    <Sheet open={open} onClose={onClose} title={t('expense.title')} footer={<SaveBar onClose={onClose} onSave={save} disabled={!canSave} />}>
      <div className="space-y-4">
        <fieldset>
          <legend className="label">{t('exp.chooseCategory')}</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {EXPENSE_CATEGORIES.map((c) => {
              const on = f.category === c
              const { color } = lookOf(c)
              return (
                <button key={c} type="button" role="radio" aria-checked={on} aria-label={t(`cat.${c}`)} onClick={() => set('category')(c)}
                  className={`min-h-[84px] rounded-2xl border-2 bg-white flex flex-col items-center justify-center gap-1 p-1.5 transition ${on ? '' : 'border-cream-200'}`}
                  style={on ? { borderColor: color, backgroundColor: `${color}14` } : undefined}>
                  <CategoryIcon category={c} />
                  <span className="text-sm font-bold leading-tight text-center" style={on ? { color } : undefined}>{t(`catShort.${c}`)}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
        {f.category === 'other'
          ? <TextInput label={t('expense.otherLabel')} value={f.label} onChange={set('label')} />
          : <TextInput label={t('expense.label')} value={f.label} onChange={set('label')} />}

        <Choice value={f.byQty ? 'qty' : 'direct'} onChange={(v) => set('byQty')(v === 'qty')}
          options={[{ value: 'direct', label: t('expense.direct') }, { value: 'qty', label: t('expense.byQty') }]} />
        {f.byQty ? (
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t(`qtyHint.${f.category === 'heating' || f.category === 'litter' ? f.category : 'default'}`)} value={f.qty} onChange={set('qty')} />
            <AmountInput label={t('expense.unitPrice')} value={f.unitPrice} onChange={set('unitPrice')} unit={t('common.dzd')} />
          </div>
        ) : (
          <AmountInput label={t('expense.amount')} value={f.total} onChange={set('total')} unit={t('common.dzd')} />
        )}
        <div className="flex items-center justify-between bg-corn-50 rounded-xl px-3 py-2">
          <span className="font-semibold">{t('common.total')}</span>
          <span className="text-lg font-bold" data-testid="expense-total">{totalC == null ? '—' : formatDZD(totalC, { lang })}</span>
        </div>

        <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
        <AllocationEditor batches={batches} totalC={totalC} value={alloc} onChange={setAlloc} />

        <More>
          <AmountInput label={t('expense.paidNow')} value={f.paidNow} onChange={set('paidNow')} unit={t('common.dzd')}
            hint={remainingC != null && f.paidNow ? `${t('common.remaining')}: ${formatDZD(remainingC, { lang })}` : undefined} />
          <TextInput label={t('expense.payee')} value={f.payee} onChange={set('payee')} />
          {f.category === 'heating' && <TextInput label={t('expense.heatingSource')} value={f.unit} onChange={set('unit')} />}
          {(f.category === 'electricity' || f.category === 'rent' || f.category === 'water') && (
            <div className="grid grid-cols-2 gap-2">
              <DateInput label={t('expense.periodFrom')} value={f.periodFrom} onChange={set('periodFrom')} />
              <DateInput label={t('expense.periodTo')} value={f.periodTo} onChange={set('periodTo')} />
            </div>
          )}
          <TextInput label={t('common.notes')} value={f.note} onChange={set('note')} />
          <PhotoField label={t('expense.photo')} photos={photos} onChange={setPhotos} />
        </More>
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
