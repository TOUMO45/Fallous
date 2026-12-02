import { NavLink, Link } from 'react-router-dom'
import { Home, Bird, Wheat, Wallet, FileText, Settings, Languages } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'

// Top bar (farm name, sync state, language, settings) and a bottom bar with
// the five main places. `showMoney` hides «المال» for a worker.
export default function Layout({ children, farmName, syncBar, showMoney = true, banner }) {
  const { t, lang, setLang } = useI18n()
  const items = [
    { to: '/', icon: Home, label: t('nav.home'), end: true },
    { to: '/batches', icon: Bird, label: t('nav.batches') },
    { to: '/feed', icon: Wheat, label: t('nav.feed') },
    showMoney && { to: '/money', icon: Wallet, label: t('nav.money') },
    { to: '/reports', icon: FileText, label: t('nav.reports') },
  ].filter(Boolean)

  return (
    <div className="min-h-screen flex flex-col">
      {banner}
      <header className="sticky top-0 z-30 bg-leaf-600 text-white">
        <div className="max-w-3xl mx-auto flex items-center gap-2 px-3 h-14">
          <img src="/icons/icon.svg" alt="" className="w-8 h-8 rounded-lg" />
          <div className="grow min-w-0">
            <p className="font-bold leading-tight truncate">{farmName || t('app.name')}</p>
            <p className="text-[11px] opacity-80 leading-tight truncate">{t('app.tagline')}</p>
          </div>
          <button type="button" onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}
            className="min-h-tap px-2 rounded-xl hover:bg-white/10 flex items-center gap-1 text-sm font-semibold"
            aria-label={t('lang.choose')}>
            <Languages className="w-5 h-5" />{lang === 'ar' ? 'FR' : 'ع'}
          </button>
          <Link to="/settings" className="min-h-tap min-w-[48px] rounded-xl hover:bg-white/10 inline-flex items-center justify-center" aria-label={t('nav.settings')}>
            <Settings className="w-5 h-5" />
          </Link>
        </div>
        {syncBar}
      </header>

      <main className="grow w-full max-w-3xl mx-auto px-3 pt-3 pb-28">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-ink/10 pb-[env(safe-area-inset-bottom)]" aria-label={t('nav.menu')}>
        <div className="max-w-3xl mx-auto grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
          {items.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 h-16 text-xs font-semibold ${isActive ? 'text-leaf-600' : 'text-ink-faint'}`}>
              {({ isActive }) => (<>
                <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-leaf-50' : ''}`}><Icon className="w-6 h-6" aria-hidden="true" /></span>
                {label}
              </>)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
