import { describe, it, expect, beforeEach } from 'vitest'
import { getTheme, setTheme, applyTheme, isDark } from '../../src/lib/theme.js'

const system = (dark) => { window.matchMedia = () => ({ matches: dark, addEventListener() {}, removeEventListener() {} }) }

describe('light / dark mode', () => {
  beforeEach(() => { localStorage.clear(); document.documentElement.className = '' })

  it('follows the phone by default', () => {
    system(true)
    expect(getTheme()).toBe('system')
    applyTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    system(false)
    applyTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('a choice is kept and wins over the phone', () => {
    system(false)
    setTheme('dark')
    expect(getTheme()).toBe('dark')
    expect(isDark()).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    setTheme('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('the browser bar colour follows', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
    system(false)
    setTheme('dark')
    expect(meta.content).toBe('#10291F')
    setTheme('light')
    expect(meta.content).toBe('#173D32')
  })
})
