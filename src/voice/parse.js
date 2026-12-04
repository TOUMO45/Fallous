// A sentence in Darija / Arabic / French → records to save. Fixed rules, no AI:
// it reads numbers and words. Amounts go through readMoney (market centimes,
// «مليون» = 10 000 DA). Totals are always computed later by the record
// builders, never here. One sentence may hold several records
// («ماتو 5 وعطيتهم 3 شكاير»).
//
//   parseUtterance(text, ctx) → { drafts, missing, notes, sure }
//   draft: { kind, fields, batchId, date, money?: { field, how, alt, sure }, sure, missing }
//   ctx: { batches, currentBatchId, breeds, asOf, openWageDebts, openReceivables,
//          liveOf(batchId), stageOf(batchId, date), scheduleOf(batchId, date) }
import { tokenize, parseNumberWords, normalizeText } from './numbers.js'
import { LEX, matches, hasAny, indexOfAny, startsAny } from './lexicon.js'
import { readMoney } from './money.js'
import { matchBreed, BUILTIN_BREEDS } from '../engine/breeds.js'
import { addDays } from '../engine/dates.js'

const V = LEX.verbs
const MONEY_HINTS = new Set(['million', 'milliard', 'franc', 'centime', 'douro'])
const NEEDS_BATCH = new Set(['mortality', 'feedIssue', 'vaccination', 'weight', 'sale'])
const isVerb = (t) => Object.values(V).some((list) => startsAny([t], list))

// ---- dates -------------------------------------------------------------------
function dateOf(tokens, asOf) {
  const joined = ` ${tokens.join(' ')} `
  if (LEX.beforeYesterday.some((w) => joined.includes(` ${w} `))) return { date: addDays(asOf, -2), used: [] }
  const ago = tokens.findIndex((t) => matches(t, LEX.ago))
  if (ago >= 0) {
    const nums = parseNumberWords(tokens.slice(ago + 1, ago + 4).join(' '))
    const after = tokens.slice(ago + 1, ago + 4)
    if (nums[0] && after.some((t) => matches(t, LEX.daysWord)) && nums[0].value > 0 && nums[0].value < 60) {
      return { date: addDays(asOf, -nums[0].value), used: [ago + 1 + nums[0].startToken] }
    }
  }
  if (hasAny(tokens, LEX.yesterday)) return { date: addDays(asOf, -1), used: [] }
  return { date: asOf, used: [] }
}

// ---- splitting one sentence into its records -----------------------------------
function kindOfToken(t) {
  for (const [k, list] of Object.entries(V)) if (startsAny([t], list)) return k
  return null
}
export function splitClauses(text) {
  const tokens = tokenize(text)
  const cuts = [0]
  let lastKind = null
  tokens.forEach((t, i) => {
    const k = kindOfToken(t)
    if (!k) return
    const joined = i > 0 && (['و', 'ثم', 'زيد', 'puis', 'et'].includes(tokens[i - 1]) || (t.startsWith('و') && kindOfToken(t.slice(1))))
    // «خلصني» inside a sale is the payment of that sale, not a new record
    const sameRecord = lastKind === 'sell' && k === 'collect'
    if (lastKind && joined && k !== lastKind && !sameRecord) cuts.push(tokens[i - 1] && ['و', 'ثم', 'زيد', 'puis', 'et'].includes(tokens[i - 1]) ? i - 1 : i)
    lastKind = k
  })
  cuts.push(tokens.length)
  const parts = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const part = tokens.slice(cuts[i], cuts[i + 1]).filter((t, j) => !(j === 0 && ['و', 'ثم', 'زيد', 'puis', 'et'].includes(t)))
    if (part.length) parts.push(part.join(' '))
  }
  return parts.length ? parts : [text]
}

