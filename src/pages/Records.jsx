import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Select, DateInput, TextInput } from '../components/ui/index.jsx'
import RecordList, { describeRecord } from '../components/RecordList.jsx'
import { EXPENSE_CATEGORIES } from '../data/records.js'
import { addDays, todayAlgiers } from '../engine/dates.js'

// Search and filter every record by batch, dates and kind / category
// (requirements §19). Voided records stay visible, marked.
const KINDS = ['mortality', 'exit', 'weight', 'feedIssue', 'feedReturn', 'feedLeft', 'feedDamage', 'vaccination', 'treatment', 'healthNote', 'sale', 'expense', 'feedPurchase', 'payment', 'otherIncome', 'chicks']

export default function Records() {
  const { t, num, lang } = useI18n()
  const { data, can } = useFarm()
  const [f, setF] = useState({ batchId: '', from: addDays(todayAlgiers(), -60), to: todayAlgiers(), kind: '', category: '', q: '' })
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))

  const rows = useMemo(() => {
    const all = [
      ...data.ops.filter((o) => !['feedIn', 'sale'].includes(o.type) || !can.seesMoney).map((o) => ({ ...o, _col: 'ops' })),
      ...(can.seesMoney ? data.money.filter((m) => m.type !== 'wageAgreement').map((m) => ({ ...m, _col: 'money' })) : []),
    ]
    const q = f.q.trim().toLowerCase()
    return all.filter((r) => (!f.batchId || r.batchId === f.batchId || (r.allocations || []).some((a) => a.batchId === f.batchId))
      && (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to)
      && (!f.kind || r.type === f.kind) && (!f.category || r.category === f.category)
      && (!q || describeRecord(r, t, num, lang).toLowerCase().includes(q)))
  }, [data, f, can.seesMoney, t, num, lang])

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('records.search')}</h1>
      <section className="card grid grid-cols-2 gap-2">
        <div className="col-span-2"><TextInput label={t('common.search')} value={f.q} onChange={set('q')} /></div>
        <Select label={t('batch.title')} value={f.batchId} onChange={set('batchId')} options={[{ value: '', label: t('common.all') }, ...live(data.batches).map((b) => ({ value: b.id, label: b.name }))]} />
        <Select label={t('records.kind')} value={f.kind} onChange={set('kind')} options={[{ value: '', label: t('common.all') }, ...KINDS.map((k) => ({ value: k, label: t(`kind.${k === 'feedPurchase' ? 'feedIn' : k}`) }))]} />
        <DateInput label={t('report.from')} value={f.from} onChange={set('from')} />
        <DateInput label={t('report.to')} value={f.to} onChange={set('to')} />
        {can.seesMoney && <div className="col-span-2"><Select label={t('expense.category')} value={f.category} onChange={set('category')} options={[{ value: '', label: t('common.all') }, ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: t(`cat.${c}`) }))]} /></div>}
      </section>
      <section className="card">
        <p className="text-sm text-ink-faint mb-1">{t('records.count', { n: num(rows.length) })}</p>
        <RecordList records={rows.filter((r) => r._col === 'ops')} col="ops" empty={rows.some((r) => r._col === 'money') ? ' ' : undefined} />
        {can.seesMoney && <RecordList records={rows.filter((r) => r._col === 'money')} col="money" empty=" " />}
      </section>
    </div>
  )
}
