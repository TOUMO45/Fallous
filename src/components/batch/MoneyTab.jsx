import { useI18n } from '../../i18n/I18nProvider.jsx'
import { CategoryIcon, lookOf } from '../../lib/categoryLook.jsx'
import BreakEvenCard from '../BreakEvenCard.jsx'
import { useFarm, live } from '../../data/useFarm.jsx'
import { Stat, Notice, Button } from '../ui/index.jsx'
import RecordList from '../RecordList.jsx'
import { useActions } from '../ActionHost.jsx'
import { formatDZD } from '../../engine/money.js'
import { debtsOfBatch } from '../../engine/debts.js'

// Requirements §15: each money figure separate and labelled; the cash balance
// never shown as profit; the result not called final while the batch is open.
export default function MoneyTab({ batch, result: r, extra }) {
  const { t, lang, num } = useI18n()
  const { data, engine } = useFarm()
  const { open, available } = useActions()
  const money = (c, d = 0) => (c == null ? t('common.notComputable') : formatDZD(c, { lang, decimals: d }))

  if (r.status === 'conflict') return <Notice tone="alert">{t('money.conflictHidden')}</Notice>

  const mine = live(data.money).filter((m) => m.batchId === batch.id || m.id === batch.id || (m.allocations || []).some((a) => a.batchId === batch.id))
  const debtsHere = engine.debts ? {
    owedToUs: debtsOfBatch(engine.debts.receivables, batch.id).reduce((s, x) => s + Math.max(0, x.dueC), 0),
    weOwe: debtsOfBatch(engine.debts.payables, batch.id).reduce((s, x) => s + Math.max(0, x.dueC), 0),
  } : null
  const categories = Object.entries(r.costByCategory || {}).sort((a, b) => b[1] - a[1])
  const totalCost = categories.reduce((s, [, v]) => s + Math.max(0, v), 0)

  return (
    <div className="space-y-3">
      {batch.status !== 'closed' && <BreakEvenCard batch={batch} result={r} />}
      <div className="grid grid-cols-2 gap-2">
        <Stat label={t('money.productionCost')} value={money(r.productionCostC)} sub={t('money.productionCostHint')} />
        <Stat label={t('money.perBird')} value={money(r.perBirdC, 2)} tone="ok" sub={`${t('batch.live')}: ${num(r.live)}`} />
        <Stat label={t('money.poolLeft')} value={money(r.poolC)} />
        <Stat label={t('money.cogs')} value={money(r.cogsC)} />
        <Stat label={t('money.salesNet')} value={money(r.salesNetC)} />
        {r.otherIncomeC > 0 && <Stat label={t('money.otherIncome')} value={money(r.otherIncomeC)} />}
        {r.sellingCostsC > 0 && <Stat label={t('money.sellingCosts')} value={money(r.sellingCostsC)} />}
        {r.exitCostC > 0 && <Stat label={t('money.exitCost')} value={money(r.exitCostC)} />}
        {r.recognizedLossC > 0 && <Stat label={t('money.recognizedLoss')} value={money(r.recognizedLossC)} tone="alert" />}
        {r.lateCostsC > 0 && <Stat label={t('money.lateCosts')} value={money(r.lateCostsC)} />}
        {r.feedReturnGainC > 0 && <Stat label={t('money.feedReturnGain')} value={money(r.feedReturnGainC)} />}
        <Stat label={batch.status === 'closed' ? t('money.netProfit') : t('money.realizedProfit')} value={money(r.realizedProfitC)}
          tone={r.realizedProfitC < 0 ? 'alert' : 'ok'} sub={batch.status === 'closed' ? undefined : t('money.notFinal')} />
        {batch.status === 'closed' && r.salesNetC > 0 && r.realizedProfitC != null && (
          <Stat label={t('money.margin')} value={`${num((r.realizedProfitC / r.salesNetC) * 100, 2)} %`} />
        )}
        {debtsHere && <Stat label={t('money.receivable')} value={money(debtsHere.owedToUs)} />}
        {debtsHere && <Stat label={t('money.payable')} value={money(debtsHere.weOwe)} />}
      </div>

      {extra}

      <section className="card space-y-2">
        <h3 className="font-bold">{t('money.byCategory')}</h3>
        {categories.length === 0 && <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p>}
        {categories.map(([cat, v]) => (
          <div key={cat} className="flex items-center gap-3">
            <CategoryIcon category={cat} />
            <div className="grow min-w-0 space-y-1">
              <div className="flex justify-between gap-2">
                <span className="font-bold" style={{ color: lookOf(cat).color }}>{t(`catShort.${cat}`)}</span>
                <span className="font-extrabold text-leaf-700 tabular-nums">{money(v)} <span className="text-ink-faint font-normal text-sm">· {num(totalCost > 0 ? (v / totalCost) * 100 : 0, 1)} %</span></span>
              </div>
              <div className="h-2 rounded-full bg-cream-200"><div className="h-2 rounded-full" style={{ backgroundColor: lookOf(cat).color, width: `${totalCost > 0 ? Math.max(0, (v / totalCost) * 100) : 0}%` }} /></div>
            </div>
          </div>
        ))}
      </section>

      <section className="card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">{t('records.latest')}</h3>
          {available('addExpense') && batch.status !== 'closed' && <Button variant="soft" onClick={() => open('addExpense', { batchId: batch.id })}>{t('actions.addExpense')}</Button>}
        </div>
        <RecordList col="money" records={mine.filter((m) => m.type !== 'sale' && m.type !== 'wageAgreement')} />
      </section>
    </div>
  )
}
