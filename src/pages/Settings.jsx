import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Languages, History, CloudOff, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import SignOutButton from '../components/SignOutButton.jsx'
import { getTheme, setTheme, onThemeChange } from '../lib/theme.js'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { formatPhone } from '../auth/phone.js'
import { Choice } from '../components/ui/index.jsx'
import NotifyCard from '../components/NotifyCard.jsx'
import RecoveryEmailCard from '../components/settings/RecoveryEmailCard.jsx'
import { FarmCard, LimitsCard, TemplatesCard, BreedsCard, MembersCard, BackupCard, DemoCard } from '../components/settings/SettingsCards.jsx'

export default function Settings() {
  const { t, lang, setLang } = useI18n()
  const { user, signOut, isDemo } = useAuth()
  const { farm, role, can, outbox } = useFarm()
  const [pending, setPending] = useState(0)
  const [theme, setThemeState] = useState(getTheme())
  useEffect(() => onThemeChange((th) => setThemeState(th)), [])
  useEffect(() => outbox?.subscribe((list) => setPending(list.filter((e) => e.status === 'pending').length)), [outbox])
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight
  const links = [
    can.seesMoney && { to: '/audit', icon: History, label: t('audit.title') },
    { to: '/records', icon: Search, label: t('records.search') },
    { to: '/not-saved', icon: CloudOff, label: t('notSaved.title') },
  ].filter(Boolean)

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t('nav.settings')}</h1>
      <section className="card space-y-1">
        <p className="font-bold">{farm?.name}</p>
        <p className="text-sm text-ink-soft">{t(`roles.${role}`)} · {user?.displayName}
          {user?.phone && <span className="num"> · {formatPhone(user.phone)}</span>}
          {user?.email && <span className="num"> · {user.email}</span>}
        </p>
      </section>
      <section className="card space-y-2">
        <Choice label={<span className="inline-flex items-center gap-1"><Languages className="w-4 h-4" />{t('lang.choose')}</span>}
          value={lang} onChange={setLang} options={[{ value: 'ar', label: t('lang.ar') }, { value: 'fr', label: t('lang.fr') }]} />
        <Choice label={t('theme.title')} value={theme} onChange={setTheme}
          options={[{ value: 'light', label: t('theme.light') }, { value: 'dark', label: t('theme.dark') }, { value: 'system', label: t('theme.system') }]} />
      </section>
      <DemoCard />
      <RecoveryEmailCard />
      <NotifyCard />
      {can.owner && <FarmCard />}
      {can.owner && <MembersCard />}
      {can.owner && <BreedsCard />}
      {can.owner && <TemplatesCard />}
      {can.owner && <LimitsCard />}
      {can.owner && <BackupCard />}
      <section className="card divide-y divide-ink/10">
        {links.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="flex items-center gap-3 py-3 min-h-tap">
            <Icon className="w-5 h-5 text-leaf-600" /><span className="grow font-semibold">{label}</span><Chevron className="w-5 h-5 text-ink-faint" />
          </Link>
        ))}
      </section>
      {!isDemo && <SignOutButton pendingCount={pending} onSignOut={signOut} />}
    </div>
  )
}
