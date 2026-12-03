import { useMemo } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Sheet } from './ui/index.jsx'
import VoicePanel from './VoicePanel.jsx'
import { createSpeechProvider } from '../voice/provider.js'
import { feedStageOn } from '../engine/feedPlan.js'
import { scheduleView } from '../engine/vaccines.js'

// «إدخال بالصوت» connected to the farm: batches, birds alive, debts, feed
// stage of the day, the vaccination due. A worker can say deaths, weights,
// feed given and vaccinations; operations with money are for the owner.
const WORKER_KINDS = new Set(['mortality', 'weight', 'feedIssue', 'vaccination'])
const OPEN = new Set(['today', 'overdue', 'partial', 'upcoming', 'postponed'])

export default function VoiceSheet({ open, onClose, onSave, ctx = {} }) {
  const { t } = useI18n()
  const { data, engine, settings, asOf, can, store } = useFarm()
  const provider = useMemo(() => createSpeechProvider(), [])
  const batches = live(data.batches)
  const env = useMemo(() => ({
    settings,
    liveOf: (id) => engine.batches[id]?.live ?? 0,
    dueOf: (id) => engine.debts?.dueOf(id) ?? null,
    nextNumber: 1 + Math.max(0, ...data.batches.map((b) => Number(b.number) || 0)),
    defaultName: (n) => t('batch.defaultName', { n: String(n).padStart(2, '0') }),
  }), [settings, engine, data.batches, t])
  const readerCtx = useMemo(() => ({
    liveOf: (id) => engine.batches[id]?.live ?? 0,
    // the batch's feed programme; else the feed last given to it; else the only feed in stock
    stageOf: (id, iso) => {
      const planned = feedStageOn(batches.find((b) => b.id === id), iso)
      if (planned) return planned
      const last = live(data.ops).filter((o) => o.type === 'feedIssue' && o.batchId === id && o.date <= iso)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.seq || 0) - (a.seq || 0))[0]
      if (last) return last.feedType
      const inStock = Object.entries(engine.feed?.byType || {}).filter(([, v]) => v.stockKg > 0).map(([k]) => k)
      return inStock.length === 1 ? inStock[0] : null
    },
    // the vaccination of the programme due around that day (today, late, or within 3 days)
    scheduleOf: (id, iso) => {
      const batch = batches.find((b) => b.id === id)
      if (!batch) return null
      const views = live(data.schedule).filter((s) => s.batchId === id)
        .map((s) => scheduleView(s, batch, data.ops, engine.batches[id]?.live ?? 0, iso))
        .filter((v) => OPEN.has(v.status) && v.date && v.date <= addDaysIso(iso, 3))
        .sort((a, b) => a.date.localeCompare(b.date))
      return views[0]?.id || null
    },
  }), [batches, data.schedule, data.ops, engine.batches, engine.feed])
  const wages = (engine.debts?.payables || []).filter((p) => p.category === 'labor' && p.dueC > 0)
  const receivables = (engine.debts?.receivables || []).filter((r) => r.dueC > 0)
  const undo = async (writes) => {
    for (const w of [...writes].reverse()) {
      if (w.col === 'audit' || w.col === 'attachments') continue
      try { await store.voidRecord(w.col, w.id, t('undo.reason'), 'undo') } catch { /* already gone */ }
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('voice.title')} wide>
      <VoicePanel provider={provider} env={env} batches={batches} currentBatchId={ctx.batchId || null} asOf={asOf}
        openWageDebts={wages} openReceivables={receivables} breeds={data.breeds.length ? data.breeds : undefined}
        allowedKinds={can.manage ? null : WORKER_KINDS} readerCtx={readerCtx}
        commit={onSave} undo={undo} onDone={onClose} />
    </Sheet>
  )
}

function addDaysIso(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
