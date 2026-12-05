import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bird, User, CalendarDays, Percent, Wallet, Wheat, Scale, Skull, Syringe, Mic, ChevronDown, ChevronLeft, ChevronRight,
  ClipboardCheck, HandCoins, FileText, Plus, Receipt,
} from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import BatchCard from '../components/BatchCard.jsx'
import { Empty, Button, Notice } from '../components/ui/index.jsx'
import { missingDays } from '../engine/feedPlan.js'
import DebtReminders from '../components/DebtReminders.jsx'
import AlertsPanel from '../components/AlertsPanel.jsx'
import { useActions } from '../components/ActionHost.jsx'
import { dayN, diffDays } from '../engine/dates.js'
import { formatDZD } from '../engine/money.js'
import { scheduleView } from '../engine/vaccines.js'
import { vaccineLabel } from '../lib/vaccineLabel.js'
import { days } from '../i18n/plural.js'

const PICK_KEY = 'fallous.homeBatch'

// The next vaccination of the programme that still needs doing.
function nextVaccine(batch, schedule, ops, liveCount, asOf) {
  const open = new Set(['today', 'overdue', 'partial', 'upcoming', 'postponed'])
  return schedule
    .filter((s) => s.batchId === batch.id && !s.voided)
    .map((s) => ({ ...scheduleView(s, batch, ops, liveCount, asOf), item: s }))
    .filter((v) => open.has(v.status) && v.date)
    .sort((a, b) => a.date.localeCompare(b.date))[0] || null
}

function Kpi({ icon: Icon, label, value, to, ltr = false }) {
  const body = (
    <div className="tile p-3 h-full">
      <div className="flex items-start justify-between gap-1">
        <p className="text-xs font-bold text-ink-soft leading-tight">{label}</p>
        <Icon className="w-5 h-5 text-corn-500 shrink-0" aria-hidden="true" />
      </div>
      <p className={`mt-1.5 text-2xl font-extrabold text-leaf-700 tabular-nums text-start ${ltr ? "num" : ""}`}>{value}</p>
    </div>
  )
  return to ? <Link to={to} className="block">{body}</Link> : body
}

function Tile({ icon: Icon, label, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className="tile min-h-[92px] p-3 flex flex-col items-center justify-center gap-1.5 active:scale-[.98] transition">
      <span className="w-12 h-12 rounded-2xl bg-corn-100 text-leaf-700 flex items-center justify-center"><Icon className="w-7 h-7" aria-hidden="true" /></span>
      <span className="text-lg font-extrabold text-leaf-700 leading-none">{label}</span>
    </button>
  )
}

