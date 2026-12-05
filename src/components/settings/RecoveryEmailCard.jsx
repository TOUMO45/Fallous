import { useEffect, useState } from 'react'
import { MailCheck, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { TextInput, Button, Notice } from '../ui/index.jsx'

// «بريد للاسترجاع» (phone accounts): with it, a forgotten PIN is recovered by
// a link sent to this email — free, no SMS.
export default function RecoveryEmailCard() {
  const { t } = useI18n()
  const { user, isDemo, addRecoveryEmail, recoveryEmailOf } = useAuth()
  const [active, setActive] = useState(null)
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isDemo || user?.phone) return undefined
    let alive = true
    recoveryEmailOf?.().then((e) => { if (alive) setActive(e) }).catch(() => {})
    return () => { alive = false }
  }, [isDemo, user, recoveryEmailOf])

  if (isDemo) return null
  if (!user?.phone) {
    if (!active) return null
    return (
      <section className="card flex items-start gap-2">
        <ShieldCheck className="w-5 h-5 text-leaf-600 shrink-0 mt-0.5" />
        <p className="text-sm">{t('recovery.active', { email: active })}</p>
      </section>
    )
  }

  async function save() {
    setError(null); setBusy(true)
    try {
      const to = await addRecoveryEmail({ email, pin })
      setSentTo(to); setPin('')
    } catch (err) {
      setError(err.key || 'common.saveFailed')
    } finally { setBusy(false) }
  }

  return (
    <section className="card space-y-3">
      <h2 className="font-bold flex items-center gap-2"><MailCheck className="w-5 h-5 text-leaf-600" />{t('recovery.title')}</h2>
      <p className="text-sm text-ink-soft">{t('recovery.intro')}</p>
      <TextInput label={t('recovery.email')} value={email} onChange={setEmail} type="email" inputMode="email" autoComplete="email" className="input num" />
      <TextInput label={t('recovery.pin')} value={pin} onChange={setPin} type="password" inputMode="numeric" maxLength={6} autoComplete="current-password" className="input num tracking-[0.5em]" />
      {error && <Notice tone="alert">{t(error)}</Notice>}
      {sentTo && <Notice tone="ok">{t('recovery.sent', { email: sentTo })}</Notice>}
      <Button block onClick={save} disabled={busy || !email.trim() || pin.length < 6}>{t('recovery.save')}</Button>
    </section>
  )
}
