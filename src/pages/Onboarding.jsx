import { useState } from 'react'
import { Home, KeyRound, Loader2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { Button, TextInput, Notice } from '../components/ui/index.jsx'

// First visit after sign-up: create my farm, or join one with a code from its owner.
export default function Onboarding({ removed = false }) {
  const { t } = useI18n()
  const { user, signOut, isDemo } = useAuth()
  const { createFarm, joinFarm } = useFarm()
  const [mode, setMode] = useState(null) // 'create' | 'join'
  const [name, setName] = useState('')
  const [ownerName, setOwnerName] = useState(user?.displayName || '')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function run(fn) {
    setBusy(true); setError(null)
    try { await fn() } catch (err) { setError(err.key || 'common.saveFailed') } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen px-4 py-8 flex justify-center">
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center space-y-2">
          <img src="/icons/logo.png" alt="" className="w-16 h-16 mx-auto rounded-2xl" />
          <h1 className="text-2xl font-bold">{t('onboarding.welcome', { name: user?.displayName || '' })}</h1>
          <p className="text-ink-soft">{t('onboarding.intro')}</p>
        </div>
        {removed && <Notice tone="warn" title={t('removed.title')}>{t('removed.message')}</Notice>}

        {!mode && (
          <div className="space-y-3">
            <Button block icon={Home} onClick={() => setMode('create')}>{t('onboarding.createFarm')}</Button>
            <Button block variant="soft" icon={KeyRound} onClick={() => setMode('join')}>{t('onboarding.haveCode')}</Button>
          </div>
        )}

        {mode === 'create' && (
          <div className="card space-y-3">
            <TextInput label={t('onboarding.farmName')} value={name} onChange={setName} placeholder={t('onboarding.farmNameExample')} />
            <TextInput label={t('onboarding.ownerName')} value={ownerName} onChange={setOwnerName} />
            {error && <Notice tone="alert">{t(error)}</Notice>}
            <div className="flex gap-2">
              <Button variant="soft" onClick={() => setMode(null)} block>{t('common.back')}</Button>
              <Button block disabled={!name.trim() || busy} icon={busy ? Loader2 : undefined}
                onClick={() => run(() => createFarm({ name, ownerName }))}>{t('onboarding.create')}</Button>
            </div>
          </div>
        )}

        {mode === 'join' && (
          <div className="card space-y-3">
            <TextInput label={t('onboarding.code')} value={code} onChange={setCode} className="input num uppercase tracking-widest" hint={t('onboarding.codeHint')} />
            <TextInput label={t('onboarding.yourName')} value={ownerName} onChange={setOwnerName} />
            {error && <Notice tone="alert">{t(error)}</Notice>}
            <div className="flex gap-2">
              <Button variant="soft" onClick={() => setMode(null)} block>{t('common.back')}</Button>
              <Button block disabled={code.trim().length < 6 || busy} onClick={() => run(() => joinFarm({ code, name: ownerName }))}>{t('onboarding.join')}</Button>
            </div>
          </div>
        )}

        {!isDemo && <button type="button" onClick={signOut} className="block mx-auto text-sm text-ink-faint min-h-tap">{t('auth.logout')}</button>}
      </div>
    </div>
  )
}