// ---- what kind of record ---------------------------------------------------------
function detectKind(tokens, text, hasMoney) {
  const feed = hasAny(tokens, LEX.bags) || hasAny(tokens, LEX.feedWord) || Object.values(LEX.feedTypes).some((l) => hasAny(tokens, l))
  const chicks = hasAny(tokens, LEX.chicks)
  const category = Object.entries(LEX.categories).find(([c, l]) => c !== 'feed' && hasAny(tokens, l))?.[0]
  if (startsAny(tokens, V.sell)) return 'sale'
  if (startsAny(tokens, V.death) || (hasAny(tokens, LEX.verbs.deadAdj) && !hasMoney)) return 'mortality'
  if (startsAny(tokens, V.vaccine) || (hasAny(tokens, LEX.vaccineWord) && (startsAny(tokens, V.give) || startsAny(tokens, V.did)) && !hasMoney)) return 'vaccination'
  if (startsAny(tokens, V.weigh) || (hasAny(tokens, LEX.gram) && !hasMoney)) return 'weight'
  const newBatchWords = hasAny(tokens, LEX.batchWord) && hasAny(tokens, LEX.newBatch)
  if (chicks && (startsAny(tokens, V.arrive) || startsAny(tokens, V.buy) || newBatchWords)) return 'batch'
  if (newBatchWords) return 'batch'
  if (startsAny(tokens, V.collect) && hasMoney) return 'collection'
  if (feed) {
    if (startsAny(tokens, V.buy) || (hasMoney && !startsAny(tokens, V.give))) return 'feedPurchase'
    if (startsAny(tokens, V.give) || hasAny(tokens, LEX.kilo) || hasAny(tokens, LEX.bags)) return 'feedIssue'
  }
  if (hasAny(tokens, LEX.worker) && (startsAny(tokens, V.pay) || hasMoney) && !hasAny(tokens, LEX.categories.feed)) return 'wage'
  if (category && (hasMoney || startsAny(tokens, V.pay) || startsAny(tokens, V.buy))) return 'expense'
  if (hasMoney && (startsAny(tokens, V.pay) || startsAny(tokens, V.buy))) return 'expense'
  if (feed && hasMoney) return 'feedPurchase'
  return null
}

