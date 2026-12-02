import { describe, it, expect } from 'vitest'
import { toC, fromC, mulC, parseAmountInput, formatDZD, splitAllocation } from '../../src/engine/money.js'

describe('money in centimes', () => {
  it('chick purchase 1000 × 100 DA = 100 000 DA (§21-أ)', () => {
    expect(fromC(mulC(toC(100), 1000))).toBe(100000)
  })

  it('feed 4 bags × 3 500 DA = 14 000 DA (§21-ب)', () => {
    expect(fromC(mulC(toC(3500), 4))).toBe(14000)
  })

  it('stores whole centimes', () => {
    expect(toC(315.79)).toBe(31579)
    expect(toC(0.1 + 0.2)).toBe(30)
  })
})

describe('parseAmountInput', () => {
  it('reads Arabic-Indic digits, spaces and French decimals (Review Focus 2)', () => {
    expect(parseAmountInput('٣٥٠٠')).toBe(3500)
    expect(parseAmountInput('3 500')).toBe(3500)
    expect(parseAmountInput('3.500,00')).toBe(3500)
    expect(parseAmountInput('315.79')).toBe(315.79)
    expect(parseAmountInput('315,79')).toBe(315.79)
    expect(parseAmountInput('1,250.5')).toBe(1250.5)
    expect(parseAmountInput('۲۵')).toBe(25)
  })

  it('money: «3.500» and «250.000» are thousands, as written in Algeria', () => {
    const money = { money: true }
    expect(parseAmountInput('3.500', money)).toBe(3500)
    expect(parseAmountInput('250.000', money)).toBe(250000)
    expect(parseAmountInput('3,500', money)).toBe(3500)
    expect(parseAmountInput('250.000 دج', money)).toBe(250000)
    expect(parseAmountInput('315.79', money)).toBe(315.79)
    expect(parseAmountInput('315,5', money)).toBe(315.5)
    expect(parseAmountInput('0.500', money)).toBe(0.5) // «0.» is never thousands
  })

  it('not money (a weight): «1.250» stays 1.25', () => {
    expect(parseAmountInput('1.250')).toBe(1.25)
  })

  it('refuses text and empty input', () => {
    expect(parseAmountInput('abc')).toBe(null)
    expect(parseAmountInput('')).toBe(null)
    expect(parseAmountInput('-5')).toBe(null)
  })
})

describe('formatDZD', () => {
  it('rounds only when showing', () => {
    expect(formatDZD(toC(315.789), { lang: 'fr', decimals: 2 })).toBe('315,79 DA')
    expect(formatDZD(toC(14000), { lang: 'ar' })).toBe('14 000 دج')
    expect(formatDZD(null, { lang: 'ar' })).toBe('—')
  })
})

describe('splitAllocation', () => {
  it('splits by percent and the parts add up exactly to the bill', () => {
    const parts = splitAllocation(toC(1000), [{ key: 'a', pct: 33.33 }, { key: 'b', pct: 33.33 }, { key: 'c', pct: 33.34 }])
    expect(parts.reduce((s, p) => s + p.amountC, 0)).toBe(toC(1000))
    expect(parts.map((p) => p.key)).toEqual(['a', 'b', 'c'])
  })

  it('keeps given amounts as they are', () => {
    const parts = splitAllocation(toC(9000), [{ key: 'a', amountC: toC(4500) }, { key: 'b', amountC: toC(4500) }])
    expect(parts).toEqual([{ key: 'a', amountC: toC(4500) }, { key: 'b', amountC: toC(4500) }])
  })
})
