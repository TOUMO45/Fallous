import { useMemo } from 'react'
import { Wheat, ArrowDownToLine, ArrowUpFromLine, Trash2, AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { Button, Badge } from '../components/ui/index.jsx'
import { replayFeed, FEED_TYPES } from '../engine/feed.js'
import { formatDZD } from '../engine/money.js'

// The feed store: for each type, bags, kg, purchases, issued, returned, lost,
// stock and average price; then what each batch received.
export default function Feed() {
  const { t, lang, num } = useI18n()
  const { data, can, settings } = useFarm()
  const { open, available } = useActions()
  const feed = useMemo(() => replayFeed({ ops: data.ops, money: can.seesMoney ? data.money : [] }, settings), [data.ops, data.money, can.seesMoney, settings])
  const batches = live(data.batches)
  const kg = (v) => `${num(v, v % 1 ? 1 : 0)} ${t('common.kg')}`
  const money = (c) => formatDZD(c, { lang })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-bold">{t('feed.title')}</h1>
        <div className="flex gap-2 flex-wrap">
          {available('addFeed') && <Button icon={ArrowDownToLine} onClick={() => open('addFeed')}>{t('feed.buy')}</Button>}
          {available('feedMove') && <Button variant="soft" icon={ArrowUpFromLine} onClick={() => open('feedMove', { kind: 'feedIssue' })}>{t('feed.issue')}</Button>}
        </div>
      </div>

      {FEED_TYPES.map((type) => {
        const s = feed.byType[type]
        const bags = s.stockKg / (s.bagKg || settings.bagKgDefault || 50)
        return (
          <section key={type} className="card space-y-2">
            <div className="flex items-center gap-2">
              <Wheat className="w-5 h-5 text-corn-600" />
              <h2 className="font-bold text-lg grow">{t(`feed.${type}`)}</h2>
              {s.stockKg < 0 && <Badge tone="alert">{t('feed.negative')}</Badge>}
              {s.stockKg >= 0 && s.low && <Badge tone="warn" icon={AlertTriangle}>{t('feed.low')}</Badge>}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <Row label={t('feed.stock')} value={`${kg(s.stockKg)} (${num(bags, 1)} ${t('common.bags')})`} strong />
              {can.seesMoney && <Row label={t('feed.stockValue')} value={money(s.stockValueC)} />}
              <Row label={t('feed.purchased')} value={`${num(s.purchasedBags, s.purchasedBags % 1 ? 1 : 0)} ${t('common.bags')} · ${kg(s.purchasedKg)}`} />
              {can.seesMoney && <Row label={t('feed.purchaseValue')} value={money(s.purchasedC)} />}
              <Row label={t('feed.issued')} value={kg(s.issuedKg)} />
              <Row label={t('feed.returned')} value={kg(s.returnedKg)} />
              {s.damagedStoreKg > 0 && <Row label={t('feed.damaged')} value={kg(s.damagedStoreKg)} />}
              {can.seesMoney && s.avgCPerKg != null && <Row label={t('feed.avg')} value={formatDZD(s.avgCPerKg, { lang, decimals: 2 })} />}
            </div>
          </section>
        )
      })}

      <section className="card space-y-2">
        <h2 className="font-bold">{t('feed.perBatch')}</h2>
        {Object.keys(feed.perBatch).length === 0 && <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p>}
        {Object.entries(feed.perBatch).map(([batchId, types]) => {
          const b = batches.find((x) => x.id === batchId)
          return (
            <div key={batchId} className="border-t border-ink/10 pt-2 space-y-1">
              <p className="font-semibold">{b?.name || '—'}</p>
              {Object.entries(types).map(([type, x]) => (
                <p key={type} className="text-sm flex flex-wrap gap-x-3">
                  <span className="font-semibold">{t(`feed.${type}`)}</span>
                  <span>{t('feed.issued')}: {kg(x.issuedKg - x.returnedKg)}</span>
                  {x.leftKg != null && <span>{t('feed.left')}: {kg(x.leftKg)}</span>}
                  {can.seesMoney && <span>{t('feed.charged')}: {x.costUnknown ? t('common.notComputable') : money(x.costC)}{x.costEstimated ? ` (${t('common.estimated')})` : ''}</span>}
                </p>
              ))}
            </div>
          )
        })}
      </section>

      {available('feedMove') && (
        <div className="flex gap-2 flex-wrap">
          <Button variant="soft" icon={ArrowDownToLine} onClick={() => open('feedMove', { kind: 'feedReturn' })}>{t('feed.ret')}</Button>
          <Button variant="soft" onClick={() => open('feedMove', { kind: 'feedLeft' })}>{t('feed.left')}</Button>
          {can.manage && <Button variant="soft" icon={Trash2} onClick={() => open('feedMove', { kind: 'feedDamage' })}>{t('feed.damage')}</Button>}
        </div>
      )}
    </div>
  )
}

function Row({ label, value, strong }) {
  return (
    <>
      <span className="text-ink-faint">{label}</span>
      <span className={strong ? 'font-bold' : ''}>{value}</span>
    </>
  )
}
