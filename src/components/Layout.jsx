import { NavLink, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Home, Layers, BarChart3, MoreHorizontal, Settings, Languages, Moon, Sun } from 'lucide-react'
import { isDark, setTheme, onThemeChange } from '../lib/theme.js'
import { useI18n } from '../i18n/I18nProvider.jsx'

// Brand header (the chick, «فلّوس», the farm), and the bottom bar of the
// brand concept: home, batches, reports, more. Feed, money, the daily round
// and settings are one tap away in «المزيد» and on the home screen.
export default function Layout({ children, farmName, syncBar, banner }) {
  const { t, lang, setLang } = useI18n()
  const [dark, setDark] = useState(isDark())
  useEffect(() => onThemeChange((_, d) => setDark(d)), [])
  const items = [
    { to: '/', icon: Home, label: t('nav.home'), end: true },
    { to: '/batches', icon: Layers, label: t('nav.batches') },
    { to: '/reports', icon: BarChart3, label: t('nav.reports') },
    { to: '/more', icon: MoreHorizontal, label: t('nav.more') },
  ]

  return (
    <div className="min-h-screen flex flex-col">
      {banner}
      <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur border-b border-cream-200">
        <div className="max-w-3xl mx-auto flex items-center gap-2 px-3 h-16">
          <Link to="/" className="flex items-center gap-1.5 grow min-w-0" aria-label={t('nav.home')}>
            <img src="/icons/logo.png" alt="" className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-2xl font-extrabold text-leaf-700 leading-none">{t('app.name')}</p>
              {farmName && <p className="text-xs text-ink-faint font-semibold truncate mt-0.5">{farmName}</p>}
            </div>
          </Link>
          <button type="button" onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}
            className="min-h-tap px-2.5 rounded-xl text-leaf-700 hover:bg-cream-200 flex items-center gap-1 text-sm font-bold"
            aria-label={t('lang.choose')}>
            <Languages className="w-5 h-5" />{lang === 'ar' ? 'FR' : 'ع'}
          </button>
          <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? t('theme.light') : t('theme.dark')}
            className="min-h-tap min-w-[44px] rounded-xl text-leaf-700 hover:bg-cream-200 inline-flex items-center justify-center">
            {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <Link to="/settings" className="min-h-tap min-w-[48px] rounded-xl text-leaf-700 hover:bg-cream-200 inline-flex items-center justify-center" aria-label={t('nav.settings')}>
            <Settings className="w-5 h-5" />
          </Link>
        </div>
        {syncBar}
      </header>

      <main className="grow w-full max-w-3xl mx-auto px-3 pt-3 pb-28">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-cream-200 pb-[env(safe-area-inset-bottom)]" aria-label={t('nav.menu')}>
        <div className="max-w-3xl mx-auto grid grid-cols-4 gap-1 px-2 py-1.5">
          {items.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 h-14 rounded-2xl text-xs font-bold ${isActive ? 'bg-corn-100 text-leaf-700' : 'text-ink-faint'}`}>
              <Icon className="w-6 h-6" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
