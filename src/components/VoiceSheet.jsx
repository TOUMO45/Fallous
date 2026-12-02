import { useMemo } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Sheet } from './ui/index.jsx'
import VoicePanel from './VoicePanel.jsx'
import { createSpeechProvider } from '../voice/provider.js'

// «إدخال بالصوت» connected to the farm: batches, birds alive, debts, store.
// A worker can say deaths, weights, feed given and vaccinations; operations
// with money are for the owner.
const WORKER_KINDS = new Set(['mortality', 'weight', 'feedIssue', 'vaccination'])

export default function VoiceSheet({ open, onClose, onSave, ctx = {} }) {
  const { t } = useI18n()
  const { data, engine, settings, asOf, can } = useFarm()
  const provider = useMemo(() => createSpeechProvider(), [])
  const env = useMemo(() => ({
    settings,
    liveOf: (id) => engine.batches[id]?.live ?? 0,
    dueOf: (id) => engine.debts?.dueOf(id) ?? null,
    nextNumber: 1 + Math.max(0, ...data.batches.map((b) => Number(b.number) || 0)),
    defaultName: (n) => t('batch.defaultName', { n: String(n).padStart(2, '0') }),
  }), [settings, engine, data.batches, t])
  const wages = (engine.debts?.payables || []).filter((p) => p.category === 'labor' && p.dueC > 0)
  const receivables = (engine.debts?.receivables || []).filter((r) => r.dueC > 0)

  return (
    <Sheet open={open} onClose={onClose} title={t('voice.title')} wide>
      <VoicePanel provider={provider} env={env} batches={live(data.batches)} currentBatchId={ctx.batchId || null} asOf={asOf}
        openWageDebts={wages} openReceivables={receivables} breeds={data.breeds.length ? data.breeds : undefined}
        allowedKinds={can.manage ? null : WORKER_KINDS}
        commit={onSave} onDone={onClose} />
    </Sheet>
  )
}
