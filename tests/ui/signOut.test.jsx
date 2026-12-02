// Signing out wipes the phone's copy of the farm, including saves not yet
// sent. With saves waiting, the person is warned first.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import SignOutButton from '../../src/components/SignOutButton.jsx'

const setup = (pending) => {
  const onSignOut = vi.fn(async () => {})
  render(<I18nProvider><SignOutButton pendingCount={pending} onSignOut={onSignOut} /></I18nProvider>)
  return { onSignOut }
}

describe('SignOutButton', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('signs out at once when nothing is waiting', () => {
    const { onSignOut } = setup(0)
    fireEvent.click(screen.getByRole('button', { name: 'خروج' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it('warns, with the number waiting, and does not sign out by itself', () => {
    const { onSignOut } = setup(3)
    fireEvent.click(screen.getByRole('button', { name: 'خروج' }))
    expect(onSignOut).not.toHaveBeenCalled()
    expect(screen.getByText(/3/)).toBeInTheDocument()
  })

  it('signs out only if the person insists', () => {
    const { onSignOut } = setup(2)
    fireEvent.click(screen.getByRole('button', { name: 'خروج' }))
    fireEvent.click(screen.getByRole('button', { name: 'خروج رغم ذلك' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })
})
