import { useMemo } from 'react'
import { Receipt, HandCoins, UserRound, Plus, AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { Button, Stat, Badge, Empty } from '../components/ui/index.jsx'
import { formatDZD } from '../engine/money.js'

// Money of the farm: profit (realised, per batch), what customers owe, what
// the farm owes, cash in and out (labelled «ليس ربحًا»), workers.
export default function Money() {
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
      <h1 className="text-xl font-bold">{t('money.title')}</h1>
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
