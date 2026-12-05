// Small shared building blocks. Big tap targets (48px), a word next to every
// icon, colours never alone. Pages import from here only.
import { useEffect, useId, useState } from 'react'
import { X, ChevronDown, ChevronUp, Info, AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { parseAmountInput } from '../../engine/money.js'

const VARIANTS = {
  primary: 'bg-leaf-500 text-white hover:bg-leaf-600 active:bg-leaf-700',
  accent: 'bg-corn-400 text-ink hover:bg-corn-500 active:bg-corn-600',
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  soft: 'bg-white text-ink border border-ink/15 hover:bg-cream-100',
  danger: 'bg-alert-500 text-white hover:bg-alert-700',
}

export function Button({ variant = 'primary', icon: Icon, children, className = '', block, ...rest }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 min-h-tap rounded-xl px-4 py-2 font-semibold
        transition disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  )
}

// Bottom sheet on phones, centred dialog on wide screens.
export function Sheet({ open, onClose, title, children, footer, wide }) {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] flex flex-col bg-cream rounded-t-2xl sm:rounded-2xl shadow-xl`}>
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="min-h-tap min-w-[48px] inline-flex items-center justify-center rounded-xl hover:bg-ink/5" aria-label={t('common.close')}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-4 grow">{children}</div>
        {footer && <div className="border-t border-ink/10 p-3 flex gap-2">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div className="space-y-1">
      {label && <label className="label" htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && !error && <p className="text-xs text-ink-faint">{hint}</p>}
      {error && <p className="text-sm text-alert-700 flex items-center gap-1" role="alert"><CircleAlert className="w-4 h-4" />{error}</p>}
    </div>
  )
}

export function TextInput({ label, hint, error, value, onChange, ...rest }) {
  const id = useId()
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input id={id} className="input" value={value ?? ''} onChange={(e) => onChange?.(e.target.value)} {...rest} />
    </Field>
  )
}

// Numbers typed by hand: keeps the person's text while typing, hands back a
// parsed number (or null). Accepts «٣٥٠٠», «3 500», «315,79».
export function AmountInput({ label, hint, error, value, onChange, unit, placeholder, money = unit === 'دج' || unit === 'DA', ...rest }) {
  const id = useId()
  const parse = (x) => parseAmountInput(x, { money }) // in دج «250.000» is 250 000
  const [text, setText] = useState(value == null ? '' : String(value))
  useEffect(() => {
    if (parse(text) !== value) setText(value == null ? '' : String(value))
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <div className="flex items-stretch gap-1.5">
        <input id={id} inputMode="decimal" className="input text-start tabular-nums min-w-0" value={text} placeholder={placeholder}
          onChange={(e) => { setText(e.target.value); onChange?.(parse(e.target.value)) }} {...rest} />
        {unit && <span className="shrink-0 flex items-center px-1 text-sm font-semibold text-ink-faint">{unit}</span>}
      </div>
    </Field>
  )
}

export function DateInput({ label, value, onChange, ...rest }) {
  const id = useId()
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} type="date" className="input num" value={value ?? ''} onChange={(e) => onChange?.(e.target.value)} {...rest} />
    </Field>
  )
}

export function Select({ label, value, onChange, options, hint, error, ...rest }) {
  const id = useId()
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange?.(e.target.value)} {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  )
}

// Big buttons for a short list of choices (نهار / ليل / غير معروف …)
export function Choice({ label, value, onChange, options }) {
  return (
    <div className="space-y-1">
      {label && <span className="label">{label}</span>}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 3)}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const on = o.value === value
          const Icon = o.icon
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
              className={`min-h-tap rounded-xl px-2 py-2 text-sm font-semibold border flex items-center justify-center gap-1.5
                ${on ? 'bg-leaf-500 text-white border-leaf-500' : 'bg-white border-ink/15 text-ink'}`}>
              {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}{o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function More({ children }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <div className="border-t border-ink/10 pt-2">
      <button type="button" onClick={() => setOpen(!open)} className="min-h-tap w-full flex items-center justify-between font-semibold text-leaf-700">
        {open ? t('common.less') : t('common.more')}
        {open ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
      </button>
      {open && <div className="space-y-3 pt-1">{children}</div>}
    </div>
  )
}

// Up to 4 tabs share one row; more go in rows of 3, so none hides off-screen.
export function Tabs({ tabs, value, onChange }) {
  const layout = tabs.length > 4 ? 'grid grid-cols-3' : 'grid'
  return (
    <div className={`${layout} gap-1 bg-white rounded-xl p-1 shadow-card border border-cream-200`} role="tablist"
      style={tabs.length <= 4 ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` } : undefined}>
      {tabs.map((tab) => (
        <button key={tab.value} role="tab" type="button" aria-selected={tab.value === value} onClick={() => onChange(tab.value)}
          className={`min-h-[44px] rounded-lg px-2 text-sm font-bold truncate ${tab.value === value ? 'bg-leaf-700 text-white' : 'text-ink-soft'}`}>
          {tab.label}
        </button>
      ))}
    </div>
  )
}

