import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowLeft, AlertTriangle } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Tabs, Stat, Empty, Notice, Badge, Button } from '../components/ui/index.jsx'
import BigActions from '../components/BigActions.jsx'
import DayCalendar from '../components/DayCalendar.jsx'
import RecordList from '../components/RecordList.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { breedLabel } from '../engine/breeds.js'
import { dayN, hatchDateOf } from '../engine/dates.js'
import { mortalityStats } from '../engine/checks.js'
import { formatDZD } from '../engine/money.js'
import { closedDrift, closingSnapshot, closingRecord } from '../engine/closing.js'
import MoneyTab from '../components/batch/MoneyTab.jsx'
import SalesTab from '../components/batch/SalesTab.jsx'
import ClosingSheet from '../components/ClosingSheet.jsx'
import GrowthTab from '../components/batch/GrowthTab.jsx'
import HealthTab from '../components/batch/HealthTab.jsx'
import ReadinessCard from '../components/ReadinessCard.jsx'
import SimulationCard from '../components/batch/SimulationCard.jsx'
import Insights from '../components/Insights.jsx'
import { PerBirdTrend, DailyCost, MortalityChart, SalesOverTime } from '../components/charts/index.jsx'
import { dailyCosts } from '../engine/analytics.js'
import { Confirm } from '../components/ui/index.jsx'

const DAILY_TYPES = new Set(['mortality', 'exit', 'weight', 'feedIssue', 'feedReturn', 'feedLeft', 'feedDamage', 'healthNote'])
const STATUS_TONE = { raising: 'ok', nearTarget: 'info', partSold: 'warn', soldOut: 'neutral', closed: 'neutral', conflict: 'alert' }

