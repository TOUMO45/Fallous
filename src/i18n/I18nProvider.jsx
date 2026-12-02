import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import ar from './ar.js'
import fr from './fr.js'
import { translate } from './translate.js'
import { formatNumber, formatDate, formatDateTime } from './format.js'

const DICTS = { ar, fr }
const KEY = 'fallous.lang'
const I18nContext = createContext(null)

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'ar' || saved === 'fr') return saved
  } catch { /* private mode */ }
  return 'ar'
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const setLang = useCallback((next) => {
    setLangState(next)
    try { localStorage.setItem(KEY, next) } catch { /* ignore */ }
  }, [])

  const value = useMemo(() => {
    const dict = DICTS[lang]
    return {
      lang,
      dir,
      setLang,
      t: (key, params) => translate(dict, key, params),
      num: (n, decimals = 0) => formatNumber(n, lang, decimals),
      date: (iso) => formatDate(iso, lang),
      dateTime: (iso) => formatDateTime(iso, lang),
    }
  }, [lang, dir, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
