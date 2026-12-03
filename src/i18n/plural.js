// Counting days the way each language says it: Arabic changes the word with
// the number (يوم واحد، يومين، 5 أيام، 21 يومًا، 100 يوم).
export function days(n, lang = 'ar') {
  if (lang === 'fr') return `${n} ${n > 1 ? 'jours' : 'jour'}`
  const cat = new Intl.PluralRules('ar').select(n)
  if (cat === 'one') return 'يوم واحد'
  if (cat === 'two') return 'يومين'
  if (cat === 'few') return `${n} أيام`
  if (cat === 'many') return `${n} يومًا`
  return `${n} يوم`
}
