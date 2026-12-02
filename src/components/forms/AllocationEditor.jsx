import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Choice, AmountInput, Select } from '../ui/index.jsx'
import { formatDZD, toC } from '../../engine/money.js'

// Which batch(es) carry a cost.
//   { mode: 'one', batchId }                     all on one batch
//   { mode: 'split', unit: 'amount'|'pct', lines: [{batchId, amount|pct}] }
//   { mode: 'farm' }                             general farm cost, on no batch
// allocationCheck() says whether it adds up and gives the builder's lines.
export function allocationCheck(totalC, value) {
  if (!value || value.mode === 'farm') return { ok: true, lines: [], diffC: 0 }
  if (value.mode === 'one') return { ok: Boolean(value.batchId), lines: value.batchId ? [{ batchId: value.batchId, pct: 100 }] : [], diffC: 0 }
  const unit = value.unit || 'amount'
  const lines = (value.lines || []).filter((l) => l.batchId && Number(l[unit === 'pct' ? 'pct' : 'amount']) > 0)
  if (unit === 'pct') {
    const pct = lines.reduce((s, l) => s + Number(l.pct), 0)
    return { ok: lines.length > 0 && Math.abs(pct - 100) < 0.001, lines: lines.map((l) => ({ batchId: l.batchId, pct: Number(l.pct) })), diffPct: 100 - pct }
  }
  const usedC = lines.reduce((s, l) => s + toC(l.amount), 0)
  const diffC = (totalC || 0) - usedC
  return { ok: lines.length > 0 && diffC === 0 && totalC > 0, lines: lines.map((l) => ({ batchId: l.batchId, amount: Number(l.amount) })), diffC }
}

export default function AllocationEditor({ batches, totalC, value, onChange, allowFarm = true }) {
  const { t, lang } = useI18n()
  const mode = value?.mode || 'one'
  const unit = value?.unit || 'amount'
  const check = allocationCheck(totalC, value)
  const lineFor = (id) => (value.lines || []).find((l) => l.batchId === id) || { batchId: id }
  const setLine = (id, key, v) => {
    const lines = batches.map((b) => (b.id === id ? { ...lineFor(b.id), [key]: v } : lineFor(b.id)))
    onChange({ ...value, lines })
  }

  const modes = [
    { value: 'one', label: t('alloc.one') },
    ...(batches.length > 1 ? [{ value: 'split', label: t('alloc.split') }] : []),
    ...(allowFarm ? [{ value: 'farm', label: t('alloc.farm') }] : []),
  ]

  return (
    <div className="space-y-2">
      <Choice label={t('alloc.title')} value={mode} options={modes}
        onChange={(m) => onChange(m === 'split' ? { mode: m, unit: 'amount', lines: batches.map((b) => ({ batchId: b.id })) } : { mode: m, batchId: value?.batchId || batches[0]?.id })} />

      {mode === 'one' && (
        <Select label={t('batch.title')} value={value?.batchId || ''} onChange={(v) => onChange({ ...value, batchId: v })}
          options={[{ value: '', label: '—' }, ...batches.map((b) => ({ value: b.id, label: b.name }))]} />
      )}

      {mode === 'split' && (
        <div className="space-y-2 bg-white rounded-xl p-3 border border-ink/10">
          <Choice value={unit} onChange={(u) => onChange({ ...value, unit: u })}
            options={[{ value: 'amount', label: t('alloc.byAmount') }, { value: 'pct', label: t('alloc.byPct') }]} />
          {batches.map((b) => (
            <AmountInput key={b.id} label={b.name} value={lineFor(b.id)[unit === 'pct' ? 'pct' : 'amount'] ?? null}
              onChange={(v) => setLine(b.id, unit === 'pct' ? 'pct' : 'amount', v)} unit={unit === 'pct' ? '%' : t('common.dzd')} />
          ))}
          <p data-testid="alloc-diff" className={`text-sm font-semibold ${check.ok ? 'text-leaf-700' : 'text-alert-700'}`}>
            {check.ok
              ? t('alloc.ok')
              : unit === 'pct'
                ? t('alloc.diffPct', { n: (check.diffPct ?? 100).toFixed(2).replace(/\.00$/, '') })
                : t('alloc.diff', { amount: formatDZD(check.diffC, { lang }) })}
          </p>
        </div>
      )}

      {mode === 'farm' && <p className="text-sm text-ink-faint">{t('alloc.farmHint')}</p>}
    </div>
  )
}
