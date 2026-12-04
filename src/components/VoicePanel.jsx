import { useMemo, useRef, useState } from 'react'
import { Mic, Square, Wand2, CheckCircle2, Undo2, Plus, RefreshCw, ArrowLeftRight } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Button, Notice, Field, AmountInput, Choice, Select } from './ui/index.jsx'
import { parseUtterance } from '../voice/parse.js'
import { draftSummary, applyChoice } from '../voice/drafts.js'
import { newId, EXPENSE_CATEGORIES } from '../data/records.js'
import { formatDZD, toC } from '../engine/money.js'
import { FEED_TYPES } from '../engine/feed.js'
import { breedLabel, BUILTIN_BREEDS } from '../engine/breeds.js'
import { addDays } from '../engine/dates.js'

// Speak (or type) → understood. When the reader is sure, the records are saved
// at once and shown with «تراجع»; otherwise one card per record asks only what
// is missing or doubtful. Totals always come from the record builders.
const FIELDS = {
  batch: [['received', 'number'], ['unitPrice', 'money'], ['breedId', 'breed'], ['ageDayAtReception', 'number']],
  feedPurchase: [['bags', 'number'], ['feedType', 'feedType'], ['bagPrice', 'money']],
  feedIssue: [['feedType', 'feedType'], ['bags', 'number'], ['kg', 'number']],
  mortality: [['count', 'number'], ['period', 'period']],
  weight: [['sampleCount', 'number'], ['totalKg', 'number'], ['avgG', 'number']],
  vaccination: [['count', 'number']],
  sale: [['count', 'number'], ['kind', 'saleKind'], ['weightKg', 'number'], ['unitPrice', 'money']],
  payment: [['amount', 'money']],
  collection: [['amount', 'money'], ['againstId', 'receivable']],
  expense: [['category', 'category'], ['total', 'money']],
}
const BATCHLESS = new Set(['batch', 'feedPurchase', 'payment', 'collection'])
const AUTO_KEY = 'fallous.voiceAuto'
const LANG_KEY = 'fallous.voiceLang'
const EXAMPLES = {
  ar: [
    'دخلت 1000 فلوس كوب الواحد بـ 100 دينار',
    'ماتو 5 فالليل و3 فالنهار',
    'عطيتهم 3 شكاير كرواسانس',
    'شريت 20 شكارة ديماراج الشكارة بـ 4200',
    'خلصت الضو بمليون ونص',
    'شريت دوا بخمسين ألف',
    'بعت 500 دجاجة 1200 كيلو الكيلو بـ 320',
    'وزنت 10 حبات جاو 18 كيلو',
    'لقحت الفلوس اليوم',
  ],
  fr: [
    "j'ai reçu 1000 poussins cobb 500 à 100 dinars",
    '4 morts cette nuit',
    'donné 100 kg croissance',
    'payé l’électricité 8000 dinars',
    'vendu 400 poulets 1000 kg à 300 le kilo',
  ],
}
const stored = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } }
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* ignore */ } }