export default function Home() {
  const { t, lang, num, date } = useI18n()
  const { user } = useAuth()
  const { data, can, engine, asOf } = useFarm()
  const { open, available } = useActions()
  const batches = live(data.batches).filter((b) => b.status !== 'closed' && !b.archived)
    .sort((a, b) => (b.receivedDate || '').localeCompare(a.receivedDate || ''))
  const [picked, setPicked] = useState(() => { try { return localStorage.getItem(PICK_KEY) } catch { return null } })
  const batch = batches.find((b) => b.id === picked) || batches[0] || null
  useEffect(() => { if (batch) { try { localStorage.setItem(PICK_KEY, batch.id) } catch { /* ignore */ } } }, [batch])
  const r = batch ? engine.batches[batch.id] : null
  const ctx = batch ? { batchId: batch.id } : {}
  const vac = useMemo(() => (batch && r ? nextVaccine(batch, data.schedule || [], data.ops, r.live, asOf) : null), [batch, r, data.schedule, data.ops, asOf])
  const roundMissing = can.dailyEntry && batches.some((b) => (engine.batches[b.id]?.live ?? 0) > 0 && missingDays(b, data.ops, asOf).includes(asOf))
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight
  const money = (c, d = 0) => (c == null ? '—' : formatDZD(c, { lang, decimals: d }))

  const vacWhen = (v) => {
    if (v.status === 'overdue' || v.status === 'partial') return t(`home.vaccineWhen.${v.status}`)
    const d = diffDays(asOf, v.date)
    if (d === 0) return t('home.vaccineWhen.today')
    if (d === 1) return t('home.vaccineWhen.tomorrow')
    return t('home.vaccineWhen.upcoming', { n: days(d, lang) })
  }

  // four big tiles of the concept; a worker gets «تلقيح» instead of «مصروف»
  const tiles = [
    available('addFeed') ? { kind: 'addFeed', icon: Wheat, label: t('tile.feed') }
      : available('feedMove') ? { kind: 'feedMove', icon: Wheat, label: t('tile.feed'), extra: { kind: 'feedIssue' } } : null,
    available('addExpense') ? { kind: 'addExpense', icon: Wallet, label: t('tile.expense') }
      : available('vaccination') ? { kind: 'vaccination', icon: Syringe, label: t('tile.vaccination') } : null,
    available('weight') && { kind: 'weight', icon: Scale, label: t('tile.weight') },
    available('mortality') && { kind: 'mortality', icon: Skull, label: t('tile.mortality') },
  ].filter(Boolean)

  const chips = [
    can.dailyEntry && { key: 'round', icon: ClipboardCheck, label: t('tile.round'), to: '/round' },
    available('addExpense') && available('vaccination') && { key: 'vaccination', icon: Syringe, label: t('tile.vaccination'), kind: 'vaccination' },
    available('sale') && { key: 'sale', icon: HandCoins, label: t('tile.sale'), kind: 'sale' },
    available('newBatch') && { key: 'newBatch', icon: Plus, label: t('tile.newBatch'), kind: 'newBatch' },
    { key: 'report', icon: FileText, label: t('tile.report'), to: batch ? `/reports/batch/${batch.id}` : '/reports' },
  ].filter(Boolean)

  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3">
        <span className="w-12 h-12 rounded-full bg-corn-100 text-leaf-700 flex items-center justify-center shrink-0"><User className="w-6 h-6" /></span>
        <div className="min-w-0">
          <p className="text-sm text-ink-soft font-semibold">{t('home.hello')}</p>
          <p className="text-xl font-extrabold text-leaf-700 truncate">{user?.displayName || t('home.farmer')}</p>
        </div>
      </section>

      {roundMissing && (
        <Link to="/round" className="block"><Notice tone="warn" title={t('round.missingToday')}>{t('round.intro')}</Notice></Link>
      )}

      {batch ? (
        <>
          <label className="tile flex items-center gap-3 px-3 min-h-[56px] relative">
            <span className="w-10 h-10 rounded-xl bg-corn-100 text-leaf-700 flex items-center justify-center shrink-0"><CalendarDays className="w-5 h-5" /></span>
            <span className="grow text-lg font-extrabold text-leaf-700 truncate">{batch.name}</span>
            {batches.length > 1 && <ChevronDown className="w-5 h-5 text-ink-faint shrink-0" />}
            {batches.length > 1 && (
              <select aria-label={t('home.batchPick')} value={batch.id} onChange={(e) => setPicked(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer">
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
          </label>

          {r && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <Kpi icon={CalendarDays} label={t('kpi.age')} value={days(Math.max(1, dayN(batch, asOf) || 1), lang)} />
                <Kpi icon={Bird} label={t('kpi.liveBirds')} value={num(r.live)} to={`/batches/${batch.id}?tab=daily`} />
                <Kpi icon={Percent} label={t('kpi.mortalityPct')} ltr value={`${num(r.mortalityPct ?? 0, r.mortalityPct && r.mortalityPct < 10 ? 1 : 0)}%`} to={`/batches/${batch.id}?tab=daily`} />
              </div>
              {can.seesMoney && (
                <div className="grid grid-cols-2 gap-2">
                  <Kpi icon={Bird} label={t('kpi.costPerChick')} value={money(r.perBirdC, 2)} to={`/batches/${batch.id}?tab=money`} />
                  <Kpi icon={Receipt} label={t('kpi.batchCost')} value={money(r.productionCostC)} to={`/batches/${batch.id}?tab=money`} />
                </div>
              )}
            </div>
          )}

          {vac && (
            <Link to={`/batches/${batch.id}?tab=health`}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${vac.status === 'overdue' ? 'bg-beak-100' : 'bg-corn-100'}`}>
              <Syringe className="w-8 h-8 text-leaf-700 shrink-0" aria-hidden="true" />
              <span className="w-px self-stretch bg-corn-500/50" aria-hidden="true" />
              <span className="grow min-w-0">
                <span className="block text-lg font-extrabold text-leaf-700">{t('home.vaccineTitle')}</span>
                <span className="block text-sm text-ink-soft font-semibold">{vaccineLabel(t, vac)} · {vacWhen(vac)} · {date(vac.date)}</span>
              </span>
              <Chevron className="w-5 h-5 text-leaf-700 shrink-0" />
            </Link>
          )}
        </>
      ) : (
        <Empty icon={Bird} action={available('newBatch') && <Button onClick={() => open('newBatch')}>{t('actions.newBatch')}</Button>}>
          {t('home.noBatches')}
        </Empty>
      )}

      {tiles.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {tiles.map((x) => <Tile key={x.kind} icon={x.icon} label={x.label} onClick={() => open(x.kind, { ...ctx, ...(x.extra || {}) })} />)}
        </div>
      )}

      {available('voice') && (
        <button type="button" onClick={() => open('voice', ctx)}
          className="w-full min-h-[64px] rounded-2xl bg-leaf-700 text-white flex items-center justify-center gap-3 text-xl font-extrabold shadow-card active:scale-[.99] transition">
          <Mic className="w-7 h-7" aria-hidden="true" />{t('home.voiceBig')}
        </button>
      )}

      {chips.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-ink-soft">{t('home.more')}</h2>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => {
              const cls = 'inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full bg-white border border-cream-200 text-leaf-700 font-bold text-sm shadow-card'
              return c.to
                ? <Link key={c.key} to={c.to} className={cls}><c.icon className="w-4 h-4" />{c.label}</Link>
                : <button key={c.key} type="button" className={cls} onClick={() => open(c.kind, c.kind === 'newBatch' ? {} : ctx)}><c.icon className="w-4 h-4" />{c.label}</button>
            })}
          </div>
        </section>
      )}

      <AlertsPanel />
      <DebtReminders />

      {batches.length > 1 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{t('home.activeBatches')}</h2>
          <div className="space-y-2">
            {batches.map((b) => <BatchCard key={b.id} batch={b} breeds={data.breeds} result={engine.batches[b.id]} showMoney={can.seesMoney} />)}
          </div>
        </section>
      )}
    </div>
  )
}
