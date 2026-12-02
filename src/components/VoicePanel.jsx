import { useMemo, useRef, useState } from 'react'
import { Mic, Square, Volume2, Wand2, CheckCircle2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Button, Notice, Field, AmountInput, Choice, Select, DateInput } from './ui/index.jsx'
import { parseUtterance } from '../voice/parse.js'
import { draftSummary, applyChoice } from '../voice/drafts.js'
import { speak, hasVoice } from '../voice/tts.js'
import { newId, EXPENSE_CATEGORIES } from '../data/records.js'
import { formatDZD, toC } from '../engine/money.js'
import { FEED_TYPES } from '../engine/feed.js'
import { breedLabel, BUILTIN_BREEDS } from '../engine/breeds.js'

// Speak (or type) → review card → «تأكيد» → saved. Nothing is saved before
// «تأكيد»; only unclear fields are asked; totals come from the record builders.
// Everything the screen needs comes in props, so it can be tested alone.
const FIELDS = {
  batch: [['received', 'number'], ['unitPrice', 'money'], ['breedId', 'breed'], ['ageDayAtReception', 'number']],
  feedPurchase: [['bags', 'number'], ['feedType', 'feedType'], ['bagPrice', 'money']],
  feedIssue: [['feedType', 'feedType'], ['kg', 'number'], ['bags', 'number']],
  mortality: [['count', 'number'], ['period', 'period']],
  weight: [['sampleCount', 'number'], ['totalKg', 'number'], ['avgG', 'number']],
  vaccination: [['count', 'number']],
  sale: [['count', 'number'], ['kind', 'saleKind'], ['weightKg', 'number'], ['unitPrice', 'money']],
  payment: [['amount', 'money']],
  collection: [['amount', 'money'], ['againstId', 'receivable']],
  expense: [['category', 'category'], ['total', 'money']],
}
const BATCHLESS = new Set(['batch', 'feedPurchase', 'payment', 'collection'])