const TONES = {
  ok: { cls: 'bg-leaf-50 text-leaf-700', icon: CheckCircle2 },
  warn: { cls: 'bg-warn-50 text-warn-700', icon: AlertTriangle },
  alert: { cls: 'bg-alert-50 text-alert-700', icon: CircleAlert },
  info: { cls: 'bg-info-50 text-info-700', icon: Info },
  neutral: { cls: 'bg-ink/5 text-ink-soft', icon: Info },
}

export function Badge({ tone = 'neutral', icon, children }) {
  const T = TONES[tone]
  const Icon = icon || T.icon
  return <span className={`chip ${T.cls}`}><Icon className="w-3.5 h-3.5" aria-hidden="true" />{children}</span>
}

export function Notice({ tone = 'info', title, children, action }) {
  const T = TONES[tone]
  const Icon = T.icon
  return (
    <div className={`rounded-xl p-3 flex gap-2 ${T.cls}`} role={tone === 'alert' ? 'alert' : 'status'}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="grow text-sm">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  )
}

export function Empty({ icon: Icon = Info, children, action }) {
  return (
    <div className="card text-center py-8 space-y-3">
      <Icon className="w-10 h-10 mx-auto text-corn-500" aria-hidden="true" />
      <p className="text-ink-soft">{children}</p>
      {action}
    </div>
  )
}

// Ask before an action. Optional reason box (for voiding records).
export function Confirm({ open, title, message, confirmLabel, tone = 'primary', needReason, onConfirm, onCancel }) {
  const { t } = useI18n()
  const [reason, setReason] = useState('')
  useEffect(() => { if (open) setReason('') }, [open])
  return (
    <Sheet open={open} onClose={onCancel} title={title}
      footer={<>
        <Button variant="soft" onClick={onCancel} block>{t('common.cancel')}</Button>
        <Button variant={tone} onClick={() => onConfirm(reason.trim())} disabled={needReason && !reason.trim()} block>{confirmLabel || t('common.confirm')}</Button>
      </>}>
      <div className="space-y-3">
        {message && <p className="text-ink-soft">{message}</p>}
        {needReason && <TextInput label={t('common.reason')} value={reason} onChange={setReason} autoFocus />}
      </div>
    </Sheet>
  )
}

// A labelled figure: «تكلفة الطائر 315,79 دج»
export function Stat({ label, value, sub, tone }) {
  const color = tone === 'alert' ? 'text-alert-700' : tone === 'ok' ? 'text-leaf-700' : 'text-ink'
  return (
    <div className="bg-white rounded-xl p-3 shadow-card">
      <p className="text-xs text-ink-faint font-semibold">{label}</p>
      <p className={`text-lg font-bold num text-start ${color}`}>{value}</p>
      {sub && <p className="text-xs text-ink-faint">{sub}</p>}
    </div>
  )
}
