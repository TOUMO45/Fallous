import { useState } from 'react'
import { Syringe, CalendarClock, Ban, Plus, Info } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm, live as notVoided } from '../../data/useFarm.jsx'
import { useActions } from '../ActionHost.jsx'
import { Button, Badge, Sheet, AmountInput, TextInput, DateInput, Confirm } from '../ui/index.jsx'
import RecordList from '../RecordList.jsx'
import { scheduleView } from '../../engine/vaccines.js'
import { buildScheduleItem } from '../../data/records.js'
import { addDays } from '../../engine/dates.js'

const TONE = { upcoming: 'info', today: 'warn', overdue: 'alert', partial: 'warn', done: 'ok', postponed: 'neutral', cancelled: 'neutral', checkPrior: 'info' }

// Vaccination programme of the batch (the farmer's, editable), then
// treatments and health notes (Task 16 adds treatments and withdrawal).
export default function HealthTab({ batch, result: r, children }) {
  const { t, date, num } = useI18n()
  const { data, store, asOf, can } = useFarm()
  const { open, available } = useActions()
  const [postpone, setPostpone] = useState(null)
  const [cancel, setCancel] = useState(null)
  const [adding, setAdding] = useState(false)
  const items = notVoided(data.schedule).filter((s) => s.batchId === batch.id)
    .map((s) => scheduleView(s, batch, data.ops, r.live, asOf))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
  const closed = batch.status === 'closed'

  return (
    <div className="space-y-3">
      <section className="card space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">{t('vaccine.programme')}</h3>
          {can.owner && !closed && <Button variant="soft" icon={Plus} onClick={() => setAdding(true)}>{t('vaccine.add')}</Button>}
        </div>
        <p className="text-xs text-ink-faint flex gap-1"><Info className="w-4 h-4 shrink-0" />{t('vaccine.disclaimer')} {t('batch.dayNumbering')}.</p>
        {items.length === 0 && <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p>}
        {items.map((v) => (
          <div key={v.id} className="border-t border-ink/10 pt-2 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold grow">{v.title || t('vaccine.dayTitle', { n: v.dayN })}</p>
              <Badge tone={TONE[v.status]}>{t(`vaccine.status.${v.status}`)}</Badge>
            </div>
            <p className="text-sm text-ink-soft">
              {t('batch.dayN', { n: v.dayN })} · {date(v.date)}
              {v.vaccineName && <> · {v.vaccineName}</>}
              {v.vaccinated > 0 && <> · {t('vaccine.vaccinated', { n: num(v.vaccinated) })}</>}
              {v.status === 'partial' && <> · {t('vaccine.remaining', { n: num(v.remaining) })}</>}
              {v.status === 'cancelled' && v.cancelReason && <> · {v.cancelReason}</>}
            </p>
            {!closed && !['done', 'cancelled'].includes(v.status) && (
              <div className="flex gap-2 flex-wrap">
                {available('vaccination') && <Button variant="soft" icon={Syringe} onClick={() => open('vaccination', { batchId: batch.id, scheduleId: v.id })}>{t('vaccine.record')}</Button>}
                {can.owner && <Button variant="ghost" icon={CalendarClock} onClick={() => setPostpone(v)}>{t('vaccine.postpone')}</Button>}
                {can.owner && <Button variant="ghost" icon={Ban} onClick={() => setCancel(v)}>{t('vaccine.cancel')}</Button>}
              </div>
            )}
          </div>
        ))}
      </section>

      {children}

      <section className="card">
        <p className="font-bold mb-1">{t('records.latest')}</p>
        <RecordList records={data.ops.filter((o) => o.batchId === batch.id && ['vaccination', 'treatment', 'healthNote'].includes(o.type))} />
      </section>

      <PostponeSheet item={postpone} onClose={() => setPostpone(null)} store={store} asOf={asOf} />
      <Confirm open={Boolean(cancel)} title={t('vaccine.cancel')} needReason tone="danger" message={cancel ? (cancel.title || t('vaccine.dayTitle', { n: cancel.dayN })) : ''}
        onCancel={() => setCancel(null)}
        onConfirm={async (reason) => { const c = cancel; setCancel(null); await store.edit('schedule', c.id, { state: 'cancelled', cancelReason: reason }, reason, { state: null }) }} />
      <AddItemSheet open={adding} onClose={() => setAdding(false)} batch={batch} store={store} />
    </div>
  )
}

function PostponeSheet({ item, onClose, store, asOf }) {
  const { t } = useI18n()
  const [to, setTo] = useState(null)
  const [reason, setReason] = useState('')
  if (!item) return null
  const date = to || addDays(item.date > asOf ? item.date : asOf, 1)
  return (
    <Sheet open onClose={onClose} title={t('vaccine.postpone')}
      footer={<>
        <Button variant="soft" block onClick={onClose}>{t('common.cancel')}</Button>
        <Button block disabled={!reason.trim()} onClick={async () => { onClose(); await store.edit('schedule', item.id, { state: 'postponed', postponedTo: date }, reason, { state: null }) }}>{t('common.save')}</Button>
      </>}>
      <div className="space-y-3">
        <DateInput label={t('vaccine.newDate')} value={date} onChange={setTo} />
        <TextInput label={t('common.reason')} value={reason} onChange={setReason} />
        <p className="text-sm text-ink-faint">{t('vaccine.postponeNote')}</p>
      </div>
    </Sheet>
  )
}

function AddItemSheet({ open, onClose, batch, store }) {
  const { t } = useI18n()
  const [f, setF] = useState({})
  if (!open) return null
  return (
    <Sheet open onClose={onClose} title={t('vaccine.add')}
      footer={<>
        <Button variant="soft" block onClick={onClose}>{t('common.cancel')}</Button>
        <Button block disabled={!(f.dayN >= 1)} onClick={async () => { onClose(); setF({}); await store.commit(buildScheduleItem({ ...f, batchId: batch.id }, batch), {}) }}>{t('common.save')}</Button>
      </>}>
      <div className="space-y-3">
        <AmountInput label={t('vaccine.dayN')} value={f.dayN} onChange={(v) => setF({ ...f, dayN: v == null ? null : Math.floor(v) })} />
        <TextInput label={t('vaccine.title')} value={f.title} onChange={(v) => setF({ ...f, title: v })} />
        <TextInput label={t('vaccine.name')} value={f.vaccineName} onChange={(v) => setF({ ...f, vaccineName: v })} hint={t('vaccine.nameHint')} />
        <TextInput label={t('common.notes')} value={f.notes} onChange={(v) => setF({ ...f, notes: v })} />
      </div>
    </Sheet>
  )
}
