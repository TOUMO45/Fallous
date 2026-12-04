// A spoken amount → dinars, the way the Algerian market counts.
//
// - «مليون» / «بريكة» is the market million: 1 000 000 centimes = 10 000 DA.
//   Said with «دينار» it is a real million dinars.
// - A centime / franc word anywhere means centimes (÷100); «دورو» = 5 centimes.
// - «دينار» / «دج» anywhere means dinars as said.
// - Otherwise, from 10 000 up (or any amount said with «ألف»), both readings
//   are tried against what the price is for (a chick, a bag, a kilo of live
//   chicken, a medicine…): the one that makes sense wins. When both make
//   sense, a «ألف» said aloud is read in centimes (the market habit); a
//   written figure is left for the farmer to pick. Below that: dinars.
//
// readMoney(num, { unit, category, per, sentence }) → { dinars, how, sure, alt }
//   how: 'million' | 'centimes' | 'douro' | 'dinar' | 'asSaid'
//   alt: the other reading (dinars) the farmer can switch to, or null
import { normalizeText, tokenize } from './numbers.js'

// What a price can be, in dinars (wide on purpose: only absurd readings fail).
const RANGES = {
  chick: [30, 400], // one chick
  bag: [1200, 9000], // one bag of feed
  feedKg: [30, 200],
  saleKg: [120, 900], // one kilo of chicken
  saleBird: [250, 3500], // one chicken
  saleTotal: [1000, 500000000],
  chicksTotal: [3000, 200000000],
  payment: [50, 500000000],
  expense: [50, 5000000],
}
const EXPENSE = {
  medicine: [100, 600000], vaccine: [100, 600000], labor: [500, 600000], litter: [200, 400000], heating: [150, 400000],
  electricity: [300, 600000], water: [100, 300000], vet: [500, 400000], cleaning: [100, 300000], transport: [300, 400000],
  rent: [1000, 3000000], feed: [1000, 20000000], other: [50, 5000000],
}

const DINAR = new Set(['دينار', 'دنانير', 'دج', 'da', 'dzd', 'dinar', 'dinars'].map(normalizeText))
const CENTIME = new Set(['سنتيم', 'سانتيم', 'centime', 'centimes', 'فرنك', 'فرانك', 'franc', 'francs'].map(normalizeText))

const words = (sentence) => tokenize(sentence || '').map((w) => w.replace(/^(و|ب|ف|ل|بال|وال)(?=..)/, ''))

export function plausible(dinars, { unit = 'expense', category, per } = {}) {
  const [lo, hi] = unit === 'expense' && category && EXPENSE[category] ? EXPENSE[category] : RANGES[unit] || RANGES.expense
  const x = per > 0 ? dinars / per : dinars
  return x >= lo && x <= hi
}

const round2 = (x) => Math.round(x * 100) / 100

export function readMoney(num, ctx = {}) {
  if (!num || !(num.value > 0)) return null
  const said = words(ctx.sentence)
  // «دينار جزائري» is how Google's recognizer writes any amount it hears: it is
  // not the farmer saying «dinars», so it decides nothing (plausibility does)
  const hasDinar = said.some((w, i) => DINAR.has(w) && !['جزائري', 'جزايري', 'algérien', 'algerien'].includes(said[i + 1]))
  const hasCentime = num.unitHint === 'centime' || num.unitHint === 'franc' || said.some((w) => CENTIME.has(w))
  const ok = (x) => plausible(x, ctx)
  const v = num.value

  if (num.unitHint === 'million' || num.unitHint === 'milliard') {
    const scale = num.unitHint === 'milliard' ? 1e9 : 1e6
    if (hasDinar && !hasCentime) return { dinars: round2(v * scale), how: 'dinar', sure: true, alt: round2((v * scale) / 100) }
    const dinars = round2((v * scale) / 100)
    return { dinars, how: 'million', sure: ok(dinars), alt: null }
  }
  if (num.unitHint === 'douro') return { dinars: round2((v * 5) / 100), how: 'douro', sure: true, alt: null }
  if (hasCentime) return { dinars: round2(v / 100), how: 'centimes', sure: true, alt: v }
  if (hasDinar) return { dinars: v, how: 'dinar', sure: ok(v), alt: null }

  const big = v >= 10000 || (num.thousandWord && v >= 1000)
  if (!big) return { dinars: v, how: 'asSaid', sure: ok(v), alt: null }
  const cent = round2(v / 100)
  const asOk = ok(v)
  const cOk = ok(cent)
  if (cOk && !asOk) return { dinars: cent, how: 'centimes', sure: true, alt: v }
  if (asOk && !cOk) return { dinars: v, how: 'asSaid', sure: true, alt: cent }
  if (asOk && cOk) {
    return num.thousandWord
      ? { dinars: cent, how: 'centimes', sure: true, alt: v }
      : { dinars: cent, how: 'centimes', sure: false, alt: v }
  }
  return { dinars: v, how: 'asSaid', sure: false, alt: cent }
}
