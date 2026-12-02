import { Bird } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import BigActions from '../components/BigActions.jsx'
import BatchCard from '../components/BatchCard.jsx'
import { Empty, Button } from '../components/ui/index.jsx'
import { useActions } from '../components/ActionHost.jsx'

export default function Home() {
  const { t } = useI18n()
  const { data, can, engine } = useFarm()
  const { open, available } = useActions()
  const batches = live(data.batches).filter((b) => b.status !== 'closed')

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h2 className="text-lg font-bold">{t('home.actions')}</h2>
        <BigActions routes={{ report: false, dailyRound: false }} />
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
