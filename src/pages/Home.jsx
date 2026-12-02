import { Bird } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import BigActions from '../components/BigActions.jsx'
import BatchCard from '../components/BatchCard.jsx'
import { Empty, Button, Notice } from '../components/ui/index.jsx'
import { Link } from 'react-router-dom'
import { missingDays } from '../engine/feedPlan.js'
import DebtReminders from '../components/DebtReminders.jsx'
import AlertsPanel from '../components/AlertsPanel.jsx'
import KpiStrip from '../components/KpiStrip.jsx'
import { useActions } from '../components/ActionHost.jsx'

export default function Home() {
  const { t } = useI18n()
  const { data, can, engine, asOf } = useFarm()
  const { open, available } = useActions()
  const batches = live(data.batches).filter((b) => b.status !== 'closed')
  const roundMissing = can.dailyEntry && batches.some((b) => (engine.batches[b.id]?.live ?? 0) > 0 && missingDays(b, data.ops, asOf).includes(asOf))

  return (
    <div className="space-y-5">
      {roundMissing && (
        <Link to="/round" className="block"><Notice tone="warn" title={t('round.missingToday')}>{t('round.intro')}</Notice></Link>
      )}
      {batches.length > 0 && <KpiStrip />}
      <AlertsPanel />
      <DebtReminders />
      <section className="space-y-2">
        <h2 className="text-lg font-bold">{t('home.actions')}</h2>
        <BigActions routes={{ report: false, dailyRound: can.dailyEntry }} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">{t('home.activeBatches')}</h2>
        {batches.length === 0 ? (
          <Empty icon={Bird} action={available('newBatch') && <Button onClick={() => open('newBatch')}>{t('actions.newBatch')}</Button>}>
            {t('home.noBatches')}
          </Empty>
        ) : (
          <div className="space-y-2">
            {batches.map((b) => <BatchCard key={b.id} batch={b} breeds={data.breeds} result={engine.batches[b.id]} showMoney={can.seesMoney} />)}
          </div>
        )}
      </section>
    </div>
  )
}
