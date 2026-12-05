import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import ForgotPanel from '../../src/components/ForgotPanel.jsx'

const setup = (sendReset, initial = '') => {
  render(<I18nProvider><ForgotPanel initial={initial} sendReset={sendReset} whatsapp="213550000000" onBack={() => {}} /></I18nProvider>)
}
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const send = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'أرسل الرابط' })) }) }

describe('«نسيت الرمز السري؟»', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('an email: the reset link is sent to it', async () => {
    const sendReset = vi.fn(async () => {})
    setup(sendReset)
    type('رقم الهاتف أو البريد الإلكتروني', 'fatima@example.com')
    await send()
    expect(sendReset).toHaveBeenCalledWith('fatima@example.com')
    expect(screen.getByRole('status').textContent).toContain('إذا كان')
  })

  it('a phone number: asks for the recovery email, and offers WhatsApp for those who never added one', async () => {
    const sendReset = vi.fn(async () => {})
    setup(sendReset, '0550 00 00 01')
    expect(screen.getByLabelText('البريد الذي أضفته للاسترجاع')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /واتساب/ }).getAttribute('href')).toBe('https://wa.me/213550000000')
    type('البريد الذي أضفته للاسترجاع', 'fatima@example.com')
    await send()
    expect(sendReset).toHaveBeenCalledWith('fatima@example.com')
  })

  it('an unknown account gets exactly the same answer (nobody can test who uses the app)', async () => {
    const sendReset = vi.fn(async () => { throw Object.assign(new Error('x'), { code: 'auth/user-not-found' }) })
    setup(sendReset)
    type('رقم الهاتف أو البريد الإلكتروني', 'nobody@example.com')
    await send()
    expect(screen.getByRole('status').textContent).toContain('إذا كان')
  })

  it('too many tries is said plainly; a bad address is refused before sending', async () => {
    const sendReset = vi.fn(async () => { throw Object.assign(new Error('x'), { code: 'auth/too-many-requests' }) })
    setup(sendReset)
    type('رقم الهاتف أو البريد الإلكتروني', 'abc')
    await send()
    expect(sendReset).not.toHaveBeenCalled()
    type('رقم الهاتف أو البريد الإلكتروني', 'fatima@example.com')
    await send()
    expect(screen.getByRole('alert').textContent).toMatch(/محاولات كثيرة/)
  })
})
