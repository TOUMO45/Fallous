import { useMemo, useState } from 'react'
import { Ban, Search } from 'lucide-react'
import { Tabs, Confirm, Select } from '../components/ui/index.jsx'
import { expenseRows, expenseSummary } from '../engine/expenseList.js'
import { CategoryIcon, lookOf } from '../lib/categoryLook.jsx'
import { linkedRecords } from '../components/RecordList.jsx'
import BreakEvenCard from '../components/BreakEvenCard.jsx'
import { Receipt, HandCoins, UserRound, Plus, AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { Button, Stat, Badge, Empty } from '../components/ui/index.jsx'
import { formatDZD } from '../engine/money.js'

// Money of the farm: profit (realised, per batch), what customers owe, what
// the farm owes, cash in and out (labelled «ليس ربحًا»), workers.
function DebtsTab() {
  const { t, lang, date } = useI18n()
  const { data, engine, can } = useFarm()
  const { open, available } = useActions()
  const d = engine.debts
  const batches = live(data.batches)
  const name = (id) => batches.find((b) => b.id === id)?.name || ''
  const money = (c) => formatDZD(c, { lang })

  const totals = useMemo(() => {
    const list = Object.values(engine.batches)
    const known = list.filter((r) => r.realizedProfitC != null)
    return {
      realizedC: known.reduce((s, r) => s + r.realizedProfitC, 0),
      partial: known.length !== list.length,
      allClosed: batches.length > 0 && batches.every((b) => b.status === 'closed'),
    }
  }, [engine.batches, batches])

  if (!can.seesMoney || !d) return <Empty>{t('common.notEnoughData')}</Empty>
  const agreements = live(data.money).filter((m) => m.type === 'wageAgreement')

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {available('addExpense') && <Button icon={Receipt} onClick={() => open('addExpense')}>{t('actions.addExpense')}</Button>}
        {available('otherIncome') && <Button variant="soft" icon={Plus} onClick={() => open('otherIncome')}>{t('income.title')}</Button>}
        {available('wage') && <Button variant="soft" icon={UserRound} onClick={() => open('wage')}>{t('wage.title')}</Button>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat label={t('money.realizedProfit')} value={money(totals.realizedC)} tone={totals.realizedC >= 0 ? 'ok' : 'alert'}
          sub={totals.allClosed ? undefined : t('money.notFinal')} />
        <Stat label={t('money.cashNotProfit')} value={money(d.cashC)}
          sub={`${t('money.collections')} ${money(d.collectionsC)} · ${t('money.paymentsOut')} ${money(d.paymentsOutC)}`} />
        <Stat label={t('money.receivable')} value={money(d.receivableC)} />
        <Stat label={t('money.payable')} value={money(d.payableC)} />
      </div>
      {totals.partial && <p className="text-sm text-warn-700 flex items-center gap-1"><AlertTriangle className="w-4 h-4" />{t('money.conflictHidden')}</p>}

      <DebtList title={t('money.receivable')} rows={d.receivables.filter((r) => r.dueC > 0)} name={name} money={money} date={date}
        action={(r) => available('payment') && <Button variant="soft" icon={HandCoins} onClick={() => open('payment', { againstId: r.id })}>{t('kind.collection')}</Button>} />
      <DebtList title={t('money.payable')} rows={d.payables.filter((r) => r.dueC > 0)} name={name} money={money} date={date}
        action={(r) => available('payment') && <Button variant="soft" onClick={() => open('payment', { againstId: r.id })}>{t('kind.payment')}</Button>} />

      <section className="card space-y-2">
        <h2 className="font-bold">{t('wage.agreements')}</h2>
        {agreements.length === 0 && <p className="text-sm text-ink-faint">{t('wage.none')}</p>}
        {agreements.map((a) => (
          <div key={a.id} className="flex items-center gap-2 border-t border-ink/10 pt-2">
            <div className="grow">
              <p className="font-semibold">{a.workerName}</p>
              <p className="text-sm text-ink-faint">{t(`wage.${a.kind}`)} · {money(a.rateC)}</p>
            </div>
            {available('wage') && <Button variant="soft" onClick={() => open('wage', { agreementId: a.id })}>{a.kind === 'daily' ? t('wage.addDays') : t('wage.addDue')}</Button>}
          </div>
        ))}
      </section>
    </div>
  )
}

function DebtList({ title, rows, name, money, date, action }) {
  const { t } = useI18n()
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{title}</h2>
      {rows.length === 0 && <p className="text-sm text-ink-faint">{t('debts.none')}</p>}
      {rows.map((r) => (
        <div key={r.id} className="flex items-center gap-2 border-t border-ink/10 pt-2">
          <div className="grow min-w-0">
            <p className="font-semibold truncate">{r.party || t(r.category ? `cat.${r.category}` : `kind.${r.type}`)} {r.batchId && <span className="text-ink-faint font-normal">· {name(r.batchId)}</span>}</p>
            <p className="text-sm">{t('common.remaining')}: <b>{money(r.dueC)}</b> <span className="text-ink-faint">/ {money(r.totalC)}</span></p>
            <p className="text-xs text-ink-faint">{date(r.date)}{r.dueDate && <> · {t('sale.dueDate')}: {date(r.dueDate)}</>}</p>
            {r.overdue && <Badge tone="alert">{t('debts.overdue')}</Badge>}
          </div>
          {action(r)}
        </div>
      ))}
    </section>
  )
}