export default function VoicePanel({ provider, env, batches, currentBatchId, asOf, openWageDebts = [], openReceivables = [], breeds = BUILTIN_BREEDS, allowedKinds = null, readerCtx = {}, commit, undo, onDone }) {
  const { t, lang, num, date } = useI18n()
  const [speechLang, setSpeechLang] = useState(() => stored(LANG_KEY, lang === 'fr' ? 'fr-FR' : 'ar-DZ'))
  const [auto, setAuto] = useState(() => stored(AUTO_KEY, true))
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [text, setText] = useState('')
  const [heard, setHeard] = useState('')
  const [error, setError] = useState(null)
  const [parsed, setParsed] = useState(null)
  const [state, setState] = useState('idle') // idle | saving | saved | undone
  const [saved, setSaved] = useState(null) // { writes, lines }
  const saving = useRef(false)
  const open = batches.filter((b) => b.status !== 'closed' && !b.archived && !b.voided)
  const ctx = { batches, currentBatchId, breeds, asOf, openWageDebts, openReceivables, ...readerCtx }

  const allowed = (d) => !allowedKinds || allowedKinds.has(d.kind)
  const summaryOf = (d) => (allowed(d) ? draftSummary(d, env) : { writes: null, totalC: null, error: 'voice.err.notAllowed' })

  // the best reading among what the phone heard (sure first, then fewer gaps)
  function best(texts) {
    const scored = texts.filter(Boolean).map((x) => {
      const r = parseUtterance(x, ctx)
      return { x, r, score: (r.sure ? 100 : 0) + r.drafts.length * 10 - r.missing.length * 3 }
    })
    scored.sort((a, b) => b.score - a.score)
    return scored[0]
  }

  async function save(drafts, how) {
    if (saving.current) return
    const sums = drafts.map(summaryOf)
    if (!drafts.length || sums.some((s) => s.error)) return
    saving.current = true
    setState('saving')
    try {
      const writes = sums.flatMap((s) => s.writes)
      await commit(writes, { summaryKey: 'kind.voice' })
      setSaved({ writes, how, lines: drafts.map((d, i) => ({ d, totalC: sums[i].totalC })) })
      setState('saved')
    } catch {
      setError('save')
      setState('idle')
    } finally { saving.current = false }
  }

  function understand(value, alternatives = []) {
    setError(null)
    const pick = best([value, ...alternatives])
    if (!pick) return
    setHeard(pick.x)
    const r = pick.r
    const withIds = { ...r, drafts: r.drafts.map((d) => ({ ...d, id: newId() })) }
    setParsed(withIds)
    setState('idle')
    if (auto && r.sure && withIds.drafts.every((d) => allowed(d) && !draftSummary(d, env).error)) save(withIds.drafts, 'auto')
  }

  function listen() {
    setError(null)
    setInterim('')
    setParsed(null)
    setSaved(null)
    setState('idle')
    setListening(true)
    provider.start({
      lang: speechLang,
      onInterim: setInterim,
      onText: (value, alternatives) => { setText(value); understand(value, alternatives) },
      onError: (code) => setError(code),
      onEnd: () => setListening(false),
    })
  }

  const drafts = parsed?.drafts || []
  const summaries = useMemo(() => drafts.map(summaryOf), [parsed]) // eslint-disable-line react-hooks/exhaustive-deps
  const canConfirm = drafts.length > 0 && summaries.every((s) => !s.error) && state === 'idle'
    && drafts.every((d) => BATCHLESS.has(d.kind) || d.kind === 'expense' || d.batchId)
  const editDraft = (i, change) => setParsed((p) => ({ ...p, drafts: p.drafts.map((d, j) => (j === i ? change(d) : d)) }))
  const money = (dinars) => formatDZD(toC(dinars), { lang })

  function reset() {
    setParsed(null); setSaved(null); setText(''); setHeard(''); setInterim(''); setError(null); setState('idle')
  }

  // ---- saved ---------------------------------------------------------------
  if (state === 'saved' || state === 'undone') {
    return (
      <div className="space-y-4">
        <div className={`rounded-2xl p-4 text-center ${state === 'undone' ? 'bg-cream-200' : 'bg-leaf-50'}`}>
          {state === 'undone' ? <Undo2 className="w-10 h-10 mx-auto text-ink-soft" /> : <CheckCircle2 className="w-12 h-12 mx-auto text-leaf-600" />}
          <p className="mt-1 text-xl font-extrabold text-leaf-700">{state === 'undone' ? t('voice.undone') : t('voice.saved')}</p>
          {heard && <p className="text-sm text-ink-soft mt-1">«{heard}»</p>}
        </div>
        <ul className="space-y-2">
          {saved.lines.map(({ d, totalC }) => (
            <li key={d.id} className="tile p-3">
              <p className="font-extrabold text-leaf-700">{t(`kind.${d.kind}`)} {d.batchId && <span className="text-ink-soft font-bold">· {batches.find((b) => b.id === d.batchId)?.name}</span>}</p>
              <p className="text-sm text-ink-soft">{lineOf(d, t, num, lang, breeds)}{totalC != null && <> · <b className="text-leaf-700">{formatDZD(totalC, { lang })}</b></>}</p>
              {d.money?.how && <p className="text-xs text-ink-faint">{t(`voice.how.${d.money.how}`)}</p>}
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          {state === 'saved' && undo && (
            <Button variant="soft" icon={Undo2} onClick={async () => { await undo(saved.writes); setState('undone') }}>{t('common.undo')}</Button>
          )}
          <Button icon={Plus} onClick={() => { reset(); listen() }} className={state === 'saved' && undo ? '' : 'col-span-2'}>{t('voice.another')}</Button>
        </div>
        <Button variant="soft" block onClick={onDone}>{t('common.done')}</Button>
      </div>
    )
  }

  // ---- listening and the card -----------------------------------------------
  return (
    <div className="space-y-4">
      <Choice value={speechLang} onChange={(v) => { setSpeechLang(v); store(LANG_KEY, v) }}
        options={[{ value: 'ar-DZ', label: t('voice.langAr') }, { value: 'fr-FR', label: t('voice.langFr') }]} />

      <div className="flex flex-col items-center gap-2">
        <button type="button" aria-label={listening ? t('voice.stop') : t('voice.speak')} disabled={!provider?.supported}
          onClick={() => (listening ? provider.stop() : listen())}
          className={`w-28 h-28 rounded-full flex items-center justify-center shadow-card text-white transition ${listening ? 'bg-alert-500 animate-pulse' : 'bg-leaf-700'} disabled:opacity-40`}>
          {listening ? <Square className="w-11 h-11" /> : <Mic className="w-12 h-12" />}
        </button>
        <p className="text-base font-extrabold text-leaf-700">{listening ? t('voice.listening') : t('voice.tapToSpeak')}</p>
        {listening && <p className="text-xs text-ink-faint">{t('voice.takeYourTime')}</p>}
        {interim && listening && <p className="text-lg text-leaf-700 text-center font-semibold">{interim}</p>}
        <p className="text-xs text-ink-faint text-center">{provider?.supported ? t('voice.needsInternet') : t('voice.unsupported')}</p>
      </div>

      {error && <Notice tone="alert">{t(`voice.err.${error}`)}</Notice>}

      {parsed && drafts.length === 0 && (
        <Notice tone="warn" title={t('voice.notUnderstood')}>{heard && `«${heard}»`}</Notice>
      )}

      {drafts.map((d, i) => (
        <DraftCard key={d.id} d={d} i={i} summary={summaries[i]} batches={open} breeds={breeds} receivables={openReceivables}
          env={env} asOf={asOf} money={money} date={date}
          onChange={(change) => editDraft(i, change)} />
      ))}

      {drafts.length > 0 && (
        <>
          {heard && <p className="text-sm text-ink-faint">{t('voice.heard')}: «{heard}»</p>}
          <div className="grid grid-cols-3 gap-2">
            <Button variant="soft" icon={RefreshCw} onClick={() => { reset(); listen() }} disabled={!provider?.supported}>{t('voice.again')}</Button>
            <Button className="col-span-2" icon={CheckCircle2} disabled={!canConfirm} onClick={() => save(drafts, 'card')}>{t('common.confirm')}</Button>
          </div>
        </>
      )}

      <details className="tile p-3" open={!provider?.supported || Boolean(error)}>
        <summary className="font-bold text-leaf-700 cursor-pointer min-h-tap flex items-center">{t('voice.typeInstead')}</summary>
        <div className="space-y-2 mt-2">
          <Field label={t('voice.typeLabel')}>
            <textarea aria-label={t('voice.typeLabel')} className="input min-h-[72px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('voice.typeExample')} />
          </Field>
          <Button variant="soft" icon={Wand2} disabled={!text.trim()} onClick={() => understand(text)}>{t('voice.understand')}</Button>
        </div>
      </details>

      {!parsed && (
        <section className="space-y-2">
          <p className="text-sm font-bold text-ink-soft">{t('voice.examples')}</p>
          <div className="flex flex-wrap gap-2">
            {(EXAMPLES[speechLang === 'fr-FR' ? 'fr' : 'ar']).map((ex) => (
              <button key={ex} type="button" onClick={() => { setText(ex); understand(ex) }}
                className="text-sm rounded-full bg-white border border-cream-200 px-3 min-h-[40px] text-leaf-700 font-semibold text-start">«{ex}»</button>
            ))}
          </div>
        </section>
      )}

      <label className="flex items-center gap-2 text-sm font-semibold text-ink-soft min-h-tap">
        <input type="checkbox" className="w-5 h-5 accent-leaf-700" checked={auto} onChange={(e) => { setAuto(e.target.checked); store(AUTO_KEY, e.target.checked) }} />
        {t('voice.autoSave')}
      </label>
    </div>
  )
}

// One record: what was understood, and only what needs settling.
function DraftCard({ d, i, summary, batches, breeds, receivables, env, asOf, money, date, onChange }) {
  const { t, lang, num } = useI18n()
  const set = (key) => (v) => onChange((x) => ({ ...x, fields: { ...x.fields, [key]: v } }))
  const needsBatch = !BATCHLESS.has(d.kind)
  const fields = FIELDS[d.kind] || []
  const shown = fields.filter(([k]) => d.missing?.includes(k) || d.fields[k] != null || (d.kind === 'sale' && k === 'weightKg' && d.fields.kind !== 'head'))
  return (
    <section className="tile p-4 space-y-3 border-s-4 border-s-corn-400">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xl font-extrabold text-leaf-700">{t(`kind.${d.kind}`)}</h3>
          <p className="text-sm text-ink-soft">{lineOf(d, t, num, lang, breeds)}</p>
        </div>
        {summary.totalC != null && <span className="text-xl font-extrabold text-leaf-700 tabular-nums" data-testid={`draft-total-${i}`}>{formatDZD(summary.totalC, { lang })}</span>}
      </div>

      {d.money && d.money.alt != null && (
        <div className={`rounded-xl px-3 py-2 ${d.money.sure ? 'bg-cream-100' : 'bg-corn-100'}`} data-testid={`money-${i}`}>
          <p className="text-sm font-semibold text-leaf-700">{t(`voice.how.${d.money.how}`)}: <b>{money(d.fields[d.money.field])}</b></p>
          <button type="button" className="mt-1 inline-flex items-center gap-1.5 min-h-[40px] rounded-full bg-white border border-cream-200 px-3 text-sm font-bold text-leaf-700"
            onClick={() => onChange((x) => applyChoice(x, x.money.field, x.money.alt))}>
            <ArrowLeftRight className="w-4 h-4" />{t('voice.switchTo', { amount: money(d.money.alt) })}
          </button>
        </div>
      )}

      {needsBatch && (
        <fieldset>
          <legend className="label">{t('batch.title')}</legend>
          <div className="flex flex-wrap gap-2">
            {d.kind === 'expense' && (
              <button type="button" aria-pressed={!d.batchId} onClick={() => onChange((x) => ({ ...x, batchId: null }))}
                className={`min-h-[44px] px-3 rounded-xl border-2 font-bold ${!d.batchId ? 'border-leaf-700 bg-leaf-50 text-leaf-700' : 'border-cream-200 bg-white'}`}>{t('alloc.farm')}</button>
            )}
            {batches.map((b) => (
              <button key={b.id} type="button" aria-pressed={d.batchId === b.id} onClick={() => onChange((x) => ({ ...x, batchId: b.id, missing: (x.missing || []).filter((m) => m !== 'batchId') }))}
                className={`min-h-[44px] px-3 rounded-xl border-2 font-bold ${d.batchId === b.id ? 'border-leaf-700 bg-leaf-50 text-leaf-700' : 'border-cream-200 bg-white'}`}>{b.name}</button>
            ))}
          </div>
        </fieldset>
      )}

      {shown.map(([key, type]) => (
        <FieldEditor key={key} type={type} label={t(`voice.field.${key}`)} value={d.fields[key]} onChange={set(key)} breeds={breeds} receivables={receivables}
          highlight={d.missing?.includes(key)} />
      ))}

      <Choice label={t('common.date')} value={d.date === asOf ? 'today' : d.date === addDays(asOf, -1) ? 'yesterday' : 'other'}
        onChange={(v) => v !== 'other' && onChange((x) => ({ ...x, date: v === 'today' ? asOf : addDays(asOf, -1) }))}
        options={[{ value: 'today', label: t('voice.today') }, { value: 'yesterday', label: t('voice.yesterday') }, ...(d.date !== asOf && d.date !== addDays(asOf, -1) ? [{ value: 'other', label: date(d.date) }] : [])]} />

      {(d.notes || []).map((n) => <p key={n} className="text-xs text-ink-faint">• {t(n)}</p>)}
      {summary.error && <p className="text-sm font-semibold text-alert-700">{t(summary.error, { live: num(env.liveOf(d.batchId)) })}</p>}
    </section>
  )
}

// A one-line description of a record, in the farmer's words.
function lineOf(d, t, num, lang, breeds) {
  const f = d.fields
  const n = (x) => (x == null ? '?' : num(x, x % 1 ? 2 : 0))
  switch (d.kind) {
    case 'batch': return `${n(f.received)} ${t('voice.unit.chicks')} · ${breedLabel(breeds.find((b) => b.id === f.breedId), lang) || '?'} · ${n(f.unitPrice)} ${t('common.dzd')}/${t('voice.unit.chick')}`
    case 'mortality': return d.parts ? d.parts.map((p) => `${n(p.count)} ${t(`mortality.${p.period}`)}`).join(' + ') : `${n(f.count)} · ${t(`mortality.${f.period || 'unknown'}`)}`
    case 'feedPurchase': return `${n(f.bags)} ${t('common.bags')} ${f.feedType ? t(`feed.${f.feedType}`) : '?'} · ${n(f.bagPrice)} ${t('common.dzd')}/${t('voice.unit.bag')}`
    case 'feedIssue': return `${f.kg != null ? `${n(f.kg)} ${t('common.kg')}` : `${n(f.bags)} ${t('common.bags')}`} ${f.feedType ? t(`feed.${f.feedType}`) : '?'}`
    case 'weight': return f.avgG != null ? `${n(f.avgG)} ${t('common.g')}` : `${n(f.sampleCount)} → ${n(f.totalKg)} ${t('common.kg')}`
    case 'vaccination': return `${n(f.count)}`
    case 'sale': return `${n(f.count)} · ${f.weightKg ? `${n(f.weightKg)} ${t('common.kg')} · ` : ''}${n(f.unitPrice)} ${t('common.dzd')}${f.kind === 'head' ? `/${t('voice.unit.bird')}` : `/${t('common.kg')}`}${f.buyer ? ` · ${f.buyer}` : ''}${f.paidNow === 0 ? ` · ${t('voice.credit')}` : ''}`
    case 'expense': return `${f.category ? t(`catShort.${f.category}`) : '?'}${f.qty ? ` · ${n(f.qty)} × ${n(f.unitPrice)}` : ''}`
    case 'payment':
    case 'collection': return f.party || ''
    default: return ''
  }
}

function FieldEditor({ type, label, value, onChange, breeds, receivables, highlight }) {
  const { t, lang } = useI18n()
  const wrap = (el) => <div className={highlight ? 'rounded-xl ring-2 ring-corn-400 p-1' : ''}>{el}</div>
  switch (type) {
    case 'number':
    case 'money':
      return wrap(<AmountInput label={label} value={value ?? null} onChange={(v) => onChange(v ?? undefined)} unit={type === 'money' ? t('common.dzd') : undefined} />)
    case 'period':
      return wrap(<Choice label={label} value={value} onChange={onChange} options={['day', 'night', 'unknown'].map((p) => ({ value: p, label: t(`mortality.${p}`) }))} />)
    case 'feedType':
      return wrap(<Choice label={label} value={value} onChange={onChange} options={FEED_TYPES.map((x) => ({ value: x, label: t(`feed.${x}`) }))} />)
    case 'saleKind':
      return wrap(<Choice label={label} value={value} onChange={onChange} options={['head', 'liveKg', 'slaughterKg'].map((x) => ({ value: x, label: t(`sale.${x}`) }))} />)
    case 'category':
      return wrap(<Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: t(`cat.${c}`) }))]} />)
    case 'breed':
      return wrap(<Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...breeds.map((b) => ({ value: b.id, label: breedLabel(b, lang) }))]} />)
    case 'receivable':
      return wrap(<Select label={label} value={value || ''} onChange={onChange} options={[{ value: '', label: '—' }, ...receivables.map((r) => ({ value: r.id, label: `${r.party || ''} · ${formatDZD(r.dueC, { lang })}` }))]} />)
    default:
      return null
  }
}
