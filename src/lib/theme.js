// Light / dark mode: 'light', 'dark' or 'system' (follows the phone, the
// default). The choice is kept on this phone. Dark mode is the class «dark»
// on <html>; the colours are in index.css.
const KEY = 'fallous.theme'
const BAR = { light: '#173D32', dark: '#10291F' }
const listeners = new Set()

const systemDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)')?.matches === true

export function getTheme() {
  try { return localStorage.getItem(KEY) || 'system' } catch { return 'system' }
}

export function isDark(theme = getTheme()) {
  return theme === 'dark' || (theme === 'system' && systemDark())
}

export function applyTheme() {
  const dark = isDark()
  document.documentElement.classList.toggle('dark', dark)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.content = dark ? BAR.dark : BAR.light
  listeners.forEach((cb) => cb(getTheme(), dark))
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* ignore */ }
  applyTheme()
}

export function onThemeChange(cb) { listeners.add(cb); return () => listeners.delete(cb) }

// when the phone switches between light and dark, follow it (in 'system')
export function watchSystem() {
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
  const on = () => { if (getTheme() === 'system') applyTheme() }
  mq?.addEventListener?.('change', on)
  return () => mq?.removeEventListener?.('change', on)
}
