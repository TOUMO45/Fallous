// Words the parser looks for, in Darija, Arabic and French (normalised form:
// no diacritics, ا for أإآ, ه for ة). Kept in one place so it is easy to add
// the words farmers really use.
import { normalizeText } from './numbers.js'

const n = (list) => list.map(normalizeText)

export const LEX = {
  verbs: {
    batch: n(['دخلت', 'دخلنا', 'دخلو', 'دخلولي', 'جاتني', 'جاوني', 'جابولي', 'وصلني', 'وصلت', 'استلمت', 'استقبلت', 'ramené', 'reçu', 'recu', 'livré']),
    buy: n(['شريت', 'شرينا', 'اشتريت', 'جبت', 'جبنا', 'خديت', 'acheté', 'achete', 'achat']),
    pay: n(['خلصت', 'خلصنا', 'سلكت', 'دفعت', 'عطيت', 'payé', 'paye', 'réglé', 'regle']),
    collect: n(['قبضت', 'خلصني', 'خلصوني', 'دخلي', 'encaissé', 'encaisse']),
    death: n(['مات', 'ماتو', 'ماتولي', 'ماتلي', 'ماتت', 'موتى', 'نافق', 'نفق', 'نفقو', 'morts', 'mort', 'mortalité', 'crevé']),
    vaccine: n(['لقحت', 'لقحنا', 'لقحناهم', 'تلقيح', 'لقاح', 'vacciné', 'vaccine', 'vaccination']),
    sell: n(['بعت', 'بعنا', 'بيعت', 'vendu', 'vendus', 'vente']),
    issue: n(['عطيت', 'حطيت', 'صرفت', 'كلاو', 'كلات', 'اكلو', 'donné', 'distribué']),
    weigh: n(['وزنت', 'وزنا', 'الوزن', 'وزن', 'pesé', 'pese', 'poids', 'pesée']),
  },
  birds: n(['فلوس', 'فلوسه', 'كتكوت', 'كتاكيت', 'دجاج', 'دجاجه', 'دجاجات', 'حبه', 'راس', 'poussins', 'poussin', 'poulets', 'poulet', 'sujets', 'têtes']),
  bags: n(['شكاير', 'شكاره', 'شكايرات', 'sacs', 'sac']),
  kilo: n(['كيلو', 'كيلوات', 'كلغ', 'كغ', 'kg', 'kilo', 'kilos']),
  gram: n(['غرام', 'غ', 'g', 'grammes', 'gramme']),
  feedWord: n(['علف', 'aliment', 'الماكلة', 'ماكله']),
  feedTypes: {
    demarrage: n(['ديماراج', 'دماراج', 'démarrage', 'demarrage', 'بادي']),
    croissance: n(['كرواسانس', 'كرواسنس', 'croissance', 'نامي']),
    finition: n(['فينيسيون', 'فينسيون', 'finition', 'ناهي']),
  },
  night: n(['ليل', 'الليل', 'فالليل', 'بالليل', 'فليل', 'nuit', 'la nuit']),
  day: n(['نهار', 'النهار', 'فالنهار', 'بالنهار', 'فنهار', 'jour', 'journée']),
  dinar: n(['دينار', 'دنانير', 'دج', 'da', 'dinar', 'dinars', 'dzd']),
  priceMarker: n(['ب', 'a', 'à', 'prix', 'par']),
  batchWord: n(['كوطه', 'الكوطه', 'كوطة', 'bande', 'lot', 'الدفعه']),
  numberWord: n(['رقم', 'numéro', 'numero', 'n']),
  worker: n(['الخدام', 'للخدام', 'خدام', 'الخدامه', 'العامل', 'للعامل', 'ouvrier', "l'ouvrier", 'travailleur']),
  slaughter: n(['مذبوح', 'مذبوحه', 'الذبح', 'abattu', 'abattus', 'vidé']),
  perHead: n(['للراس', 'الراس', 'الحبه', 'للحبه', 'tête', 'pièce']),
  today: n(['اليوم', "aujourd'hui", 'aujourdhui']),
  yesterday: n(['البارح', 'البارحه', 'لبارح', 'hier']),
  beforeYesterday: n(['قبل البارح', 'avant-hier', 'avant hier']),
  categories: {
    electricity: n(['الضو', 'ضو', 'الضوء', 'الكهرباء', 'كهرباء', 'الكوراو', 'électricité', 'electricite', 'sonelgaz', 'سونلغاز']),
    heating: n(['الغاز', 'غاز', 'قارورات', 'قاروره', 'البوطا', 'بوطا', 'gaz', 'bouteilles', 'chauffage']),
    water: n(['الما', 'الماء', 'ماء', 'ما', 'eau']),
    litter: n(['الفرشه', 'فرشه', 'نشاره', 'النشاره', 'التبن', 'تبن', 'litière', 'copeaux', 'paille']),
    medicine: n(['الدوا', 'دوا', 'دواء', 'الدواء', 'médicament', 'medicament', 'فيتامين', 'vitamine']),
    vet: n(['البيطري', 'الطبيب', 'بيطري', 'vétérinaire', 'veterinaire', 'تحاليل', 'analyse']),
    rent: n(['الكرا', 'كرا', 'الكراء', 'loyer', 'location']),
    transport: n(['النقل', 'نقل', 'الكار', 'transport']),
    cleaning: n(['التنظيف', 'تنظيف', 'التعقيم', 'جافيل', 'nettoyage', 'désinfection']),
    labor: n(['الخدام', 'للخدام', 'العامل', 'ouvrier']),
  },
  ageDay: n(['عمر', 'age', 'âge']),
}

export const hasAny = (tokens, list) => tokens.some((t) => list.includes(t))
export const indexOfAny = (tokens, list, from = 0) => {
  for (let i = from; i < tokens.length; i++) if (list.includes(tokens[i])) return i
  return -1
}
