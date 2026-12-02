import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowRight, ArrowLeft } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Tabs, Stat, Empty } from '../components/ui/index.jsx'
import BigActions from '../components/BigActions.jsx'
import { breedLabel } from '../engine/breeds.js'
import { dayN, hatchDateOf, todayAlgiers } from '../engine/dates.js'

// One batch: summary first, then tabs. Later tasks fill the daily, health,
// money and sales tabs.
export default function BatchDetail() {
  const { id } = useParams()
  const { t, lang, num, date } = useI18n()
  const { data } = useFarm()
  const [tab, setTab] = useState('summary')
  const batch = data.batches.find((b) => b.id === id)
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft

  if (!batch) return <Empty>{t('common.loading')}</Empty>
  const breed = data.breeds.find((b) => b.id === batch.breedId)
  const n = dayN(batch, todayAlgiers())

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link to="/batches" className="min-h-tap min-w-[48px] inline-flex items-center justify-center rounded-xl hover:bg-ink/5" aria-label={t('common.back')}><Back className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-xl font-bold">{batch.name}</h1>
          <p className="text-sm text-ink-soft">
            {breedLabel(breed, lang, batch.breedVersion, batch.breedOtherName)}
            {n != null && <> · <span className="num">{t('batch.dayN', { n })}</span></>}
          </p>
        </div>
      </div>

      <BigActions ctx={{ batchId: batch.id }} />

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'summary', label: t('batchTabs.summary') }]} />

      {tab === 'summary' && (
        <div className="grid grid-cols-2 gap-2">
          <Stat label={t('batch.received_short')} value={num(batch.received)} />
          <Stat label={t('batch.receivedDate')} value={date(batch.receivedDate)} />
          <Stat label={t('batch.hatchDate')} value={date(hatchDateOf(batch))} sub={t('batch.dayNumbering')} />
          {batch.supplier && <Stat label={t('batch.supplier')} value={batch.supplier} />}
        </div>
      )}
    </div>
  )
}
