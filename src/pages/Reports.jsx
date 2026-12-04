import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Button, DateInput, Badge } from '../components/ui/index.jsx'
import FarmDashboard from '../components/FarmDashboard.jsx'
import { addDays, todayAlgiers } from '../engine/dates.js'

// Reports: the farm dashboard, a report per batch («تقرير دورة التربية»),
// and a report of the whole farm for chosen dates. Reports carry money, so
// they are for the owner (and a viewer allowed to see money).
export default function Reports() {
  const { t, lang } = useI18n()
  const { data, can, engine } = useFarm()
  const navigate = useNavigate()
  const [from, setFrom] = useState(addDays(todayAlgiers(), -30))
  const [to, setTo] = useState(todayAlgiers())
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight
  const batches = live(data.batches).sort((a, b) => (b.receivedDate || '').localeCompare(a.receivedDate || ''))

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-leaf-700">{t('dashboard.title')}</h1>
      {can.seesMoney && (
        <Link to="/advisor" className="flex items-center gap-3 rounded-2xl bg-leaf-700 text-white p-4 shadow-card">
          <GraduationCap className="w-9 h-9 text-corn-400 shrink-0" />
          <span className="grow">
            <span className="block text-lg font-extrabold">{t('adv.title')}</span>
            <span className="block text-sm opacity-90">{t('adv.intro')}</span>
          </span>
          <Chevron className="w-5 h-5 shrink-0" />
        </Link>
      )}
      <FarmDashboard />

      {can.seesMoney && (
        <>
          <h2 className="text-lg font-bold pt-2">{t('report.batchReports')}</h2>
          <div className="space-y-2">
            {batches.map((b) => (
              <Link key={b.id} to={`/reports/batch/${b.id}`} className="card flex items-center gap-3">
                <FileText className="w-6 h-6 text-leaf-600" />
                <span className="grow font-semibold">{t('batch.formalTitle')} — {b.name}</span>
                <Badge tone={b.status === 'closed' ? 'neutral' : 'ok'}>{t(`status.${engine.batches[b.id]?.status || 'raising'}`)}</Badge>
                <Chevron className="w-5 h-5 text-ink-faint" />
              </Link>
            ))}
          </div>

          <section className="card space-y-3">
            <h2 className="font-bold">{t('report.periodTitle')}</h2>
            <div className="grid grid-cols-2 gap-2">
              <DateInput label={t('report.from')} value={from} onChange={setFrom} />
              <DateInput label={t('report.to')} value={to} onChange={setTo} />
            </div>
            <Button icon={FileText} disabled={!from || !to || from > to} onClick={() => navigate(`/reports/period?from=${from}&to=${to}`)}>{t('report.make')}</Button>
          </section>
        </>
      )}
    </div>
  )
}