// ---- the parser -----------------------------------------------------------------
export function parseClause(text, ctx = {}) {
  const { batches = [], currentBatchId = null, breeds = BUILTIN_BREEDS, asOf, openWageDebts = [], openReceivables = [] } = ctx
  const tokens = tokenize(text)
  const { date, used: dateTokens } = dateOf(tokens, asOf)

  // numbers, minus a batch number («كوطة 2»), a breed («كوب 500»), a date («قبل 3 يام»)
  let batchRef = null
  const ordIdx = Object.entries(LEX.ordinals).find(([, l]) => hasAny(tokens, l))
  if (ordIdx && hasAny(tokens, LEX.batchWord)) batchRef = Number(ordIdx[0])
  const nums = parseNumberWords(text).filter((num) => {
    const p1 = tokens[num.startToken - 1] || ''
    const p2 = tokens[num.startToken - 2] || ''
    if (dateTokens.includes(num.startToken)) return false
    if (matches(p1, LEX.ago)) return false
    if (batchRef == null && (matches(p1, LEX.batchWord) || (matches(p1, LEX.numberWord) && matches(p2, LEX.batchWord)))) { batchRef = num.value; return false }
    if (['كوب', 'cobb', 'روس', 'ross'].includes(p1)) return false
    if (tokens[num.startToken] === 'ميتين' && num.startToken === num.endToken && p1 && parseNumberWords(p1).length) return false
    return true
  })
  const next = (num, k = 1) => tokens[num.endToken + k] || ''
  const prev = (num, k = 1) => tokens[num.startToken - k] || ''
  const near = (num, list, span = 2) => {
    for (let k = 1; k <= span; k++) if (matches(next(num, k), list) || matches(prev(num, k), list)) return true
    return false
  }
  const after = (num, list, span = 2) => { for (let k = 1; k <= span; k++) if (matches(next(num, k), list)) return true; return false }
  const isMoney = (num) => MONEY_HINTS.has(num.unitHint)
    || (tokens[num.startToken] || '').startsWith('ب')
    || prev(num) === 'ب' || matches(prev(num), LEX.priceMarker)
    || ['الشكاره', 'للشكاره', 'الكيلو', 'للكيلو', 'للحبه', 'الحبه', 'للواحد'].includes(prev(num))
    || after(num, LEX.dinar, 1)
  const per = (num) => {
    for (let k = 1; k <= 3; k++) {
      const w = [next(num, k), prev(num, k)]
      if (w.some((x) => matches(x, LEX.total))) return 'total'
      if (w.some((x) => matches(x, LEX.perBag)) && k <= 2) return 'bag'
      if (w.some((x) => matches(x, LEX.perUnit))) return 'unit'
      if (w.some((x) => ['الكيلو', 'للكيلو', 'le kilo'].includes(x))) return 'kg'
    }
    return null
  }
  const money = nums.filter(isMoney)
  const plain = nums.filter((x) => !isMoney(x))
  const hasMoney = money.length > 0

  const kind = detectKind(tokens, text, hasMoney)
  const draft = { kind, fields: {}, batchId: null, date, missing: [], notes: [], sure: true }
  if (!kind) return { ...draft, missing: ['kind'], sure: false }

  // which batch: said, else the one on screen, else the only open one
  const open = batches.filter((b) => b.status !== 'closed' && !b.archived && !b.voided)
  if (batchRef != null) draft.batchId = open.find((b) => Number(b.number) === batchRef)?.id || null
  if (!draft.batchId && currentBatchId) draft.batchId = currentBatchId
  if (!draft.batchId && open.length === 1) draft.batchId = open[0].id
  const batchInView = draft.batchId
  if (kind === 'batch' || kind === 'feedPurchase' || kind === 'collection') draft.batchId = null
  if (NEEDS_BATCH.has(kind) && !draft.batchId) draft.missing.push('batchId')

  const setMoney = (field, r) => {
    if (!r) { draft.missing.push(field); return }
    draft.fields[field] = r.dinars
    draft.money = { field, how: r.how, alt: r.alt, sure: r.sure }
    if (!r.sure) draft.sure = false
  }
  const f = draft.fields
  const feedType = () => Object.entries(LEX.feedTypes).find(([, l]) => hasAny(tokens, l))?.[0] || null

  switch (kind) {
    case 'batch': {
      const count = plain.find((x) => after(x, LEX.chicks) || after(x, LEX.birds)) || plain.find((x) => !near(x, LEX.ageDay, 2))
      f.received = count?.value
      const ageIdx = indexOfAny(tokens, LEX.ageDay)
      const age = ageIdx >= 0 ? plain.find((x) => x.startToken > ageIdx && x !== count) : null
      f.ageDayAtReception = age ? age.value : 1
      if (!age) draft.notes.push('voice.note.ageDefault')
      const m = matchBreed(text, breeds)
      f.breedId = m?.breedId || 'unknown'
      if (!m) draft.notes.push('voice.note.breedUnknown')
      let fromIdx = tokens.findIndex((t) => matches(t, LEX.from))
      while (fromIdx >= 0 && matches(tokens[fromIdx + 1] || '', LEX.from)) fromIdx += 1
      if (fromIdx >= 0) {
        const name = []
        for (const t of tokens.slice(fromIdx + 1, fromIdx + 4)) {
          if (t === 'ب' || parseNumberWords(t).length || isVerb(t) || matches(t, LEX.chicks) || matches(t, LEX.priceMarker)) break
          name.push(t)
        }
        if (name.length) f.supplier = name.join(' ')
      }
      const price = money[0]
      if (price) {
        const p = per(price)
        const asUnit = readMoney(price, { unit: 'chick', sentence: text })
        const asTotal = f.received ? readMoney(price, { unit: 'chicksTotal', per: 0, sentence: text }) : null
        if (p === 'total' || (p !== 'unit' && !asUnit.sure && asTotal && f.received && asTotal.dinars / f.received >= 30 && asTotal.dinars / f.received <= 400)) {
          const r = asTotal || asUnit
          setMoney('unitPrice', { ...r, dinars: Math.round((r.dinars / (f.received || 1)) * 100) / 100, alt: null })
          draft.notes.push('voice.note.totalDivided')
        } else setMoney('unitPrice', asUnit)
      } else draft.missing.push('unitPrice')
      if (f.received == null) draft.missing.push('received')
      break
    }
    case 'feedPurchase': {
      const bags = plain.find((x) => after(x, LEX.bags)) || plain[0]
      f.bags = bags?.value ?? (hasAny(tokens, ['شكاره', 'sac']) ? 1 : undefined)
      f.feedType = feedType() || (batchInView && ctx.stageOf ? ctx.stageOf(batchInView, date) : null)
      if (!feedType() && f.feedType) draft.notes.push('voice.note.stageFromPlan')
      const price = money[0]
      if (price) {
        const p = per(price)
        const asBag = readMoney(price, { unit: 'bag', sentence: text })
        const asTotal = f.bags ? readMoney(price, { unit: 'bag', per: f.bags, sentence: text }) : null
        if (f.bags > 1 && (p === 'total' || (p !== 'bag' && p !== 'unit' && !asBag.sure && asTotal?.sure))) {
          setMoney('bagPrice', { ...asTotal, dinars: Math.round((asTotal.dinars / f.bags) * 100) / 100, alt: null })
          draft.notes.push('voice.note.totalDivided')
        } else setMoney('bagPrice', asBag)
      } else draft.missing.push('bagPrice')
      if (startsAny(tokens, V.pay) || hasAny(tokens, LEX.credit)) f.paidNow = hasAny(tokens, LEX.credit) ? 0 : undefined
      if (f.bags == null) draft.missing.push('bags')
      if (!f.feedType) draft.missing.push('feedType')
      break
    }
    case 'feedIssue': {
      const kg = plain.find((x) => after(x, LEX.kilo))
      const q = plain.find((x) => after(x, LEX.quintal))
      const bags = plain.find((x) => after(x, LEX.bags)) || (!kg && !q ? plain[0] : null)
      if (kg) f.kg = kg.value
      else if (q) f.kg = q.value * 100
      else if (hasAny(tokens, LEX.quintal) && !plain.length) f.kg = 100
      else if (bags) f.bags = bags.value
      f.feedType = feedType() || (batchInView && ctx.stageOf ? ctx.stageOf(batchInView, date) : null)
      if (!feedType() && f.feedType) draft.notes.push('voice.note.stageFromPlan')
      if (!f.feedType) draft.missing.push('feedType')
      if (f.kg == null && f.bags == null) draft.missing.push('kg')
      break
    }
    case 'mortality': {
      const counts = plain.filter((x) => !after(x, LEX.kilo) && !after(x, LEX.gram))
      const periodOf = (num) => {
        for (let k = 1; k <= 3; k++) {
          if (matches(next(num, k), LEX.night)) return 'night'
          if (matches(next(num, k), LEX.day)) return 'day'
        }
        for (let k = 1; k <= 3; k++) {
          if (matches(prev(num, k), LEX.night)) return 'night'
          if (matches(prev(num, k), LEX.day)) return 'day'
        }
        return 'unknown'
      }
      if (counts.length > 1) {
        draft.parts = counts.map((x) => ({ count: x.value, period: periodOf(x) }))
        f.count = counts.reduce((s, x) => s + x.value, 0)
      } else if (counts.length === 1) {
        f.count = counts[0].value
        f.period = periodOf(counts[0])
      } else if (/(^| )(مات|ماتت|هلك|هلكت|فطس|فطست|نفق|نفقت|mort|morte)( |$)/.test(tokens.join(' ')) || hasAny(tokens, ['دجاجه', 'فلوسه', 'حبه', 'واحده'])) {
        f.count = 1
        f.period = hasAny(tokens, LEX.night) ? 'night' : hasAny(tokens, LEX.day) ? 'day' : 'unknown'
      } else draft.missing.push('count')
      break
    }
    case 'vaccination': {
      const count = plain.find((x) => !after(x, LEX.daysWord))
      f.count = count ? count.value : (draft.batchId && ctx.liveOf ? ctx.liveOf(draft.batchId) : undefined)
      if (!count && f.count != null) draft.notes.push('voice.note.allBirds')
      if (draft.batchId && ctx.scheduleOf) f.scheduleId = ctx.scheduleOf(draft.batchId, date) || undefined
      if (f.count == null) draft.missing.push('count')
      break
    }
    case 'weight': {
      const g = plain.find((x) => after(x, LEX.gram))
      const kg = plain.find((x) => after(x, LEX.kilo))
      const count = plain.find((x) => x !== kg && x !== g && (after(x, LEX.birds) || !after(x, LEX.kilo)))
      const halfAfterKilo = kg && ['ونص', 'و نص'].includes(next(kg, 2)) ? 0.5 : 0
      if (g) f.avgG = g.value
      else if (kg && count && count !== kg) { f.sampleCount = count.value; f.totalKg = kg.value + halfAfterKilo }
      else if (kg) f.avgG = Math.round((kg.value + halfAfterKilo) * 1000)
      else draft.missing.push('totalKg')
      break
    }
    case 'sale': {
      const weight = plain.find((x) => after(x, LEX.kilo)) || plain.find((x) => after(x, LEX.quintal))
      const weightKg = weight ? (after(weight, LEX.quintal) ? weight.value * 100 : weight.value) : null
      const count = plain.find((x) => x !== weight && after(x, LEX.birds)) || plain.find((x) => x !== weight)
      f.count = count?.value
      const collectIdx = indexOfAny(tokens, V.collect.length ? V.collect : [])
      const paidNum = collectIdx >= 0 ? money.find((x) => x.startToken > collectIdx) || nums.find((x) => x.startToken > collectIdx && x !== count && x !== weight) : null
      const price = money.find((x) => x !== paidNum)
      const slaughter = hasAny(tokens, LEX.slaughter)
      if (weightKg) f.weightKg = weightKg
      if (price) {
        const p = per(price)
        if (p === 'total') {
          const r = readMoney(price, { unit: 'saleTotal', sentence: text })
          const base = weightKg || f.count
          f.kind = weightKg ? (slaughter ? 'slaughterKg' : 'liveKg') : 'head'
          setMoney('unitPrice', base ? { ...r, dinars: Math.round((r.dinars / base) * 100) / 100, alt: null } : null)
          draft.notes.push('voice.note.totalDivided')
        } else if (p === 'unit' || (!weightKg && p !== 'kg')) {
          f.kind = 'head'
          setMoney('unitPrice', readMoney(price, { unit: 'saleBird', sentence: text }))
        } else {
          f.kind = slaughter ? 'slaughterKg' : 'liveKg'
          setMoney('unitPrice', readMoney(price, { unit: 'saleKg', sentence: text }))
          if (!weightKg) draft.missing.push('weightKg')
        }
      } else { f.kind = weightKg ? (slaughter ? 'slaughterKg' : 'liveKg') : 'head'; draft.missing.push('unitPrice') }
      if (paidNum) {
        const r = readMoney(paidNum, { unit: 'payment', sentence: text })
        f.paidNow = r?.dinars
        if (r && !r.sure) draft.sure = false
      } else if (hasAny(tokens, LEX.credit)) f.paidNow = 0
      else f.paidAll = true
      const sellIdx = tokens.findIndex((t) => startsAny([t], V.sell))
      const buyerTok = tokens.slice(sellIdx + 1).find((t) => t.startsWith('ل') && t.length > 2 && !parseNumberWords(t).length && !matches(t, LEX.birds) && !matches(t, LEX.total) && !matches(t, LEX.perUnit) && !['لكل'].includes(t))
      if (buyerTok) {
        const i = tokens.indexOf(buyerTok)
        const name = [buyerTok.slice(1), tokens[i + 1]].filter((w) => w && !parseNumberWords(w).length && !isVerb(w) && !matches(w, LEX.birds) && !matches(w, LEX.kilo) && !w.startsWith('ب')).join(' ')
        if (name) f.buyer = name
      }
      if (f.count == null) draft.missing.push('count')
      break
    }
    case 'wage': {
      const r = readMoney(money[0] || plain[0], { unit: 'expense', category: 'labor', sentence: text })
      const debt = openWageDebts.find((d) => d.party && normalizeText(text).includes(normalizeText(d.party))) || (openWageDebts.length === 1 ? openWageDebts[0] : null)
      if (debt) {
        draft.kind = 'payment'
        draft.batchId = null
        f.direction = 'out'
        f.againstId = debt.id
        f.party = debt.party
        setMoney('amount', r)
      } else {
        draft.kind = 'expense'
        f.category = 'labor'
        setMoney('total', r)
        if (r) f.paidNow = r.dinars
        draft.notes.push('voice.note.wageAsExpense')
      }
      break
    }
    case 'collection': {
      const r = readMoney(money[0] || plain[0], { unit: 'payment', sentence: text })
      const t = normalizeText(text)
      const rec = openReceivables.find((d) => d.party && t.includes(normalizeText(d.party))) || (openReceivables.length === 1 ? openReceivables[0] : null)
      f.direction = 'in'
      if (rec) { f.againstId = rec.id; f.party = rec.party } else draft.missing.push('againstId')
      setMoney('amount', r)
      break
    }
    case 'expense': {
      const category = Object.entries(LEX.categories).find(([c, l]) => c !== 'feed' && hasAny(tokens, l))?.[0] || (hasAny(tokens, LEX.categories.feed) ? 'feed' : null)
      f.category = category || undefined
      const price = money[0] || plain.find((x) => !after(x, LEX.categories.heating) || per(x))
      const qty = plain.find((x) => x !== price && (after(x, LEX.categories.heating) || after(x, ['قارورات', 'قاروره', 'بوطات'])))
      if (price && qty && per(price) === 'unit') {
        f.qty = qty.value
        setMoney('unitPrice', readMoney(price, { unit: 'expense', category, sentence: text }))
      } else setMoney('total', price ? readMoney(price, { unit: 'expense', category, sentence: text }) : null)
      if (startsAny(tokens, V.pay) || startsAny(tokens, V.buy)) f.paid = true
      if (hasAny(tokens, LEX.credit)) f.paid = false
      if (!category) draft.missing.push('category')
      break
    }
    default:
  }
  draft.missing = [...new Set(draft.missing)]
  if (draft.missing.length) draft.sure = false
  return draft
}

