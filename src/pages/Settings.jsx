import { LogOut, Languages } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { formatPhone } from '../auth/phone.js'
import { Button, Choice } from '../components/ui/index.jsx'
import NotifyCard from '../components/NotifyCard.jsx'

// Settings. Task 23 adds breeds, templates, limits, members and backup.
export default function Settings() {
  const { t, lang, setLang } = useI18n()
  const { user, signOut, isDemo } = useAuth()
  const { farm, role } = useFarm()

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t('nav.settings')}</h1>
      <section className="card space-y-2">
        <p className="font-bold">{farm?.name}</p>
        <p className="text-sm text-ink-soft">{t(`roles.${role}`)} · {user?.displayName}
          {user?.phone && <span className="num"> · {formatPhone(user.phone)}</span>}
          {user?.email && <span className="num"> · {user.email}</span>}
        </p>
      </section>
      <section className="card space-y-2">
        <Choice label={<span className="inline-flex items-center gap-1"><Languages className="w-4 h-4" />{t('lang.choose')}</span>}
          value={lang} onChange={setLang} options={[{ value: 'ar', label: t('lang.ar') }, { value: 'fr', label: t('lang.fr') }]} />
      </section>
      <NotifyCard />
      {!isDemo && <Button variant="soft" icon={LogOut} onClick={signOut} block>{t('auth.logout')}</Button>}
    </div>
  )
}
