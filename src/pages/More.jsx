import { Link } from 'react-router-dom'
import { ClipboardCheck, Wheat, Wallet, Search, History, CloudOff, Settings, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'

// «المزيد»: every other place of the app, big and plain.
export default function More() {
  const { t, lang } = useI18n()
  const { can } = useFarm()
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight
  const items = [
    can.dailyEntry && { to: '/round', icon: ClipboardCheck, label: t('more.round') },
    { to: '/feed', icon: Wheat, label: t('more.feed') },
    can.seesMoney && { to: '/money', icon: Wallet, label: t('more.money') },
    can.seesMoney && { to: '/advisor', icon: GraduationCap, label: t('adv.title') },
    { to: '/records', icon: Search, label: t('more.records') },
    can.seesMoney && { to: '/audit', icon: History, label: t('more.audit') },
    { to: '/not-saved', icon: CloudOff, label: t('more.notSaved') },
    { to: '/settings', icon: Settings, label: t('more.settings') },
  ].filter(Boolean)
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-extrabold text-leaf-700">{t('more.title')}</h1>
      <div className="space-y-2">
        {items.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="tile flex items-center gap-3 px-3 min-h-[64px]">
            <span className="w-11 h-11 rounded-xl bg-corn-100 text-leaf-700 flex items-center justify-center shrink-0"><Icon className="w-6 h-6" /></span>
            <span className="grow text-lg font-bold text-leaf-700">{label}</span>
            <Chevron className="w-5 h-5 text-ink-faint" />
          </Link>
        ))}
      </div>
    </div>
  )
}