// «شريت ديماراج ب… و شكارة كرواسانس ب…»: one purchase per feed named. The
// verb said once is given to each part.
export function splitByFeed(text) {
  const tokens = tokenize(text)
  const feedAt = tokens.map((t, i) => (Object.values(LEX.feedTypes).some((l) => matches(t, l)) ? i : -1)).filter((i) => i >= 0)
  const isPrice = (t, i) => (t.startsWith('ب') && parseNumberWords(t).length > 0) || (t === 'ب' && parseNumberWords(tokens[i + 1] || '').length > 0)
  const priceAt = tokens.map((t, i) => (isPrice(t, i) ? i : -1)).filter((i) => i >= 0)
  const feedish = (t) => matches(t, LEX.bags) || matches(t, LEX.feedWord) || Object.values(LEX.feedTypes).some((l) => matches(t, l))
  const joinAt = (from, to) => {
    for (let j = from; j <= to; j++) {
      const t = tokens[j]
      if (t === 'و' || (t.length > 1 && t.startsWith('و') && (parseNumberWords(t).length > 0 || feedish(t)))) return j
    }
    return -1
  }
  // one feed name heard but two prices («شريط ذو sky ب500,000 و شكارة كرواسون ب700,000»):
  // two purchases; the part whose feed was not heard asks for it
  if (feedAt.length < 2 && priceAt.length >= 2 && tokens.some(feedish)) {
    const cut = joinAt(priceAt[0] + 1, priceAt[1])
    if (cut < 0) return [text]
    const first = tokens.slice(0, cut)
    let second = tokens.slice(cut)
    if (second[0] === 'و') second = second.slice(1)
    else second = [second[0].slice(1), ...second.slice(1)]
    const verb = first.find((t) => startsAny([t], V.buy) || startsAny([t], V.give))
    if (verb && !second.some((t) => startsAny([t], V.buy) || startsAny([t], V.give))) second = [verb, ...second]
    return [first, second].map((p) => (p.some(feedish) ? p : [...p, 'شكاره']).join(' '))
  }
  if (feedAt.length < 2) return [text]
  const cuts = [0]
  for (let k = 1; k < feedAt.length; k++) {
    const from = feedAt[k - 1] + 1
    let cut = -1
    cut = joinAt(from, feedAt[k])
    if (cut < 0) return [text]
    cuts.push(cut)
  }
  cuts.push(tokens.length)
  const verb = tokens.slice(0, feedAt[0] + 1).find((t) => startsAny([t], V.buy) || startsAny([t], V.give))
  return cuts.slice(0, -1).map((c, i) => {
    let part = tokens.slice(c, cuts[i + 1])
    if (part[0] === 'و') part = part.slice(1)
    else if (i > 0 && part[0].startsWith('و')) part = [part[0].slice(1), ...part.slice(1)]
    if (i > 0 && verb && !part.some((t) => startsAny([t], V.buy) || startsAny([t], V.give))) part = [verb, ...part]
    return part.join(' ')
  })
}

