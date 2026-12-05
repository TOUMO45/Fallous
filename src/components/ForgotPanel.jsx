import { useState } from 'react'
import { MessageCircle, Send, ArrowRight, ArrowLeft } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { TextInput, Button, Notice } from './ui/index.jsx'
import { normalizePhone } from '../auth/phone.js'

// «نسيت الرمز السري؟» — free recovery by email (Firebase sends the link):
// - an email → the link to choose a new password is sent to it;
// - a phone number → the recovery email the person added in Settings; those
//   who never added one contact the app owner (WhatsApp).
// The answer is the same whether the account exists or not.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPanel({ initial = '', sendReset, whatsapp = '', onBack }) {
  const { t, lang } = useI18n()
  const [who, setWho] = useState(initial)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)
  const phone = normalizePhone(who)
  const target = phone ? email.trim() : who.trim()
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft

  async function send() {
    setError(null)
    if (!EMAIL.test(target)) return setError(phone ? 'forgot.err.recoveryEmail' : 'forgot.err.who')
    setBusy(true)
    try {
      await sendReset(target)
      setSent(true)
    } catch (err) {
      if (err?.code === 'auth/too-many-requests') setError('auth.err.tooMany')
      else if (err?.code === 'auth/network-request-failed') setError('auth.err.network')
      else setSent(true) // unknown account or anything else: the same answer
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">{t('forgot.title')}</h2>
      <p className="text-sm text-ink-soft">{t('forgot.intro')}</p>
      <TextInput label={t('forgot.who')} value={who} onChange={(v) => { setWho(v); setSent(false) }} inputMode="email" autoComplete="username" className="input num" />
      {phone && (
        <>
          <TextInput label={t('forgot.recoveryEmail')} value={email} onChange={(v) => { setEmail(v); setSent(false) }} type="email" inputMode="email" autoComplete="email" className="input num"
            hint={t('forgot.recoveryHint')} />
          <div className="rounded-xl bg-cream-100 p-3 text-sm space-y-1">
            <p className="text-ink-soft">{t('forgot.noRecovery')}</p>
            {whatsapp && (
              <a className="inline-flex items-center gap-1.5 font-bold text-leaf-700 min-h-tap" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
                <MessageCircle className="w-4 h-4" />{t('auth.contactWhatsapp')}
              </a>
            )}
          </div>
        </>
      )}
      {error && <Notice tone="alert">{t(error)}</Notice>}
      {sent && <Notice tone="ok" title={t('forgot.sentTitle')}>{t('forgot.sent')}</Notice>}
      <Button block icon={Send} onClick={send} disabled={busy}>{t('forgot.send')}</Button>
      <button type="button" onClick={onBack} className="text-sm font-semibold text-leaf-700 min-h-tap inline-flex items-center gap-1"><Back className="w-4 h-4" />{t('forgot.back')}</button>
    </div>
  )
}
