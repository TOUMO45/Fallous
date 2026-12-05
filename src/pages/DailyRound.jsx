import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wheat, Scale, ClipboardCheck } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { AmountInput, Button, Choice, Empty, Notice, Select, Sheet } from '../components/ui/index.jsx'
import { useOpenBatches } from '../components/forms/common.jsx'
import { buildRound } from '../data/records.js'
import { dayN } from '../engine/dates.js'
import { feedStageOn } from '../engine/feedPlan.js'
import { FEED_TYPES } from '../engine/feed.js'

// «جولة اليوم»: deaths (day / night / unknown) and feed issued for every open
// batch on one page, saved together after a short review.
export default function DailyRound() {
  const { t, num } = useI18n()
  const { engine, store, asOf, can, settings, data } = useFarm()
  const { open, available } = useActions()
  const navigate = useNavigate()
  const batches = useOpenBatches().filter((b) => (engine.batches[b.id]?.live ?? 0) > 0)
  const [rows, setRows] = useState({})
  const [ids] = useState({})
  const [review, setReview] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  // the feed of the batch's programme; else the feed last given to it
  const lastFeed = (b) => (data.ops || []).filter((o) => o.type === 'feedIssue' && o.batchId === b.id && !o.voided)
    .sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.seq || 0) - (x.seq || 0))[0]?.feedType
  const row = (b) => rows[b.id] || { feedType: feedStageOn(b, asOf) || lastFeed(b) || 'demarrage', unit: 'bags' }
  const setRow = (id, patch) => setRows((r) => ({ ...r, [id]: { ...row(batches.find((b) => b.id === id)), ...r[id], ...patch } }))
  const bagKg = settings.bagKgDefault || 50

  const list = useMemo(() => batches.map((b) => {
    const r = row(b)
    return { batchId: b.id, name: b.name, live: engine.batches[b.id]?.live ?? 0, day: r.day, night: r.night, unknown: r.unknown, feedType: r.feedType,
      feedKg: r.unit === 'kg' ? r.feedValue : (r.feedValue != null ? r.feedValue * bagKg : null) }
  }), [batches, rows, engine, bagKg]) // eslint-disable-line react-hooks/exhaustive-deps

  function check() {
    setError(null)
    try { setReview({ writes: buildRound(list, asOf, ids), list }) } catch (err) { setError({ key: err.key, params: err.params }) }
  }

  async function save() {
    setBusy(true)
    try { await store.commit(review.writes, { summaryKey: 'round.saved' }); setReview(null); navigate('/') } catch { setError({ key: 'common.saveFailed' }) } finally { setBusy(false) }
  }

  if (!can.dailyEntry) return <Empty>{t('common.notEnoughData')}</Empty>
  if (batches.length === 0) return <Empty icon={ClipboardCheck}>{t('home.noBatches')}</Empty>

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('round.title')}</h1>
      <p className="text-sm text-ink-soft">{t('round.intro')}</p>

      {batches.map((b) => {
        const r = row(b)
        return (
          <section key={b.id} className="card space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <Link to={`/batches/${b.id}`} className="font-bold">{b.name}</Link>
              <span className="text-sm text-ink-soft">{t('batch.dayN', { n: dayN(b, asOf) ?? '—' })} · {t('batch.live')}: <b className="num">{num(engine.batches[b.id]?.live)}</b></span>
            </div>
            <div>
              <p className="label">{t('round.deaths')}</p>
              <div className="grid grid-cols-3 gap-2">
                <AmountInput label={t('mortality.day')} value={r.day} onChange={(v) => setRow(b.id, { day: v })} />
                <AmountInput label={t('mortality.night')} value={r.night} onChange={(v) => setRow(b.id, { night: v })} />
                <AmountInput label={t('mortality.unknown')} value={r.unknown} onChange={(v) => setRow(b.id, { unknown: v })} />
              </div>
            </div>
            <div className="space-y-2">
              <p className="label inline-flex items-center gap-1 mb-0"><Wheat className="w-4 h-4" />{t('round.feed')}</p>
              <Choice value={r.feedType} onChange={(v) => setRow(b.id, { feedType: v })} options={FEED_TYPES.map((x) => ({ value: x, label: t(`feed.${x}`) }))} />
              <div className="grid grid-cols-2 gap-2 items-end">
                <AmountInput aria-label={t('round.feed')} value={r.feedValue} onChange={(v) => setRow(b.id, { feedValue: v })} unit={r.unit === 'kg' ? t('common.kg') : t('common.bags')} />
                <Select aria-label={t('feed.byBags')} value={r.unit} onChange={(v) => setRow(b.id, { unit: v })} options={[{ value: 'bags', label: t('feed.byBags') }, { value: 'kg', label: t('feed.byKg') }]} />
              </div>
            </div>
            {available('weight') && (
              <button type="button" className="text-sm font-semibold text-leaf-700 inline-flex items-center gap-1 min-h-tap" onClick={() => open('weight', { batchId: b.id })}>
                <Scale className="w-4 h-4" />{t('round.weightLink')}
              </button>
            )}
          </section>
        )
      })}

      {error && <Notice tone="alert">{t(error.key, error.params)}</Notice>}
      <Button block icon={ClipboardCheck} onClick={check}>{t('round.save')}</Button>

      <Sheet open={Boolean(review)} onClose={() => setReview(null)} title={t('round.confirmTitle')}
        footer={<>
          <Button variant="soft" block onClick={() => setReview(null)}>{t('common.back')}</Button>
          <Button block disabled={busy} onClick={save}>{t('common.confirm')}</Button>
        </>}>
        <ul className="space-y-2">
          {review?.list.map((r) => {
            const lines = review.writes.filter((w) => w.data.batchId === r.batchId)
            if (!lines.length) return null
            return (
              <li key={r.batchId} className="bg-white rounded-xl p-3">
                <p className="font-bold">{r.name}</p>
                {lines.map((w) => (
                  <p key={w.id} className="text-sm">
                    {w.data.type === 'mortality'
                      ? `${t('round.deaths')} (${t(`mortality.${w.data.period}`)}): ${num(w.data.count)}`
                      : `${t('feed.issue')} — ${t(`feed.${w.data.feedType}`)}: ${num(w.data.kg, w.data.kg % 1 ? 1 : 0)} ${t('common.kg')}`}
                  </p>
                ))}
              </li>
            )
          })}
        </ul>
      </Sheet>
    </div>
  )
}
