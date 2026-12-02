import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BellOff, HandCoins } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { formatDZD } from '../engine/money.js'
import { addDays } from '../engine/dates.js'

const KEY = 'fallous.debtSnooze'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

// Debts due today or overdue, on the home page. «ذكّرني لاحقًا» hides one for
// 3 days on this phone — it postpones the reminder, never the debt itself.
export default function DebtReminders() {
  const { t, lang } = useI18n()
  const { engine, asOf, can } = useFarm()
  const [snooze, setSnooze] = useState(read)
  if (!can.seesMoney || !engine.debts) return null
  const rows = [...engine.debts.receivables, ...engine.debts.payables]
    .filter((r) => r.dueC > 0 && r.dueDate && r.dueDate <= asOf && !(snooze[r.id] && snooze[r.id] > asOf))
  if (!rows.length) return null

  function later(id) {
    const next = { ...snooze, [id]: addDays(asOf, 3) }
    setSnooze(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  return (
    <section className="card space-y-2 border-s-4 border-warn-500">
      <h2 className="font-bold flex items-center gap-2"><HandCoins className="w-5 h-5 text-warn-700" />{t('debts.remind')}</h2>
      {rows.slice(0, 5).map((r) => (
        <div key={r.id} className="flex items-center gap-2 text-sm">
          <Link to="/money" className="grow">
            <b>{r.party || t(`kind.${r.type}`)}</b> · {formatDZD(r.dueC, { lang })}{r.overdue && <span className="text-alert-700"> · {t('debts.overdue')}</span>}
          </Link>
          <button type="button" onClick={() => later(r.id)} className="min-h-tap px-2 text-xs text-ink-faint inline-flex items-center gap-1">
            <BellOff className="w-4 h-4" />{t('debts.later')}
          </button>
        </div>
      ))}
    </section>
  )
}
