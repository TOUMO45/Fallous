// Numbers as Algerian farmers say them: Darija, Arabic and French words, mixed
// with digits. «ثلاثة آلاف وخمسمية» → 3500, «ميتين وخمسين ألف» → 250000,
// «cinq mille» → 5000. «مليون» / «فرنك» / «سنتيم» are kept as hints, because
// they often mean centimes (1 مليون = 10 000 دج) and must be checked.

export function normalizeText(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[،؛؟!?;:"«»()]/g, ' ')
    .replace(/(\d)\s*([.,])\s*(\d)/g, '$1$2$3')
}

export function tokenize(text) {
  return normalizeText(text)
    .replace(/(?<!\p{L})(l|d|j|qu|s|n)['’]/gu, '') // French elisions: l'électricité → électricité
    .split(/[\s\-–]+/).map((w) => w.replace(/^[.,]+|[.,]+$/g, '')).filter(Boolean)
}

const W = {}
const add = (value, ...words) => words.forEach((w) => { W[normalizeText(w)] = value })
add(1, 'واحد', 'واحده', 'un', 'une')
add(2, 'زوج', 'جوج', 'زوز', 'اثنين', 'ثنين', 'اتنين', 'deux')
add(3, 'ثلاثه', 'تلاته', 'تلاثه', 'تلاث', 'ثلاث', 'تلت', 'ثلث', 'trois')
add(4, 'ربعه', 'اربعه', 'اربع', 'ربع', 'quatre')
add(5, 'خمسه', 'خمس', 'cinq')
add(6, 'سته', 'ست', 'six')
add(7, 'سبعه', 'سبع', 'sept')
add(8, 'ثمانيه', 'تمنيه', 'ثمنيه', 'ثمن', 'تمن', 'huit')
add(9, 'تسعه', 'تسع', 'neuf')
add(10, 'عشره', 'عشر', 'dix')
add(11, 'حداش', 'احداش', 'onze')
add(12, 'ثناش', 'طناش', 'اثناش', 'douze')
add(13, 'ثلطاش', 'تلطاش', 'تلتاش', 'treize')
add(14, 'ربعطاش', 'اربعطاش', 'quatorze')
add(15, 'خمسطاش', 'quinze')
add(16, 'سطاش', 'ستاش', 'seize')
add(17, 'سبعطاش')
add(18, 'ثمنطاش', 'تمنطاش')
add(19, 'تسعطاش')
add(20, 'عشرين', 'vingt')
add(30, 'ثلاثين', 'تلاتين', 'تلاثين', 'trente')
add(40, 'اربعين', 'ربعين', 'quarante')
add(50, 'خمسين', 'cinquante')
add(60, 'ستين', 'soixante')
add(70, 'سبعين')
add(80, 'ثمانين', 'تمانين', 'ثمنين')
add(90, 'تسعين')
add(200, 'ميتين', 'ميتان', 'مايتين')
add(300, 'تلتميه', 'ثلاثميه', 'ثلثميه', 'تلاتميه', 'تلاثميه')
add(400, 'ربعميه', 'اربعميه')
add(500, 'خمسميه', 'خمسميا')
add(600, 'ستميه')
add(700, 'سبعميه')
add(800, 'ثمنميه', 'تمنميه')
add(900, 'تسعميه')
add(2000, 'الفين', 'الفان')
const HUNDRED = new Set(['ميه', 'ميا', 'مائه', 'مايه', 'cent', 'cents'].map(normalizeText))
const THOUSAND = new Set(['الف', 'الاف', 'آلاف', 'لاف', 'mille'].map(normalizeText))
// «مليون» / «بريكة» is the market million: 1 000 000 centimes (the amount
// reader turns it into 10 000 DA). The number is kept in millions here.
const MILLION = new Set(['مليون', 'ملاين', 'ملايين', 'million', 'millions', 'بريكه', 'بريكات', 'brique', 'briques'].map(normalizeText))
const TWO_MILLION = new Set(['مليونين', 'مليونان'].map(normalizeText))
const MILLIARD = new Set(['مليار', 'ملايير', 'milliard', 'milliards'].map(normalizeText))
const HALF = new Set(['نص', 'نصف', 'demi'].map(normalizeText))
const QUARTER = new Set(['ربع', 'quart'].map(normalizeText))
const JOIN = new Set(['و', 'et'])
const HINTS = [
  [['فرنك', 'فرانك', 'franc', 'francs'], 'franc'],
  [['دورو', 'دوروا', 'douro', 'douros'], 'douro'],
  [['سنتيم', 'سانتيم', 'centime', 'centimes'], 'centime'],
]

const NUM = /^\d+(?:[.,]\d+)?$/

// One token → { kind: 'n'|'hundred'|'thousand'|'million', value } or null.
function read(token) {
  // «250.000», «500,000», «1,500,000»: the phone groups thousands with a dot or
  // a comma (three digits after each mark); «2,5» or «315.79» stay decimals
  if (/^[1-9]\d{0,2}([.,]\d{3})+$/.test(token)) return { kind: 'n', value: Number(token.replace(/[.,]/g, '')) }
  if (NUM.test(token)) return { kind: 'n', value: Number(token.replace(',', '.')) }
  if (W[token] != null) return { kind: 'n', value: W[token] }
  if (HUNDRED.has(token)) return { kind: 'hundred', value: 100 }
  if (THOUSAND.has(token)) return { kind: 'thousand', value: 1000 }
  if (MILLION.has(token)) return { kind: 'million', value: 1e6 }
  if (TWO_MILLION.has(token)) return { kind: 'million', value: 1e6, count: 2 }
  if (MILLIARD.has(token)) return { kind: 'milliard', value: 1e9 }
  return null
}

// Token as said, or without a leading و / ب / ف / ل («وخمسمية», «بمية»).
export function readToken(token) {
  const direct = read(token)
  if (direct) return { ...direct, prefix: '' }
  if (token.length > 1 && 'وبفل'.includes(token[0])) {
    const r = read(token.slice(1))
    if (r) return { ...r, prefix: token[0] }
  }
  return null
}

// One run of number words from token i: { value, thousandWord, end } (end = last token used).
function readRun(tokens, i) {
  let total = 0
  let current = 0
  let thousandWord = false
  let prevDigits = null
  let j = i
  for (; j < tokens.length; j++) {
    const tok = tokens[j]
    if (JOIN.has(tok) && j + 1 < tokens.length && readToken(tokens[j + 1])?.kind !== 'million') {
      if (readToken(tokens[j + 1])) continue
    }
    const r = readToken(tok)
    if (!r || r.kind === 'million' || r.kind === 'milliard') break
    if (j > i && r.prefix && r.prefix !== 'و') break // «… ب …» starts a new number
    if (r.kind === 'thousand') { current = (current || 1) * 1000; total += current; current = 0; prevDigits = null; thousandWord = true; continue }
    if (r.kind === 'hundred') { current = current > 0 && current < 10 ? current * 100 : current + 100; prevDigits = null; continue }
    // «3 500» written with a space between thousands
    if (NUM.test(tok) && prevDigits != null && /^\d{3}$/.test(tok) && /^\d{1,3}$/.test(prevDigits)) {
      current = current * 1000 + Number(tok)
      prevDigits = tok
      continue
    }
    if (NUM.test(tok) && j > i && prevDigits == null && current + total > 0) break // two separate digit numbers
    if (!NUM.test(tok) && r.kind === 'n' && prevDigits != null) break // «1 تسعمية»: a digit then a word starts a new number
    current += r.value
    prevDigits = NUM.test(tok) ? tok : null
  }
  return { value: total + current, thousandWord, end: j - 1 }
}

// After a million word at index m: «ونص», «وربع», or «وخمسمية ألف» → the part
// of a million to add, and the last token used.
function millionTail(tokens, m) {
  let k = m + 1
  const tok = tokens[k]
  if (!tok) return { add: 0, end: m }
  let word = tok
  if (JOIN.has(tok)) { k += 1; word = tokens[k] || '' } else if (tok.startsWith('و') && tok.length > 1) word = tok.slice(1)
  else return { add: 0, end: m }
  if (HALF.has(word)) return { add: 0.5, end: k }
  if (QUARTER.has(word)) return { add: 0.25, end: k }
  // «وخمسمية ألف»: read the rest as its own run (from the bare word)
  const rest = [word, ...tokens.slice(k + 1)]
  const r = readRun(rest, 0)
  if (r.value > 0 && r.thousandWord && r.value < 1e6) return { add: r.value / 1e6, end: k + r.end }
  return { add: 0, end: m }
}

export function parseNumberWords(text) {
  const tokens = tokenize(text)
  const out = []
  let i = 0
  while (i < tokens.length) {
    const first = readToken(tokens[i])
    if (!first) { i++; continue }
    const start = i
    let value
    let thousandWord = false
    let end
    let unitHint = null
    if (first.kind === 'million' || first.kind === 'milliard') {
      // «مليون» / «مليونين» / «مليار» alone
      value = first.count || 1
      end = i
      unitHint = first.kind
    } else {
      const run = readRun(tokens, i)
      value = run.value
      thousandWord = run.thousandWord
      end = run.end
      const nextR = readToken(tokens[end + 1] || '')
      if (nextR && (nextR.kind === 'million' || nextR.kind === 'milliard') && !nextR.prefix) {
        end += 1
        unitHint = nextR.kind
        if (nextR.count) value *= nextR.count
      }
    }
    if (unitHint === 'million') {
      const tail = millionTail(tokens, end)
      value += tail.add
      end = tail.end
      thousandWord = false
    }
    const next = tokens[end + 1]
    if (!unitHint && next) for (const [words, hint] of HINTS) if (words.map(normalizeText).includes(next)) unitHint = hint
    out.push({ value, unitHint, thousandWord, startToken: start, endToken: end })
    i = Math.max(end + 1, i + 1)
  }
  return out
}