export default function VoicePanel({ provider, env, batches, currentBatchId, asOf, openWageDebts = [], openReceivables = [], breeds = BUILTIN_BREEDS, allowedKinds = null, commit, onDone }) {
  const { t, lang, num, date } = useI18n()
  const [speechLang, setSpeechLang] = useState(lang === 'fr' ? 'fr-FR' : 'ar-DZ')
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const [parsed, setParsed] = useState(null) // { drafts, ambiguities, missing, notes }
  const [answers, setAnswers] = useState({})
  const [state, setState] = useState('idle') // idle | saving | saved
  const saving = useRef(false)

  function understand(value) {
    const r = parseUtterance(value, { batches, currentBatchId, breeds, asOf, openWageDebts })
    setParsed({ ...r, drafts: r.drafts.map((d) => ({ ...d, id: newId() })) })
    setAnswers({})
    setState('idle')
  }

  function listen() {
    setError(null)
    setInterim('')
    setListening(true)
    provider.start({
      lang: speechLang,
      onInterim: setInterim,
      onText: (value) => { setText(value); understand(value) },
      onError: (code) => setError(code),
      onEnd: () => setListening(false),
    })
  }

  const drafts = useMemo(() => {
    if (!parsed) return []
    return parsed.drafts.map((d) => Object.entries(answers).reduce((acc, [field, value]) => applyChoice(acc, field, value), d))
  }, [parsed, answers])
  // a worker may say only daily records; money operations are for the owner
  const summaries = drafts.map((d) => (allowedKinds && !allowedKinds.has(d.kind) ? { writes: null, totalC: null, error: 'voice.err.notAllowed' } : draftSummary(d, env)))
  const questions = (parsed?.ambiguities || []).filter((a) => answers[a.field] === undefined)
  const canConfirm = drafts.length > 0 && questions.length === 0 && summaries.every((s) => !s.error) && state === 'idle'

  const editDraft = (i, patch) => setParsed((p) => ({ ...p, drafts: p.drafts.map((d, j) => (j === i ? { ...d, ...patch, fields: { ...d.fields, ...(patch.fields || {}) } } : d)) }))

  async function confirm() {
    if (saving.current || !canConfirm) return
    saving.current = true
    setState('saving')
    try {
      await commit(summaries.flatMap((s) => s.writes), { summaryKey: 'kind.voice' })
      setState('saved')
      onDone?.()
    } catch {
      setError('save')
      setState('idle')
    } finally { saving.current = false }
  }

  const optionLabel = (q, v) => (q.field === 'breedId' ? breedLabel(breeds.find((b) => b.id === v), lang) : formatDZD(toC(v), { lang }))
  const readAloud = () => speak(drafts.map((d, i) => `${t(`kind.${d.kind}`)}. ${summaries[i].totalC != null ? formatDZD(summaries[i].totalC, { lang }) : ''}`).join('. '), lang)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Choice value={speechLang} onChange={setSpeechLang} options={[{ value: 'ar-DZ', label: t('voice.langAr') }, { value: 'fr-FR', label: t('voice.langFr') }]} />
      </div>
      <div className="flex flex-col items-center gap-2">
        <button type="button" aria-label={listening ? t('voice.stop') : t('voice.speak')} disabled={!provider?.supported}
          onClick={() => (listening ? provider.stop() : listen())}
          className={`w-24 h-24 rounded-full flex items-center justify-center shadow-card text-white ${listening ? 'bg-alert-500 animate-pulse' : 'bg-leaf-500'} disabled:opacity-40`}>
          {listening ? <Square className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
        </button>
        <p className="text-sm font-semibold">{listening ? t('voice.listening') : t('voice.speak')}</p>
        {interim && listening && <p className="text-sm text-ink-soft text-center">{interim}</p>}
        <p className="text-xs text-ink-faint text-center">{provider?.supported ? t('voice.needsInternet') : t('voice.unsupported')}</p>
      </div>

      {error && <Notice tone="alert">{t(`voice.err.${error}`)}</Notice>}

      <Field label={t('voice.typeLabel')}>
        <textarea aria-label={t('voice.typeLabel')} className="input min-h-[72px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('voice.typeExample')} />
      </Field>
      <Button variant="soft" icon={Wand2} disabled={!text.trim()} onClick={() => understand(text)}>{t('voice.understand')}</Button>

      {parsed && parsed.drafts.length === 0 && <Notice tone="warn">{t('voice.notUnderstood')}</Notice>}

      {drafts.map((d, i) => (
        <section key={d.id} className="card space-y-2 border-s-4 border-corn-400">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">{t(`kind.${d.kind}`)}</h3>
            {summaries[i].totalC != null && <span className="font-bold" data-testid={`draft-total-${i}`}>{formatDZD(summaries[i].totalC, { lang })}</span>}
          </div>
          {!BATCHLESS.has(d.kind) && (
            <Select label={t('batch.title')} value={d.batchId || ''} onChange={(v) => editDraft(i, { batchId: v || null })}
              options={[{ value: '', label: d.kind === 'expense' ? t('alloc.farm') : '—' }, ...batches.filter((b) => b.status !== 'closed').map((b) => ({ value: b.id, label: b.name }))]} />
          )}
          <DateInput label={t('common.date')} value={d.date} onChange={(v) => editDraft(i, { date: v })} />
          <p className="text-xs text-ink-faint">{date(d.date)}</p>
          {FIELDS[d.kind].map(([key, type]) => (
            <FieldEditor key={key} type={type} label={t(`voice.field.${key}`)} value={d.fields[key]}
              onChange={(v) => editDraft(i, { fields: { [key]: v } })} breeds={breeds} receivables={openReceivables} />
          ))}
          {summaries[i].error && <p className="text-sm text-alert-700">{t(summaries[i].error, { live: num(env.liveOf(d.batchId)) })}</p>}
        </section>
      ))}

      {questions.map((q) => (
        <div key={q.field} data-testid={`question-${q.field}`} className="card space-y-2 bg-corn-50">
          <p className="font-semibold">{t(`voice.ask.${q.field}`)}</p>
          <Choice value={answers[q.field]} onChange={(v) => setAnswers((a) => ({ ...a, [q.field]: v }))}
            options={q.options.map((v) => ({ value: v, label: optionLabel(q, v) }))} />
        </div>
      ))}

      {(parsed?.notes || []).map((n) => <Notice key={n} tone="info">{t(n)}</Notice>)}

      {drafts.length > 0 && (
        <div className="flex gap-2">
          {hasVoice(lang) && <Button variant="soft" icon={Volume2} onClick={readAloud}>{t('voice.readAloud')}</Button>}
          <Button block icon={state === 'saved' ? CheckCircle2 : undefined} disabled={!canConfirm} onClick={confirm}>{t('common.confirm')}</Button>
        </div>
      )}
      <p className="text-xs text-ink-faint">{t('voice.privacy')}</p>
    </div>
  )
}

function FieldEditor({ type, label, value, onChange, breeds, receivables }) {
  const { t, lang } = useI18n()
  switch (type) {
    case 'number':
    case 'money':
      return <AmountInput label={label} value={value ?? null} onChange={(v) => onChange(v ?? undefined)} unit={type === 'money' ? t('common.dzd') : undefined} />
    case 'period':
      return <Choice label={label} value={value} onChange={onChange} options={['day', 'night', 'unknown'].map((p) => ({ value: p, label: t(`mortality.${p}`) }))} />
    case 'feedType':
      return <Choice label={label} value={value} onChange={onChange} options={FEED_TYPES.map((x) => ({ value: x, label: t(`feed.${x}`) }))} />
    case 'saleKind':
      return <Choice label={label} value={value} onChange={onChange} options={['head', 'liveKg', 'slaughterKg'].map((x) => ({ value: x, label: t(`sale.${x}`) }))} />
    case 'category':
      return <Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: t(`cat.${c}`) }))]} />
    case 'breed':
      return <Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...breeds.map((b) => ({ value: b.id, label: breedLabel(b, lang) }))]} />
    case 'receivable':
      return <Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...receivables.map((r) => ({ value: r.id, label: `${r.party || ''} · ${formatDZD(r.dueC, { lang })}` }))]} />
    default:
      return null
  }
}
