import { useState } from 'react'
import { Phone, Mail, UserPlus, LogIn, MessageCircle, Loader2, UserRound } from 'lucide-react'
import { useAuth, authErrorKey } from '../auth/AuthContext.jsx'
import { rememberedAccounts, forget } from '../auth/accounts.js'
import { formatPhone } from '../auth/phone.js'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Button, TextInput, Notice } from '../components/ui/index.jsx'

const WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || ''

export default function Login() {
  const { t, lang, setLang } = useI18n()
  const { signIn, signUp, resetEmailPassword } = useAuth()
  const [accounts, setAccounts] = useState(rememberedAccounts)
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [method, setMethod] = useState(accounts[0] && !accounts[0].phone ? 'email' : 'phone')
  const [form, setForm] = useState({ phone: '', email: '', secret: '', secret2: '', name: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [forgotPin, setForgotPin] = useState(false)

  const isPhone = method === 'phone'
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  async function submit(e) {
    e.preventDefault()
    setError(null); setInfo(null); setBusy(true)
    try {
      if (mode === 'signup') await signUp({ method, ...form })
      else await signIn({ method, ...form })
    } catch (err) {
      setError(err.key || authErrorKey(err.code, { phone: isPhone }))
    } finally { setBusy(false) }
  }

  async function reset() {
    setError(null); setInfo(null)
    if (!form.email.trim()) return setError('auth.err.needEmailForReset')
    try { await resetEmailPassword(form.email); setInfo('auth.resetSent') } catch (err) { setError(authErrorKey(err.code)) }
  }

  function pick(acc) {
    setMode('login')
    if (acc.phone) { setMethod('phone'); setForm((f) => ({ ...f, phone: formatPhone(acc.phone), secret: '' })) }
    else { setMethod('email'); setForm((f) => ({ ...f, email: acc.email || '', secret: '' })) }
  }

  const tab = (on) => `min-h-tap rounded-xl font-semibold flex items-center justify-center gap-2 border ${on ? 'bg-leaf-500 text-white border-leaf-500' : 'bg-white border-ink/15'}`

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex justify-end">
          <button type="button" className="text-sm font-semibold text-leaf-700 min-h-tap px-2" onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}>
            {lang === 'ar' ? 'Français' : 'العربية'}
          </button>
        </div>
        <div className="text-center space-y-2">
          <img src="/icons/logo.png" alt="" className="w-20 h-20 mx-auto rounded-2xl shadow-card" />
          <h1 className="text-3xl font-bold text-leaf-700">{t('app.name')}</h1>
          <p className="text-ink-soft">{t('app.tagline')}</p>
        </div>

        {mode === 'login' && accounts.length > 0 && (
          <div className="card space-y-2">
            <p className="label">{t('auth.savedAccounts')}</p>
            {accounts.map((acc) => (
              <div key={acc.uid} className="flex items-center gap-2">
                <button type="button" onClick={() => pick(acc)} className="grow min-h-tap rounded-xl bg-cream-100 px-3 flex items-center gap-2 text-start">
                  <UserRound className="w-5 h-5 text-leaf-600" />
                  <span className="font-semibold">{acc.label}</span>
                  {acc.phone && <span className="num text-sm text-ink-faint">{formatPhone(acc.phone)}</span>}
                </button>
                <button type="button" onClick={() => setAccounts(forget(acc.uid))} className="text-xs text-ink-faint min-h-tap px-2">{t('auth.forget')}</button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={submit} noValidate className="card space-y-4">
          <h2 className="text-xl font-bold">{mode === 'login' ? t('auth.loginTitle') : t('auth.signupTitle')}</h2>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('auth.method')}>
            <button type="button" className={tab(isPhone)} aria-pressed={isPhone} onClick={() => { setMethod('phone'); setError(null) }}>
              <Phone className="w-4 h-4" />{t('auth.byPhone')}
            </button>
            <button type="button" className={tab(!isPhone)} aria-pressed={!isPhone} onClick={() => { setMethod('email'); setError(null) }}>
              <Mail className="w-4 h-4" />{t('auth.byEmail')}
            </button>
          </div>

          {mode === 'signup' && <TextInput label={t('auth.name')} value={form.name} onChange={set('name')} autoComplete="name" />}

          {isPhone ? (
            <>
              <TextInput label={t('auth.phone')} value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel"
                placeholder="0550 12 34 56" className="input num" hint={t('auth.phoneHint')} />
              <TextInput label={t('auth.pin')} value={form.secret} onChange={set('secret')} inputMode="numeric" type="password"
                maxLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="input num tracking-[0.5em]"
                hint={mode === 'signup' ? t('auth.pinHint') : undefined} />
              {mode === 'signup' && (
                <TextInput label={t('auth.pinAgain')} value={form.secret2} onChange={set('secret2')} inputMode="numeric" type="password"
                  maxLength={6} autoComplete="new-password" className="input num tracking-[0.5em]" />
              )}
            </>
          ) : (
            <>
              <TextInput label={t('auth.email')} value={form.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" className="input num" />
              <TextInput label={t('auth.password')} value={form.secret} onChange={set('secret')} type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
            </>
          )}

          {error && <Notice tone="alert">{t(error)}</Notice>}
          {info && <Notice tone="ok">{t(info)}</Notice>}

          <Button type="submit" block icon={busy ? Loader2 : mode === 'login' ? LogIn : UserPlus} disabled={busy}>
            {mode === 'login' ? t('auth.login') : t('auth.createAccount')}
          </Button>

          {mode === 'login' && (isPhone ? (
            <button type="button" className="text-sm text-leaf-700 font-semibold min-h-tap" onClick={() => setForgotPin(!forgotPin)}>{t('auth.forgotPin')}</button>
          ) : (
            <button type="button" className="text-sm text-leaf-700 font-semibold min-h-tap" onClick={reset}>{t('auth.forgotPassword')}</button>
          ))}
          {forgotPin && isPhone && (
            <Notice tone="info" title={t('auth.forgotPin')}>
              <p>{t('auth.forgotPinText')}</p>
              {WHATSAPP && (
                <a className="inline-flex items-center gap-1 font-bold mt-1" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">
                  <MessageCircle className="w-4 h-4" />{t('auth.contactWhatsapp')}
                </a>
              )}
            </Notice>
          )}
        </form>

        <p className="text-center text-sm">
          {mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
          <button type="button" className="font-bold text-leaf-700 min-h-tap" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null) }}>
            {mode === 'login' ? t('auth.createAccount') : t('auth.login')}
          </button>
        </p>
      </div>
    </div>
  )
}
