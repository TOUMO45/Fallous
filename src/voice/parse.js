// A sentence in Darija / Arabic / French → proposed records for review.
// Fixed rules only (no AI): the parser reads numbers and words; it never adds
// up money — totals are computed by the record builders and the engine.
// Anything unclear is asked (missing / ambiguities), never guessed.
//
//   parseUtterance(text, { batches, currentBatchId, breeds, asOf, openWageDebts })
//   → { drafts: [{ kind, fields, batchId, date, linkId? }], missing: [field], ambiguities: [{ field, options }], notes: [key] }
import { tokenize, parseNumberWords, normalizeText } from './numbers.js'
import { LEX, hasAny, indexOfAny } from './lexicon.js'
import { matchBreed, BUILTIN_BREEDS } from '../engine/breeds.js'
import { addDays } from '../engine/dates.js'

const startsWithAny = (tokens, list) => tokens.some((t) => list.some((w) => t === w || (w.length > 3 && t.startsWith(w))))

function detectKind(tokens, text) {
  const v = LEX.verbs
  const feed = hasAny(tokens, LEX.bags) || hasAny(tokens, LEX.feedWord) || Object.values(LEX.feedTypes).some((l) => hasAny(tokens, l))
  if (startsWithAny(tokens, v.death)) return 'mortality'
  if (startsWithAny(tokens, v.vaccine)) return 'vaccination'
  if (startsWithAny(tokens, v.sell)) return 'sale'
  if (startsWithAny(tokens, v.collect)) return 'collection'
  if (startsWithAny(tokens, v.batch) && (hasAny(tokens, LEX.birds) || matchBreed(text))) return 'batch'
  if (startsWithAny(tokens, v.buy)) return feed ? 'feedPurchase' : 'expense'
  if (startsWithAny(tokens, v.pay)) {
    if (hasAny(tokens, LEX.worker)) return 'wage'
    if (feed && hasAny(tokens, LEX.verbs.issue) && !hasAny(tokens, LEX.dinar)) return 'feedIssue'
    return 'expense'
  }
  if (startsWithAny(tokens, v.issue) && feed) return 'feedIssue'
  if (startsWithAny(tokens, v.weigh)) return 'weight'
  return null
}

function dateOf(tokens, text, asOf) {
  const t = normalizeText(text)
  if (LEX.beforeYesterday.some((w) => t.includes(w))) return addDays(asOf, -2)
  if (hasAny(tokens, LEX.yesterday)) return addDays(asOf, -1)
  return asOf
}

