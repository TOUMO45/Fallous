import { HandCoins, Plus } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm, live } from '../../data/useFarm.jsx'
import { Button, Badge } from '../ui/index.jsx'
import { useActions } from '../ActionHost.jsx'
import { formatDZD } from '../../engine/money.js'
import RecordList from '../RecordList.jsx'

// Sales of a batch with how each was priced, the weighed weight, what was
// collected and what is still owed.
export default function SalesTab({ batch, result: r }) {
  const { t, lang, num, date } = useI18n()
  const { data, engine } = useFarm()
  const { open, available } = useActions()
  const sales = live(data.money).filter((m) => m.type === 'sale' && m.batchId === batch.id).sort((a, b) => b.date.localeCompare(a.date))
  const due = (id) => engine.debts?.receivables.find((x) => x.id === id)
  const money = (c) => formatDZD(c, { lang })
  const saleOps = data.ops.filter((o) => o.type === 'sale' && o.batchId === batch.id)

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        {available('sale') && batch.status !== 'closed' && r.live > 0 && <Button icon={HandCoins} onClick={() => open('sale', { batchId: batch.id })}>{t('actions.sale')}</Button>}
        {available('otherIncome') && <Button variant="soft" icon={Plus} onClick={() => open('otherIncome', { batchId: batch.id })}>{t('income.title')}</Button>}
      </div>
      {sales.length === 0 && <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p>}
      {sales.map((s) => {
        const d = due(s.id)
        const cogs = r.sales.find((x) => x.id === s.id)?.cogsC
        return (
          <div key={s.id} className="card space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold">{date(s.date)} · {num(s.count)} {t('common.birds')}</p>
              <Badge tone={s.kind === 'slaughterKg' ? 'warn' : 'neutral'}>{t(`sale.${s.kind}`)}</Badge>
            </div>
            {s.weightKg != null && <p className="text-sm">{s.kind === 'liveKg' ? t('sale.weightLive') : t('sale.weightSlaughter')}: <b>{num(s.weightKg, s.weightKg % 1 ? 2 : 0)} {t('common.kg')}</b></p>}
            <p className="text-sm">{s.kind === 'head' ? t('sale.pricePerHead') : t('sale.pricePerKg')}: {money(s.unitPriceC)}{s.discountC > 0 && <> · {t('sale.discount')}: {money(s.discountC)}</>}</p>
            <p className="text-sm">{t('money.salesNet')}: <b>{money(s.netC)}</b>{cogs != null && <> · {t('money.cogs')}: {money(cogs)}</>}</p>
            {s.buyer && <p className="text-sm text-ink-soft">{s.buyer}</p>}
            {d && (
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>{t('common.paid')}: {money(d.paidC)} · {t('common.remaining')}: <b>{money(d.dueC)}</b>{d.overdue && <span className="text-alert-700"> · {t('debts.overdue')}</span>}</span>
                {d.dueC > 0 && available('payment') && <Button variant="soft" onClick={() => open('payment', { againstId: s.id })}>{t('kind.collection')}</Button>}
              </div>
            )}
          </div>
        )
      })}
      <div className="card">
        <p className="font-bold mb-1">{t('records.latest')}</p>
        <RecordList records={saleOps} />
      </div>
    </div>
  )
}