export function parseUtterance(text, ctx = {}) {
  const clauses = splitClauses(text).flatMap(splitByFeed)
  const whole = tokenize(text)
  const { date } = dateOf(whole, ctx.asOf)
  const FEED_WORD = { demarrage: 'ديماراج', croissance: 'كرواسانس', finition: 'فينيسيون' }
  const drafts = []
  for (const c of clauses) {
    let d = parseClause(c, ctx)
    // «شريت 10 شكاير ديماراج … وعطيتهم 4»: the feed of the sentence, given to the birds
    const before = drafts[drafts.length - 1]
    if (!d.kind && before && (before.kind === 'feedPurchase' || before.kind === 'feedIssue') && startsAny(tokenize(c), V.give)) {
      d = parseClause(`${c} شكاير ${FEED_WORD[before.fields.feedType] || 'علف'}`, ctx)
    }
    drafts.push(d.date === ctx.asOf && date !== ctx.asOf ? { ...d, date } : d)
  }
  const feedPrices = drafts.filter((d) => d.kind === 'feedPurchase' && d.fields.bagPrice != null)
  if (feedPrices.length === 1) {
    for (const d of drafts) {
      if (d.kind === 'feedPurchase' && d.fields.bagPrice == null) {
        d.fields.bagPrice = feedPrices[0].fields.bagPrice
        d.money = feedPrices[0].money
        d.missing = d.missing.filter((m) => m !== 'bagPrice')
        d.notes = [...(d.notes || []), 'voice.note.samePrice']
        d.sure = d.missing.length === 0 && (d.money ? d.money.sure : true)
      }
    }
  }
  const known = drafts.filter((d) => d.kind)
  const list = known
  // a batch said once is meant for every record of the sentence
  const said = list.find((d) => d.batchId && NEEDS_BATCH.has(d.kind))?.batchId
  for (const d of list) {
    if (!d.batchId && NEEDS_BATCH.has(d.kind) && said) { d.batchId = said; d.missing = d.missing.filter((m) => m !== 'batchId'); d.sure = d.missing.length === 0 && (d.money ? d.money.sure : true) }
  }
  return {
    drafts: list,
    missing: [...new Set(list.flatMap((d) => d.missing))],
    notes: [...new Set(list.flatMap((d) => d.notes || []))],
    sure: list.length > 0 && list.every((d) => d.kind && d.sure),
    ...(list.length ? {} : { missing: ['kind'] }),
  }
}