export function parseUtterance(text, ctx = {}) {
  const { batches = [], currentBatchId = null, breeds = BUILTIN_BREEDS, asOf, openWageDebts = [] } = ctx
  const tokens = tokenize(text)
  const out = { drafts: [], missing: [], ambiguities: [], notes: [] }
  const kind = detectKind(tokens, text)
  if (!kind) { out.missing.push('kind'); return out }
  const date = dateOf(tokens, text, asOf)

  // numbers, minus those that are a batch number («كوطة رقم زوج») or part of a breed name («كوب 500»)
  let nums = parseNumberWords(text)
  let batchRef = null
  nums = nums.filter((num) => {
    // «كوطة 2», «الكوطة رقم زوج»: the number right after the word (or after «رقم»)
    const p1 = tokens[num.startToken - 1]
    const p2 = tokens[num.startToken - 2]
    if (batchRef == null && (LEX.batchWord.includes(p1) || (LEX.numberWord.includes(p1) && LEX.batchWord.includes(p2)))) { batchRef = num.value; return false }
    const prev = tokens[num.startToken - 1]
    if (prev && ['كوب', 'cobb', 'روس', 'ross'].includes(prev)) return false
    return true
  })
  const next = (num, k = 1) => tokens[num.endToken + k]
  const prevTok = (num) => tokens[num.startToken - 1]
  const isPrice = (num) => (num.prefix === 'ب') || LEX.priceMarker.includes(prevTok(num) || '') || normalizeText(tokens[num.startToken] || '').startsWith('ب')
  const followedBy = (list) => (num) => list.includes(next(num) || '') || list.includes(next(num, 2) || '')
  const price = nums.find(isPrice)
  const firstOther = (...exclude) => nums.find((x) => !exclude.includes(x))

  // batch: explicit reference, else the batch in view, else the only open one
  const open = batches.filter((b) => b.status !== 'closed' && !b.voided)
  let batchId = null
  if (batchRef != null) batchId = open.find((b) => Number(b.number) === batchRef)?.id || null
  if (!batchId && currentBatchId) batchId = currentBatchId
  if (!batchId && open.length === 1) batchId = open[0].id
  const needsBatch = !['batch', 'feedPurchase', 'expense', 'wage', 'collection'].includes(kind)
  if (needsBatch && !batchId) out.missing.push('batchId')

  // money: dinars or not? millions and old francs are always checked
  const money = (num) => {
    if (!num) return null
    if (num.unitHint === 'million') { out.ambiguities.push({ field: 'amount', options: [num.value * 10000, num.value * 1e6] }); return num.value * 10000 }
    if (num.unitHint === 'franc') { out.ambiguities.push({ field: 'amount', options: [num.value / 100, num.value] }); return num.value / 100 }
    if (num.unitHint === 'centime') return num.value / 100
    if (!hasAny(tokens, LEX.dinar)) out.ambiguities.push({ field: 'currency', options: [num.value, num.value / 100] })
    return num.value
  }
  const draft = (k, fields, extra = {}) => ({ kind: k, fields, batchId, date, ...extra })

  switch (kind) {
    case 'batch': {
      const count = nums.find(followedBy(LEX.birds)) || firstOther(price)
      const m = matchBreed(text, breeds)
      const fields = { received: count?.value, unitPrice: money(price) ?? undefined, breedId: m?.breedId }
      if (m?.confidence === 'suggest') out.ambiguities.push({ field: 'breedId', options: [m.breedId, 'unknown'] })
      const ageIdx = indexOfAny(tokens, LEX.ageDay)
      const age = ageIdx >= 0 ? nums.find((x) => x.startToken > ageIdx) : null
      if (age) fields.ageDayAtReception = age.value
      out.drafts.push(draft('batch', fields, { batchId: null }))
      for (const f of ['received', 'unitPrice', 'breedId', 'ageDayAtReception']) if (fields[f] == null) out.missing.push(f)
      break
    }
    case 'feedPurchase': {
      const bags = nums.find(followedBy(LEX.bags)) || firstOther(price)
      const feedType = Object.entries(LEX.feedTypes).find(([, l]) => hasAny(tokens, l))?.[0]
      const fields = { bags: bags?.value, feedType, bagPrice: money(price) ?? undefined }
      out.drafts.push(draft('feedPurchase', fields, { batchId: null }))
      for (const f of ['bags', 'feedType', 'bagPrice']) if (fields[f] == null) out.missing.push(f)
      break
    }
    case 'feedIssue': {
      const kg = nums.find(followedBy(LEX.kilo))
      const bags = nums.find(followedBy(LEX.bags))
      const feedType = Object.entries(LEX.feedTypes).find(([, l]) => hasAny(tokens, l))?.[0]
      const fields = { feedType, kg: kg?.value, bags: bags?.value }
      out.drafts.push(draft('feedIssue', fields))
      if (!feedType) out.missing.push('feedType')
      if (fields.kg == null && fields.bags == null) out.missing.push('kg')
      break
    }
    case 'mortality': {
      const linkId = nums.length > 1 ? `v${Date.now().toString(36)}` : undefined
      for (const num of nums) {
        const around = tokens.slice(num.endToken + 1, num.endToken + 4)
        const period = around.some((t) => LEX.night.includes(t)) ? 'night' : around.some((t) => LEX.day.includes(t)) ? 'day' : 'unknown'
        out.drafts.push(draft('mortality', { count: num.value, period }, linkId ? { linkId } : {}))
      }
      if (!nums.length) { out.drafts.push(draft('mortality', { period: 'unknown' })); out.missing.push('count') }
      break
    }
    case 'vaccination': {
      const count = nums[0]
      out.drafts.push(draft('vaccination', count ? { count: count.value } : {}))
      if (!count) out.missing.push('count')
      break
    }
    case 'sale': {
      const weight = nums.find(followedBy(LEX.kilo))
      const salePrice = price || nums.find((x) => x !== weight && ['الكيلو', 'للكيلو', 'kilo', 'kg'].includes(next(x) || '') && x !== nums[0])
      const count = nums.find((x) => x !== weight && x !== salePrice && followedBy(LEX.birds)(x)) || nums.find((x) => x !== weight && x !== salePrice)
      const slaughter = hasAny(tokens, LEX.slaughter)
      const fields = { count: count?.value, weightKg: weight?.value, unitPrice: money(salePrice) ?? undefined, kind: weight ? (slaughter ? 'slaughterKg' : 'liveKg') : 'head' }
      out.drafts.push(draft('sale', fields))
      for (const f of ['count', 'unitPrice']) if (fields[f] == null) out.missing.push(f)
      break
    }
    case 'wage': {
      const amount = money(nums[0])
      const debt = openWageDebts.find((d) => d.party && normalizeText(text).includes(normalizeText(d.party))) || openWageDebts[0]
      if (debt) out.drafts.push(draft('payment', { direction: 'out', againstId: debt.id, amount, party: debt.party }, { batchId: null }))
      else {
        out.drafts.push(draft('expense', { category: 'labor', total: amount, paidNow: amount }, { batchId }))
        out.notes.push('voice.wageNoAccrual')
      }
      if (amount == null) out.missing.push('amount')
      break
    }
    case 'collection': {
      const amount = money(nums[0])
      out.drafts.push(draft('collection', { direction: 'in', amount }, { batchId: null }))
      out.missing.push('againstId')
      if (amount == null) out.missing.push('amount')
      break
    }
    case 'expense': {
      const category = Object.entries(LEX.categories).find(([, l]) => hasAny(tokens, l))?.[0]
      const amount = money(price || nums[0])
      const paid = startsWithAny(tokens, LEX.verbs.pay)
      out.drafts.push(draft('expense', { category, total: amount, ...(paid ? { paidNow: amount } : {}) }, { batchId }))
      if (!category) out.missing.push('category')
      if (amount == null) out.missing.push('amount')
      break
    }
    case 'weight': {
      const grams = nums.find(followedBy(LEX.gram))
      const kg = nums.find(followedBy(LEX.kilo))
      const count = nums.find(followedBy(LEX.birds))
      const fields = grams ? { avgG: grams.value } : { sampleCount: count?.value, totalKg: kg?.value }
      out.drafts.push(draft('weight', fields))
      if (!grams && (fields.sampleCount == null || fields.totalKg == null)) out.missing.push(fields.sampleCount == null ? 'sampleCount' : 'totalKg')
      break
    }
    default:
  }
  out.missing = [...new Set(out.missing)]
  return out
}
