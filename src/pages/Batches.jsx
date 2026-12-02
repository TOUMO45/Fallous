import { useState } from 'react'
import { Bird, Plus } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import BatchCard from '../components/BatchCard.jsx'
import { Empty, Button, Tabs } from '../components/ui/index.jsx'
import { useActions } from '../components/ActionHost.jsx'

export default function Batches() {
  const { t } = useI18n()
  const { data, can, engine } = useFarm()
  const { open, available } = useActions()
  const [tab, setTab] = useState('open')
  const all = live(data.batches).sort((a, b) => (b.receivedDate || '').localeCompare(a.receivedDate || ''))
  const list = all.filter((b) => (tab === 'open' ? b.status !== 'closed' : b.status === 'closed'))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t('nav.batches')}</h1>
        {available('newBatch') && <Button icon={Plus} onClick={() => open('newBatch')}>{t('actions.newBatch')}</Button>}
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'open', label: t('status.raising') }, { value: 'closed', label: t('batch.closedList') }]} />
      {list.length === 0
        ? <Empty icon={Bird}>{t('batch.none')}</Empty>
        : <div className="space-y-2">{list.map((b) => <BatchCard key={b.id} batch={b} breeds={data.breeds} result={engine.batches[b.id]} showMoney={can.seesMoney} />)}</div>}
    </div>
  )
}
