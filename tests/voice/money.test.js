// @vitest-environment node
// Amounts as Algerians say them → dinars. The market counts in centimes:
// «مليون» = 10 000 DA, «عشرين ألف» for a small thing = 200 DA, but «4000» for a
// bag of feed is 4 000 DA. The reading is chosen from what the price is for.
import { describe, it, expect } from 'vitest'
import { parseNumberWords } from '../../src/voice/numbers.js'
import { readMoney } from '../../src/voice/money.js'

const read = (said, unit, extra = {}) => readMoney(parseNumberWords(said)[0], { unit, sentence: said, ...extra })

describe('market millions are centimes', () => {
  it('«12 مليون» for 1000 chicks = 120 000 DA; «مليون ونص» = 15 000 DA', () => {
    expect(read('12 مليون', 'chicksTotal')).toMatchObject({ dinars: 120000, how: 'million', sure: true })
    expect(read('مليون ونص', 'expense')).toMatchObject({ dinars: 15000, how: 'million' })
  })
  it('«2 مليون دينار» said with «دينار» is two million dinars', () => {
    expect(read('2 مليون دينار', 'saleTotal')).toMatchObject({ dinars: 2000000, how: 'dinar' })
  })
})

describe('thousands: centimes when the price would be absurd in dinars', () => {
  it('chick «ميه وعشرين ألف»? no: «عشرين ألف» for a chick = 200 DA', () => {
    expect(read('عشرين ألف', 'chick')).toMatchObject({ dinars: 200, how: 'centimes', sure: true, alt: 20000 })
  })
  it('a bag of feed «ربعمية ألف» = 4 000 DA, but «4000» is already dinars', () => {
    expect(read('ربعمية ألف', 'bag')).toMatchObject({ dinars: 4000, how: 'centimes', sure: true })
    expect(read('4000', 'bag')).toMatchObject({ dinars: 4000, how: 'asSaid', sure: true })
  })
  it('live chicken per kg «تلتين ألف» = 300 DA; «320» stays 320', () => {
    expect(read('تلاتين ألف', 'saleKg')).toMatchObject({ dinars: 300, how: 'centimes' })
    expect(read('320', 'saleKg')).toMatchObject({ dinars: 320, how: 'asSaid', sure: true })
  })
  it('medicine «خمسين ألف» = 500 DA (market habit), with the dinars reading offered', () => {
    expect(read('خمسين ألف', 'expense', { category: 'medicine' })).toMatchObject({ dinars: 500, how: 'centimes', alt: 50000 })
  })
  it('written «30000» for medicine: 300 DA and 30 000 DA both make sense → not sure, the farmer picks', () => {
    const r = read('30000', 'expense', { category: 'medicine' })
    expect(r.sure).toBe(false)
    expect([r.dinars, r.alt].sort((a, b) => a - b)).toEqual([300, 30000])
  })
  it('a centime word anywhere decides: «خمسين ألف سنتيم» = 500 DA', () => {
    expect(read('خمسين ألف سنتيم', 'expense', { category: 'water' })).toMatchObject({ dinars: 500, how: 'centimes', sure: true })
  })
  it('written «30000» for the worker: 300 DA is too little → 30 000 DA', () => {
    expect(read('30000', 'expense', { category: 'labor' })).toMatchObject({ dinars: 30000, how: 'asSaid', sure: true })
  })
  it('«دينار» decides the other way: «عشرين ألف دينار» = 20 000 DA', () => {
    expect(read('عشرين ألف دينار', 'expense', { category: 'labor' })).toMatchObject({ dinars: 20000, how: 'dinar', sure: true })
  })
  it('«عشرين دورو» = 1 DA', () => {
    expect(read('عشرين دورو', 'expense')).toMatchObject({ dinars: 1, how: 'douro' })
  })
})

describe('«دينار جزائري» is added by the phone, not said', () => {
  it('«500,000 دينار جزائري» for a bag of feed = 5 000 DA', () => {
    expect(read('500,000 دينار جزائري', 'bag')).toMatchObject({ dinars: 5000, how: 'centimes' })
  })
  it('«دينار» said alone still means dinars', () => {
    expect(read('5000 دينار', 'bag')).toMatchObject({ dinars: 5000, how: 'dinar' })
  })
})

describe('small amounts are dinars', () => {
  it('«3500» for medicine = 3 500 DA; «ميه وعشرين» for a chick = 120 DA', () => {
    expect(read('3500', 'expense', { category: 'medicine' })).toMatchObject({ dinars: 3500, how: 'asSaid', sure: true })
    expect(read('ميه وعشرين', 'chick')).toMatchObject({ dinars: 120, how: 'asSaid', sure: true })
  })
  it('an impossible price is not sure: a chick at 9 000 DA', () => {
    expect(read('9000', 'chick').sure).toBe(false)
  })
})