// One batch: what matters first (status, live, cost per bird), then tabs.
export default function BatchDetail() {
  const { id } = useParams()
  const { t, lang, num, date } = useI18n()
  const { data, engine, can, asOf, settings, store } = useFarm()
  const { open, available } = useActions()
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') || 'summary')
  // a link to another tab of the same batch («?tab=health») switches to it
  useEffect(() => { const p = params.get('tab'); if (p) setTab(p) }, [params])
  const [closing, setClosing] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const batch = data.batches.find((b) => b.id === id)
  const r = engine.batches[id]
  const stats = useMemo(() => (batch ? mortalityStats(data.ops, batch, asOf, settings) : null), [batch, data.ops, asOf, settings])
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft

  if (!batch || !r) return <Empty>{t('common.loading')}</Empty>
  const breed = data.breeds.find((b) => b.id === batch.breedId)
  const n = dayN(batch, asOf)
  const money = (c, d = 0) => formatDZD(c, { lang, decimals: d })
  const ops = data.ops.filter((o) => o.batchId === id)
  const pct = (v) => (v == null ? t('common.notComputable') : `${num(v, 2)} %`)

  const tabs = [
    { value: 'summary', label: t('batchTabs.summary') },
    { value: 'daily', label: t('batchTabs.daily') },
    { value: 'growth', label: t('batchTabs.growth') },
    { value: 'health', label: t('batchTabs.health') },
    ...(can.seesMoney ? [{ value: 'money', label: t('batchTabs.money') }, { value: 'sales', label: t('batchTabs.sales') }] : []),
  ]
  const closingRec = can.seesMoney ? closingRecord(data.money, batch.id) : null
  const drift = closedDrift(batch, r, closingRec)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link to="/batches" className="min-h-tap min-w-[48px] inline-flex items-center justify-center rounded-xl hover:bg-ink/5" aria-label={t('common.back')}><Back className="w-5 h-5" /></Link>
        <div className="grow min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold">{batch.name}</h1>
            <Badge tone={STATUS_TONE[r.status]}>{t(`status.${r.status}`)}</Badge>
          </div>
          <p className="text-sm text-ink-soft">
            {breedLabel(breed, lang, batch.breedVersion, batch.breedOtherName)}
            {n != null && <> · <span className="num">{t('batch.dayN', { n })}</span></>}
          </p>
        </div>
      </div>

      {r.status === 'conflict' && (
        <Notice tone="alert" title={t('status.conflict')} action={can.owner && <Link to="/conflicts" className="font-bold underline">{t('conflicts.review')}</Link>}>
          {t('money.conflictHidden')}
        </Notice>
      )}
      {stats?.alert && <Notice tone="warn" title={t('alert.mortalityReview')}>{t('mortality.dailyRate')}: {pct(stats.dailyRatePct)}</Notice>}

      {batch.status === 'closed' && (
        <Notice tone="info" title={t('closing.closedOn', { date: date(batch.closing?.date) })}>{t('closing.after')}</Notice>
      )}
      {drift && (
        <Notice tone="warn" title={t('closing.drift', { cost: formatDZD(drift.costDeltaC, { lang }), profit: formatDZD(drift.profitDeltaC, { lang }) })}
          action={can.owner && <Button variant="soft" onClick={() => setAccepting(true)}>{t('closing.accept')}</Button>} />
      )}
      {batch.status !== 'closed' && <BigActions compact ctx={{ batchId: batch.id }} />}
      {can.seesMoney && <Link to={`/reports/batch/${batch.id}`} className="block"><Button variant="soft" block>{t('actions.report')}</Button></Link>}

      <Tabs value={tab} onChange={setTab} tabs={tabs} />

      {tab === 'summary' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('batch.live')} value={num(r.live)} sub={`${t('batch.received_short')}: ${num(r.received)}`} />
            <Stat label={t('batch.dead')} value={num(r.dead.total)} sub={`${t('mortality.cumulative')}: ${pct(r.mortalityPct)}`} />
            <Stat label={t('batch.sold')} value={num(r.sold)} />
            {r.exited > 0 && <Stat label={t('batch.exited')} value={num(r.exited)} />}
            {can.seesMoney && (
              <>
                <Stat label={t('money.perBird')} value={r.perBirdC == null ? t('common.notComputable') : money(r.perBirdC, 2)} tone="ok" />
                <Stat label={t('money.productionCost')} value={money(r.productionCostC)} sub={t('money.productionCostHint')} />
              </>
            )}
          </div>
          {batch.status !== 'closed' && <ReadinessCard readiness={r.readiness} />}
          {can.seesMoney && r.flags.includes('feedCostUnknown') && <Notice tone="warn" icon={AlertTriangle}>{t('money.feedCostUnknown')}</Notice>}
          {can.seesMoney && r.flags.includes('feedCostEstimated') && <Notice tone="info">{t('money.feedCostEstimated')}</Notice>}
          {can.seesMoney && <Insights result={r} />}
          {can.seesMoney && <section className="card space-y-2"><h3 className="font-bold">{t('charts.perBird')}</h3><PerBirdTrend timeline={r.timeline} /></section>}
          {can.seesMoney && <section className="card space-y-2"><h3 className="font-bold">{t('charts.costs')}</h3><DailyCost rows={dailyCosts(r)} /></section>}
          <section className="card space-y-2"><h3 className="font-bold">{t('mortality.chart')}</h3><MortalityChart series={stats?.series} /></section>
          {can.seesMoney && r.sales.length > 0 && <section className="card space-y-2"><h3 className="font-bold">{t('charts.sales')}</h3><SalesOverTime sales={r.sales} /></section>}
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('batch.receivedDate')} value={date(batch.receivedDate)} />
            <Stat label={t('batch.hatchDate')} value={date(hatchDateOf(batch))} sub={t('batch.dayNumbering')} />
            {batch.supplier && <Stat label={t('batch.supplier')} value={batch.supplier} />}
            {batch.house && <Stat label={t('batch.house')} value={batch.house} />}
          </div>
        </div>
      )}

      {tab === 'daily' && stats && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('mortality.today')} value={num(stats.today)}
              sub={`${t('mortality.day')} ${num(stats.todayBy.day)} · ${t('mortality.night')} ${num(stats.todayBy.night)} · ${t('mortality.unknown')} ${num(stats.todayBy.unknown)}`} />
            <Stat label={t('mortality.dailyRate')} value={pct(stats.dailyRatePct)} />
            <Stat label={t('mortality.total')} value={num(stats.total)}
              sub={`${t('mortality.day')} ${num(stats.day)} · ${t('mortality.night')} ${num(stats.night)} · ${t('mortality.unknown')} ${num(stats.unknown)}`} />
            <Stat label={t('mortality.cumulative')} value={pct(stats.cumulativePct)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            {available('healthNote') && <Button variant="soft" onClick={() => open('healthNote', { batchId: id })}>{t('health.noteTitle')}</Button>}
            {available('exit') && <Button variant="soft" onClick={() => open('exit', { batchId: id })}>{t('exit.title')}</Button>}
            {available('feedMove') && <Button variant="soft" onClick={() => open('feedMove', { batchId: id, kind: 'feedLeft' })}>{t('feed.left')}</Button>}
          </div>
          <DayCalendar batch={batch} ops={data.ops} asOf={asOf} />
          <div className="card">
            <p className="font-bold mb-1">{t('records.latest')}</p>
            <RecordList records={ops.filter((o) => DAILY_TYPES.has(o.type))} />
          </div>
        </div>
      )}
      {tab === 'growth' && <GrowthTab batch={batch} result={r} />}
      {tab === 'health' && (
        <HealthTab batch={batch} result={r}>
          <ReadinessCard readiness={r.readiness} />
          {available('treatment') && batch.status !== 'closed' && <Button variant="soft" onClick={() => open('treatment', { batchId: batch.id })}>{t('treatment.add')}</Button>}
        </HealthTab>
      )}
      {tab === 'money' && can.seesMoney && (
        <MoneyTab batch={batch} result={r}
          extra={batch.status !== 'closed' && <SimulationCard result={r} lastAvgG={[...(r.growth || [])].reverse().find((g) => g.avgG != null)?.avgG} />} />
      )}
      {tab === 'sales' && can.seesMoney && <SalesTab batch={batch} result={r} />}

      {can.owner && batch.status !== 'closed' && (
        <Button variant="soft" block onClick={() => setClosing(true)}>{t('closing.open')}</Button>
      )}
      {closing && <ClosingSheet open onClose={() => setClosing(false)} batch={batch} result={r} />}
      <Confirm open={accepting} title={t('closing.accept')} needReason
        message={drift ? t('closing.drift', { cost: formatDZD(drift.costDeltaC, { lang }), profit: formatDZD(drift.profitDeltaC, { lang }) }) : ''}
        onCancel={() => setAccepting(false)}
        onConfirm={async (reason) => {
          setAccepting(false)
          const prev = closingRec
          await store.edit('money', prev.id, {
            snapshot: closingSnapshot(r, prev.date || asOf), acceptedAdjustments: [...(prev.acceptedAdjustments || []), { date: asOf, ...drift, reason }],
          }, reason, { snapshot: prev.snapshot, acceptedAdjustments: prev.acceptedAdjustments || [] })
        }} />
    </div>
  )
}
