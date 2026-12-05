// @vitest-environment node
// A phone account that added a recovery email: its sign-in email becomes the
// real one, and a locked note lets the phone number + PIN still find it.
import { describe, it, expect, vi } from 'vitest'
import { phoneKey, sealEmail, openEmail, signInByPhone } from '../../src/auth/recovery.js'
import { phoneToEmail } from '../../src/auth/phone.js'

describe('the locked note: phone → email', () => {
  it('is found by a key made from the number, which does not show the number', async () => {
    const k = await phoneKey('213550000001')
    expect(k).toMatch(/^[0-9a-f]{64}$/)
    expect(k).not.toContain('550000001')
    expect(await phoneKey('213550000001')).toBe(k)
  })
  it('opens only with the right PIN; nothing readable is stored', async () => {
    const sealed = await sealEmail('fatima@example.com', '213550000001', '482915')
    expect(JSON.stringify(sealed)).not.toContain('fatima')
    expect(await openEmail(sealed, '213550000001', '482915')).toBe('fatima@example.com')
    expect(await openEmail(sealed, '213550000001', '000111')).toBe(null)
    expect(await openEmail(sealed, '213660000002', '482915')).toBe(null)
  })
})

describe('signing in with the phone number', () => {
  const wrong = Object.assign(new Error('x'), { code: 'auth/invalid-credential' })

  it('a plain phone account signs in as before', async () => {
    const signIn = vi.fn(async (email) => ({ email }))
    const getSealed = vi.fn()
    const u = await signInByPhone({ digits: '213550000001', pin: '482915' }, { signIn, getSealed })
    expect(u.email).toBe(phoneToEmail('213550000001'))
    expect(getSealed).not.toHaveBeenCalled()
  })

  it('an account moved to its recovery email: the locked note gives the email, the same PIN signs in', async () => {
    const sealed = await sealEmail('fatima@example.com', '213550000001', '482915')
    const signIn = vi.fn(async (email) => { if (email.endsWith('.invalid')) throw wrong; return { email } })
    const u = await signInByPhone({ digits: '213550000001', pin: '482915' }, { signIn, getSealed: async () => sealed })
    expect(u.email).toBe('fatima@example.com')
  })

  it('a number with a recovery email and a PIN that does not open the note: says so (maybe the PIN was changed from the email link)', async () => {
    const sealed = await sealEmail('fatima@example.com', '213550000001', '482915')
    const signIn = vi.fn(async () => { throw wrong })
    await expect(signInByPhone({ digits: '213550000001', pin: '735911' }, { signIn, getSealed: async () => sealed })).rejects.toMatchObject({ code: 'auth/invalid-credential', recovery: true })
  })

  it('a wrong PIN or no note: the same «wrong phone or PIN» error, nothing more said', async () => {
    const sealed = await sealEmail('fatima@example.com', '213550000001', '482915')
    const signIn = vi.fn(async () => { throw wrong })
    await expect(signInByPhone({ digits: '213550000001', pin: '111222' }, { signIn, getSealed: async () => sealed })).rejects.toMatchObject({ code: 'auth/invalid-credential' })
    await expect(signInByPhone({ digits: '213550000001', pin: '482915' }, { signIn, getSealed: async () => null })).rejects.toMatchObject({ code: 'auth/invalid-credential' })
  })
})
