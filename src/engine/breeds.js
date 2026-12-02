// Broiler breeds offered when a batch is created. Official name, Arabic and
// French names, and words people say or type for it. `exact` aliases are
// taken as-is; `suggest` aliases are only proposed for the person to confirm
// (spec §4: a vague sound is never turned into a confirmed breed).
// No target weights, days or growth curves are built in (no invented data):
// the farm adds its own in settings, with the source.

export const BUILTIN_BREEDS = [
  {
    id: 'cobb500', officialName: 'Cobb 500', arName: 'كوب 500', frName: 'Cobb 500', builtin: true,
    aliases: ['كوب 500', 'كوب سانك سان', 'كوب خمسمية', 'كوب خمس مية', 'cobb 500', 'cobb500', 'cobb cinq cents'],
    suggest: ['كوب', 'cobb'],
  },
  {
    id: 'hubbardEffPlus', officialName: 'Hubbard Efficiency Plus', arName: 'هوبارد إيفيشنسي بلس', frName: 'Hubbard Efficiency Plus', builtin: true,
    aliases: ['هوبارد إيفيشنسي بلس', 'هوبارد افيشنسي بلس', 'hubbard efficiency plus'],
    suggest: ['إفيسيون', 'افيسيون', 'إيفيشنسي', 'ايفيشنسي', 'efficiency', 'effi+', 'effi', 'هوبارد', 'hubbard'],
  },
  {
    id: 'arborAcres', officialName: 'Arbor Acres', arName: 'أربور إيكرز', frName: 'Arbor Acres', builtin: true,
    versions: ['Plus'],
    aliases: ['أربور إيكرز', 'اربور ايكرز', 'arbor acres'],
    suggest: ['أربوراج', 'اربوراج', 'أربور', 'اربور', 'arbor'],
  },
  {
    id: 'ross308', officialName: 'Ross 308', arName: 'روس 308', frName: 'Ross 308', builtin: true,
    aliases: ['روس 308', 'روس تلاتمية وتمنية', 'ross 308', 'ross308'],
    suggest: ['روس', 'ross'],
  },
  { id: 'other', officialName: 'Other', arName: 'أخرى', frName: 'Autre', builtin: true, aliases: [], suggest: [] },
  { id: 'unknown', officialName: 'Unknown', arName: 'غير معروفة', frName: 'Inconnue', builtin: true, aliases: [], suggest: [] },
]

// Lower case, no Arabic diacritics or tatweel, unified alef/ya/ta marbuta,
// single spaces. «إفيسيون» and «افيسيون» compare equal.
export function normalizeName(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[،؛؟!?;:,."«»()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const contains = (text, word) => {
  const w = normalizeName(word)
  if (!w) return false
  return (` ${text} `).includes(` ${w} `) || (/\d|\+/.test(w) && text.includes(w))
}

export function matchBreed(text, breeds = BUILTIN_BREEDS) {
  const t = normalizeName(text)
  if (!t) return null
  for (const b of breeds) {
    const exact = [...(b.aliases || []), b.officialName, b.arName, b.frName].filter((x) => x && !['other', 'unknown'].includes(b.id))
    if (exact.some((a) => contains(t, a))) return { breedId: b.id, confidence: 'exact' }
  }
  for (const b of breeds) {
    if ((b.suggest || []).some((a) => contains(t, a))) return { breedId: b.id, confidence: 'suggest' }
  }
  return null
}

export function breedLabel(breed, lang = 'ar', version = null, otherName = null) {
  if (!breed) return lang === 'ar' ? 'غير معروفة' : 'Inconnue'
  if (breed.id === 'other' && otherName) return otherName
  const base = lang === 'ar' ? breed.arName || breed.officialName : breed.frName || breed.officialName
  return version ? `${base} ${version}` : base
}
