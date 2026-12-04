// Words the voice reader looks for, in Darija, Arabic and French (normalised:
// no diacritics, ا for أإآ, ه for ة, ي for ى). Kept in one place so the words
// farmers really use are easy to add. A word matches a spoken token as said,
// or after a leading و / ب / ف / ل / ك («والفلوس», «بالشكارة», «للخدام»).
import { normalizeText } from './numbers.js'

const n = (list) => list.map(normalizeText)

export const LEX = {
  verbs: {
    death: n(['مات', 'ماتو', 'ماتوا', 'ماتت', 'ماتلي', 'ماتولي', 'ماتتلي', 'موتو', 'هلك', 'هلكو', 'هلكت', 'هلكولي', 'فطس', 'فطسو', 'فطست', 'نفق', 'نفقو', 'نفقت', 'تلف', 'تلفو', 'morts', 'mort', 'morte', 'mortes', 'crevé', 'crevés', 'creve']),
    deadAdj: n(['نفوق', 'النفوق', 'ميتين', 'ميت', 'ميته', 'موتى', 'نافقين', 'نافق', 'mortalité', 'mortalite']),
    arrive: n(['جبت', 'جبنا', 'جابولي', 'جاوني', 'جاتني', 'جاونا', 'دخلت', 'دخلنا', 'دخلولي', 'دخلو', 'وصلوني', 'وصلولي', 'وصلت', 'وصلو', 'استلمت', 'استقبلت', 'حطيت', 'وصلني', 'ramené', 'recu', 'reçu', 'reçus', 'livré', 'livrés']),
    buy: n(['شريت', 'شريط', 'شرينا', 'اشتريت', 'شريتلهم', 'خديت', 'خدينا', 'جبت', 'جبنا', 'acheté', 'achete', 'achetés', 'achat']),
    give: n(['عطيت', 'عطيتهم', 'عطيتلهم', 'عطينا', 'حطيت', 'حطيتلهم', 'حطينا', 'زدت', 'زدتلهم', 'كلاو', 'كلات', 'كلا', 'اكلو', 'صرفت', 'فرغت', 'فرغتلهم', 'donné', 'distribué', 'distribue', 'mangé']),
    pay: n(['خلصت', 'خلصنا', 'خلصتو', 'دفعت', 'دفعنا', 'سلكت', 'صرفت', 'عطيت', 'مديت', 'كلفني', 'كلفتني', 'payé', 'paye', 'réglé', 'regle', 'dépensé', 'depense']),
    collect: n(['خلصني', 'خلصوني', 'عطاني', 'اعطاني', 'سلمني', 'وصلني', 'جابلي', 'بعثلي', 'قبضت', 'دخلي', 'encaissé', 'encaisse']),
    sell: n(['بعت', 'بعنا', 'بيعت', 'بعتلو', 'بعتلهم', 'تباعو', 'تباعت', 'vendu', 'vendus', 'vendue', 'vente']),
    weigh: n(['وزنت', 'وزنا', 'وزنتهم', 'عبرت', 'عبرتهم', 'الوزن', 'poids', 'pesé', 'pese', 'pesés']),
    did: n(['درت', 'درنا', 'درتلهم', 'درناهم', 'fait']),
    vaccine: n(['لقحت', 'لقحنا', 'لقحتهم', 'لقحناهم', 'vacciné', 'vaccines', 'vaccinés']),
  },
  newBatch: n(['جديده', 'جديد', 'nouvelle', 'nouveau']),
  batchWord: n(['كوطه', 'الكوطه', 'كوطات', 'الدفعه', 'دفعه', 'لوط', 'bande', 'lot']),
  numberWord: n(['رقم', 'numéro', 'numero', 'n°']),
  ordinals: { 1: n(['الاولى', 'الاولي', 'لولى', 'premiere', 'première']), 2: n(['الثانيه', 'التانيه', 'deuxieme', 'deuxième']), 3: n(['الثالثه', 'التالته', 'troisieme', 'troisième']), 4: n(['الرابعه']) },
  chicks: n(['فلوس', 'الفلوس', 'فلوسه', 'فلوسات', 'كتكوت', 'كتاكيت', 'الكتاكيت', 'صوص', 'صيصان', 'poussins', 'poussin']),
  birds: n(['فلوس', 'الفلوس', 'كتكوت', 'كتاكيت', 'صوص', 'صيصان', 'دجاج', 'الدجاج', 'دجاجه', 'دجاجات', 'جاج', 'حبه', 'حبات', 'راس', 'روس', 'poulets', 'poulet', 'sujets', 'têtes', 'poussins', 'poussin', 'pièces']),
  bags: n(['شكاير', 'شكاره', 'شكايرات', 'الشكاره', 'الشكاير', 'sacs', 'sac']),
  kilo: n(['كيلو', 'كيلوات', 'كلغ', 'كغ', 'kg', 'kilo', 'kilos']),
  quintal: n(['قنطار', 'قناطر', 'quintal', 'quintaux']),
  gram: n(['غرام', 'غرامات', 'غ', 'g', 'grammes', 'gramme', 'gr']),
  feedWord: n(['علف', 'العلف', 'aliment', 'الماكله', 'ماكله', 'المنجيه']),
  feedTypes: {
    demarrage: n(['ديماراج', 'دماراج', 'ديمراج', 'ديماراش', 'دمراج', 'démarrage', 'demarrage', 'بادي', 'البادي', 'demarage']),
    croissance: n(['كرواسانس', 'كرواسنس', 'كراسانس', 'كرواسون', 'كرواسان', 'كروسان', 'croissant', 'croissance', 'نامي', 'النامي']),
    finition: n(['فينيسيون', 'فينسيون', 'فينيسيو', 'فينيشن', 'فنيسيون', 'finition', 'ناهي', 'الناهي']),
  },
  night: n(['ليل', 'الليل', 'فالليل', 'بالليل', 'فليل', 'لليل', 'nuit']),
  day: n(['نهار', 'النهار', 'فالنهار', 'بالنهار', 'فنهار', 'jour', 'journée', 'journee']),
  dinar: n(['دينار', 'دنانير', 'دج', 'da', 'dinar', 'dinars', 'dzd']),
  priceMarker: n(['سومه', 'السومه', 'بسومه', 'ثمن', 'الثمن', 'prix', 'à', 'a']),
  perUnit: n(['للحبه', 'الحبه', 'للواحد', 'الواحد', 'للواحده', 'للوحده', 'الوحده', 'unité', 'unite', 'للراس', 'الراس', 'chacun', 'chacune', 'pièce', 'piece', 'unité', 'لكل']),
  perKg: n(['الكيلو', 'للكيلو', 'كيلو', 'le', 'kilo']),
  perBag: n(['الشكاره', 'للشكاره', 'شكاره']),
  total: n(['الكل', 'كامل', 'المجموع', 'قاع', 'total', 'tout']),
  credit: n(['كريدي', 'بالكريدي', 'دين', 'بالدين', 'الباقي', 'باقي', 'crédit', 'credit']),
  worker: n(['الخدام', 'للخدام', 'خدام', 'الخدامه', 'العامل', 'للعامل', 'عامل', 'ouvrier', 'travailleur', 'الراعي']),
  slaughter: n(['مذبوح', 'مذبوحه', 'مذبوحين', 'الذبح', 'منظف', 'منظفين', 'abattu', 'abattus', 'vidé', 'vides']),
  vaccineWord: n(['لقاح', 'اللقاح', 'فاكسان', 'الفاكسان', 'vaccin', 'تلقيح', 'التلقيح']),
  yesterday: n(['البارح', 'البارحه', 'لبارح', 'امس', 'hier']),
  beforeYesterday: n(['قبل البارح', 'اول البارح', 'لول البارح', 'avant hier', 'avant-hier']),
  daysWord: n(['يام', 'ايام', 'يوم', 'jours', 'jour']),
  ago: n(['قبل', 'il y a']),
  ageDay: n(['عمر', 'عمرهم', 'age', 'âge']),
  from: n(['عند', 'من', 'chez']),
  categories: {
    electricity: n(['الضو', 'ضو', 'الضوء', 'الكهرباء', 'كهرباء', 'تريسيتي', 'électricité', 'electricite', 'sonelgaz', 'سونلغاز']),
    heating: n(['الغاز', 'غاز', 'قارورات', 'قاروره', 'البوطا', 'بوطا', 'بونبونه', 'بونبونات', 'الشوفاج', 'شوفاج', 'gaz', 'bouteilles', 'bouteille', 'chauffage']),
    water: n(['الما', 'الماء', 'ماء', 'صهريج', 'سيتيرنه', 'citerne', 'eau']),
    litter: n(['الفرشه', 'فرشه', 'نشاره', 'النشاره', 'التبن', 'تبن', 'القش', 'قش', 'litière', 'litiere', 'copeaux', 'paille']),
    medicine: n(['الدوا', 'دوا', 'دواء', 'الدواء', 'ادويه', 'فيتامين', 'فيتامينات', 'انتيبيوتيك', 'médicament', 'medicament', 'vitamine', 'vitamines', 'antibiotique']),
    vaccine: n(['لقاح', 'اللقاح', 'فاكسان', 'الفاكسان', 'لقاحات', 'vaccin', 'vaccins']),
    vet: n(['البيطري', 'بيطري', 'البيطار', 'بيطار', 'الطبيب', 'فيطرينار', 'تحاليل', 'vétérinaire', 'veterinaire', 'analyse', 'analyses']),
    rent: n(['الكرا', 'كرا', 'الكراء', 'كراء', 'loyer', 'location']),
    transport: n(['النقل', 'نقل', 'كاميو', 'الكاميو', 'كميون', 'فورقون', 'طاكسي', 'transport']),
    cleaning: n(['التنظيف', 'تنظيف', 'التعقيم', 'تعقيم', 'جافيل', 'nettoyage', 'désinfection', 'desinfection', 'désinfectant']),
    labor: n(['الخدام', 'للخدام', 'خدام', 'العامل', 'عامل', 'شهريه', 'الشهريه', 'جورني', 'ouvrier', 'salaire']),
    feed: n(['علف', 'العلف', 'aliment']),
  },
}

// A spoken token in its usual forms: as said, and without a leading و/ب/ف/ل/ك.
export function forms(token) {
  const out = [token]
  if (token.length > 2 && 'وبفلك'.includes(token[0])) out.push(token.slice(1))
  if (token.length > 3 && /^(وال|بال|فال|لل|كال)/.test(token)) out.push(`ال${token.replace(/^(وال|بال|فال|لل|كال)/, '')}`)
  return out
}
export const matches = (token, list) => forms(token).some((f) => list.includes(f))
export const hasAny = (tokens, list) => tokens.some((t) => matches(t, list))
export const indexOfAny = (tokens, list, from = 0) => {
  for (let i = from; i < tokens.length; i++) if (matches(tokens[i], list)) return i
  return -1
}
// verbs carry endings («ماتولي», «بعتلو»): a verb of 3+ letters also matches as a start
export const startsAny = (tokens, list) => tokens.some((t) => forms(t).some((f) => list.some((w) => f === w || (w.length >= 3 && f.startsWith(w)))))
