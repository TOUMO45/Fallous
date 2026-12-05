import { Bird, Receipt, Wheat, Skull, Scale, Syringe, HandCoins, Mic, FileText, ClipboardCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useActions } from './ActionHost.jsx'

// The nine main buttons of the requirements (§2) as a big grid. A button shows
// only when its form exists and this person may use it — never a dead button.
const ITEMS = [
  { kind: 'dailyRound', icon: ClipboardCheck, tone: 'bg-leaf-500 text-white', route: '/round' },
  { kind: 'newBatch', icon: Bird, tone: 'bg-corn-400' },
  { kind: 'mortality', icon: Skull, tone: 'bg-white' },
  { kind: 'addFeed', icon: Wheat, tone: 'bg-white' },
  { kind: 'addExpense', icon: Receipt, tone: 'bg-white' },
  { kind: 'weight', icon: Scale, tone: 'bg-white' },
  { kind: 'vaccination', icon: Syringe, tone: 'bg-white' },
  { kind: 'sale', icon: HandCoins, tone: 'bg-white' },
  { kind: 'voice', icon: Mic, tone: 'bg-white' },
  { kind: 'report', icon: FileText, tone: 'bg-white', route: '/reports' },
]

// compact: four small tiles a row with short labels (batch page), so the
// batch's numbers stay on the first screen.
const SHORT = { mortality: 'mortality', addFeed: 'feed', addExpense: 'expense', weight: 'weight', vaccination: 'vaccination', sale: 'sale', voice: 'voice', report: 'report', dailyRound: 'round', newBatch: 'newBatch' }

export default function BigActions({ ctx = {}, routes = {}, compact = false }) {
  const { t } = useI18n()
  const { open, available } = useActions()
  const navigate = useNavigate()
  // `routes` says which page-based buttons exist yet: { dailyRound: true, report: true }
  // A worker cannot buy feed: «إضافة علف» opens «صرف للكوطة» for them.
  const feedFallback = !available('addFeed') && available('feedMove')
  const shown = ITEMS
    .filter((it) => !(ctx.batchId && it.kind === 'newBatch'))
    .filter((it) => (it.route ? Boolean(routes[it.kind]) : available(it.kind) || (it.kind === 'addFeed' && feedFallback)))
  const go = (kind, route) => {
    if (route) return navigate(route)
    if (kind === 'addFeed' && feedFallback) return open('feedMove', { ...ctx, kind: 'feedIssue' })
    return open(kind, ctx)
  }

  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {shown.map(({ kind, icon: Icon, route }) => (
          <button key={kind} type="button" aria-label={t(`actions.${kind}`)} onClick={() => go(kind, route)}
            className="tile min-h-[68px] p-1.5 flex flex-col items-center justify-center gap-1 text-center active:scale-[.98] transition">
            <span className="w-9 h-9 rounded-xl bg-corn-100 text-leaf-700 flex items-center justify-center"><Icon className="w-5 h-5" aria-hidden="true" /></span>
            <span className="text-xs font-bold text-leaf-700 leading-tight">{t(`tile.${SHORT[kind]}`)}</span>
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {shown.map(({ kind, icon: Icon, tone, route }) => (
        <button key={kind} type="button" aria-label={t(`actions.${kind}`)} onClick={() => go(kind, route)}
          className={`${tone} rounded-2xl shadow-card min-h-[88px] p-2 flex flex-col items-center justify-center gap-1.5 text-center font-semibold text-sm active:scale-[.98] transition`}>
          <Icon className="w-7 h-7" aria-hidden="true" />
          <span className="leading-tight">{t(`actions.${kind}`)}</span>
        </button>
      ))}
    </div>
  )
}
