import { useState } from 'react'
import { Undo2, Ban } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Confirm, Badge } from './ui/index.jsx'
import { undoable } from '../engine/undo.js'
import { formatDZD } from '../engine/money.js'

// A list of records with what each one says, and the two ways to take one
// back: «تراجع» (its author, within settings.undoMinutes) or «إلغاء العملية»
// (owner, with a reason, kept in the audit). Nothing is ever deleted.
export function describeRecord(r, t, num, lang) {
  switch (r.type) {
    case 'mortality': return `${t('kind.mortality')} · ${num(r.count)} · ${t(`mortality.${r.period || 'unknown'}`)}`
    case 'exit': return `${t('kind.exit')} · ${num(r.count)} · ${r.reason}`
    case 'sale': return `${t('kind.sale')} · ${num(r.count)}${r.netC != null ? ` · ${formatDZD(r.netC, { lang })}` : ''}`
    case 'weight': return `${t('kind.weight')} · ${r.sampleCount > 0 ? `${num(r.sampleTotalG / r.sampleCount)} ${t('common.g')}` : ''} (${num(r.sampleCount)})`
    case 'feedIn': return `${t('kind.feedIn')} · ${t(`feed.${r.feedType}`)} · ${num(r.bags)} ${t('common.bags')}`
    case 'feedIssue':
    case 'feedReturn':
    case 'feedDamage':
    case 'feedLeft': return `${t(`kind.${r.type}`)} · ${t(`feed.${r.feedType}`)} · ${num(r.kg, r.kg % 1 ? 1 : 0)} ${t('common.kg')}`
    case 'vaccination': return `${t('kind.vaccination')} · ${r.vaccineName || ''} · ${num(r.count)}`
    case 'treatment': return `${t('kind.treatment')} · ${r.product}`
    case 'healthNote': return `${t('kind.healthNote')} · ${r.text}`
    case 'expense': return `${t(`cat.${r.category}`)}${r.label ? ` · ${r.label}` : ''} · ${formatDZD(r.totalC, { lang })}`
    case 'payment': return `${r.direction === 'in' ? t('kind.collection') : t('kind.payment')} · ${formatDZD(r.amountC, { lang })}`
    case 'otherIncome': return `${t('kind.otherIncome')} · ${r.label} · ${formatDZD(r.totalC, { lang })}`
    case 'feedPurchase': return `${t('kind.feedIn')} · ${t(`feed.${r.feedType}`)} · ${formatDZD(r.totalC, { lang })}`
    case 'chicks': return `${t('kind.chicks')} · ${formatDZD(r.totalC, { lang })}`
    default: return t(`kind.${r.type}`)
  }
}

// A sale and a feed purchase are two records with one id (count/quantity in
// ops, prices in money); payments hang on a sale or a bill. Taking one back
// takes back all of them, so the books never disagree.
const PAIRED = new Set(['sale', 'feedIn', 'feedPurchase'])
export function linkedRecords(record, col, data, seesMoney) {
  const out = [[col, record.id]]
  if (PAIRED.has(record.type) && seesMoney) {
    const other = col === 'ops' ? 'money' : 'ops'
    if ((data[other] || []).some((r) => r.id === record.id && !r.voided)) out.push([other, record.id])
  }
  if (seesMoney) {
    for (const p of (data.money || []).filter((m) => m.type === 'payment' && m.againstId === record.id && !m.voided)) out.push(['money', p.id])
  }
  return out
}

export default function RecordList({ records, col = 'ops', empty }) {
  const { t, num, lang, date } = useI18n()
  const { store, user, can, settings, data } = useFarm()
  const [target, setTarget] = useState(null) // { record, action }
  const sorted = [...records].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.seq || 0) - (a.seq || 0))

  if (!sorted.length) return <p className="text-sm text-ink-faint">{empty || t('common.notEnoughData')}</p>

  return (
    <>
      <ul className="divide-y divide-ink/10">
        {sorted.map((r) => {
          const canUndo = undoable(r, user?.uid, Date.now(), settings.undoMinutes)
          const canVoid = can.owner && !r.voided
          return (
            <li key={r.id} className={`py-2 flex items-center gap-2 ${r.voided ? 'opacity-50' : ''}`}>
              <div className="grow min-w-0">
                <p className={`text-sm ${r.voided ? 'line-through' : ''}`}>{describeRecord(r, t, num, lang)}</p>
                <p className="text-xs text-ink-faint num text-start">{date(r.date)}</p>
                {r.voided && <Badge tone="neutral" icon={Ban}>{t('records.voided')}: {r.voided.reason}</Badge>}
              </div>
              {canUndo && (
                <button type="button" className="min-h-tap px-2 text-sm font-semibold text-leaf-700 inline-flex items-center gap-1"
                  onClick={() => setTarget({ record: r, action: 'undo' })}><Undo2 className="w-4 h-4" />{t('common.undo')}</button>
              )}
              {!canUndo && canVoid && (
                <button type="button" className="min-h-tap px-2 text-sm text-ink-faint inline-flex items-center gap-1"
                  onClick={() => setTarget({ record: r, action: 'void' })}><Ban className="w-4 h-4" />{t('common.void')}</button>
              )}
            </li>
          )
        })}
      </ul>
      <Confirm open={Boolean(target)} title={target?.action === 'undo' ? t('common.undo') : t('common.void')}
        message={target && `${describeRecord(target.record, t, num, lang)} — ${t('records.voidWarning')}`}
        needReason={target?.action === 'void'} tone="danger"
        onCancel={() => setTarget(null)}
        onConfirm={async (reason) => {
          const { record, action } = target
          setTarget(null)
          const why = action === 'undo' ? t('undo.reason') : reason
          for (const [c, id] of linkedRecords(record, col, data, can.seesMoney)) await store.voidRecord(c, id, why, action)
        }} />
    </>
  )
}