// «المصاريف»: like a wallet — the total on top, each category with its colour,
// then every spending as its own card (icon, category, batch, date, amount).
function ExpensesTab() {
  const { t, lang, date, num } = useI18n()
  const { data, store, can, engine, asOf } = useFarm()
  const { open, available } = useActions()
  const [batchId, setBatchId] = useState('')
  const [category, setCategory] = useState('')
  const [q, setQ] = useState('')
  const [voiding, setVoiding] = useState(null)
  const batches = live(data.batches)
  const name = (id) => batches.find((b) => b.id === id)?.name || ''
  const money = (c) => formatDZD(c, { lang })
  const feedGivenC = batchId ? Math.max(0, engine.batches[batchId]?.costByCategory?.feed || 0) : 0
  const all = useMemo(() => expenseRows(data.money, { batchId: batchId || null, feedGivenC, feedDate: asOf }), [data.money, batchId, feedGivenC, asOf])
  const summary = useMemo(() => expenseSummary(all), [all])
  const query = q.trim().toLowerCase()
  const rows = all.filter((r) => (!category || r.category === category) && (!query || (r.label || '').toLowerCase().includes(query)))

  return (
    <div className="space-y-3">
      {available('addExpense') && (
        <Button block icon={Plus} onClick={() => open('addExpense', batchId ? { batchId } : {})}>{t('exp.add')}</Button>
      )}
      {batches.filter((b) => b.status !== 'closed' && !b.archived && (!batchId || b.id === batchId) && (engine.batches[b.id]?.live ?? 0) > 0)
        .map((b) => <BreakEvenCard key={b.id} batch={b} result={engine.batches[b.id]} />)}
      <div className="grid grid-cols-2 gap-2">
        <div className="tile p-3 col-span-2">
          <p className="text-xs font-bold text-ink-soft">{t('exp.total')}</p>
          <p className="text-3xl font-extrabold text-leaf-700 tabular-nums">{money(summary.totalC)}</p>
        </div>
        <div className="tile p-3">
          <p className="text-xs font-bold text-ink-soft">{t('exp.count')}</p>
          <p className="text-2xl font-extrabold text-leaf-700">{num(summary.count)}</p>
        </div>
        <div className="tile p-3">
          <p className="text-xs font-bold text-ink-soft">{t('exp.top')}</p>
          {summary.byCategory[0]
            ? <p className="text-lg font-extrabold" style={{ color: lookOf(summary.byCategory[0].category).color }}>{t(`catShort.${summary.byCategory[0].category}`)}</p>
            : <p className="text-lg font-extrabold text-ink-faint">—</p>}
        </div>
      </div>

      {summary.byCategory.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {summary.byCategory.map((c) => {
            const on = category === c.category
            const { color } = lookOf(c.category)
            return (
              <button key={c.category} type="button" onClick={() => setCategory(on ? '' : c.category)} aria-pressed={on}
                className={`shrink-0 flex items-center gap-2 rounded-2xl border px-2.5 py-2 bg-white ${on ? 'ring-2' : 'border-cream-200'}`}
                style={on ? { borderColor: color, '--tw-ring-color': color } : undefined}>
                <CategoryIcon category={c.category} size="sm" />
                <span className="text-start">
                  <span className="block text-xs font-bold" style={{ color }}>{t(`catShort.${c.category}`)}</span>
                  <span className="block text-sm font-extrabold text-leaf-700 tabular-nums">{money(c.amountC)}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Select label={t('nav.batches')} value={batchId} onChange={setBatchId}
          options={[{ value: '', label: t('exp.allBatches') }, ...batches.map((b) => ({ value: b.id, label: b.name }))]} />
        <label className="block">
          <span className="label flex items-center gap-1"><Search className="w-4 h-4" />{t('records.search')}</span>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('exp.search')} />
        </label>
      </div>

      {rows.length === 0 ? (
        <Empty icon={Receipt}>{all.length ? t('exp.noMatch') : t('exp.none')}</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const { color } = lookOf(r.category)
            const where = r.type === 'feedGiven' ? t('exp.fromStore') : r.batchIds.length === 0 ? (r.type === 'feedPurchase' ? t('exp.store') : t('exp.farmWide'))
              : r.batchIds.length === 1 ? name(r.batchIds[0]) : t('exp.shared', { n: num(r.batchIds.length) })
            return (
              <li key={r.id} className="tile p-3 flex items-center gap-3">
                <CategoryIcon category={r.category} />
                <div className="grow min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-lg font-extrabold" style={{ color }}>{t(`catShort.${r.category}`)}</p>
                    <p className="text-lg font-extrabold text-leaf-700 tabular-nums shrink-0">{money(r.amountC)}</p>
                  </div>
                  <p className="text-sm text-ink-soft">
                    <span className="font-bold text-leaf-700">{where}</span>
                    {r.type === 'feedPurchase' && r.feedType && <> · {t(`feed.${r.feedType}`)} · {t('exp.bags', { n: num(r.bags) })}</>}
                    {r.type !== 'feedGiven' && <span className="text-ink-faint"> · {date(r.date)}</span>}
                  </p>
                  {r.label && <p className="text-xs text-ink-faint truncate">{r.label}</p>}
                </div>
                {can.owner && r.type !== 'chicks' && r.type !== 'feedGiven' && (
                  <button type="button" onClick={() => setVoiding(r)} aria-label={t('exp.void')}
                    className="min-h-tap min-w-[40px] rounded-xl text-ink-faint hover:bg-cream-200 inline-flex items-center justify-center"><Ban className="w-5 h-5" /></button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Confirm open={Boolean(voiding)} title={t('common.void')} needReason tone="danger"
        message={voiding ? `${t(`catShort.${voiding.category}`)} · ${money(voiding.totalC)} · ${date(voiding.date)}` : ''}
        onCancel={() => setVoiding(null)}
        onConfirm={async (reason) => {
          const rec = (data.money || []).find((m) => m.id === voiding.id)
          setVoiding(null)
          if (rec) for (const [c, id] of linkedRecords(rec, 'money', data, true)) await store.voidRecord(c, id, reason)
        }} />
    </div>
  )
}

export default function Money() {
  const { t } = useI18n()
  const { can } = useFarm()
  const [tab, setTab] = useState('expenses')
  if (!can.seesMoney) return <Empty>{t('common.notEnoughData')}</Empty>
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-leaf-700">{t('exp.title')}</h1>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'expenses', label: t('exp.tabExpenses') }, { value: 'debts', label: t('exp.tabDebts') }]} />
      {tab === 'expenses' ? <ExpensesTab /> : <DebtsTab />}
    </div>
  )
}
