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

export default function BigActions({ ctx = {}, routes = {} }) {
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
