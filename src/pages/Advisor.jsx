import { useMemo, useRef, useState } from 'react'
import { GraduationCap, TrendingDown, CheckCircle2, Info, FileDown, Lightbulb } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm, live } from '../data/useFarm.jsx'
import { Select, Button, Empty, Notice } from '../components/ui/index.jsx'
import { advisorReport } from '../engine/advisor.js'
import { formatDZD } from '../engine/money.js'
import { renderPdf } from '../reports/pdf.js'
import { shareOrDownload } from '../reports/share.js'

// «تقرير الخبير»: where the profit of a batch was lost, compared with the
// farmer's own best batches, and what to change next time.
export default function Advisor() {
  const { t, lang, num } = useI18n()
  const { data, engine, asOf, can } = useFarm()
  const batches = live(data.batches).sort((a, b) => (b.receivedDate || '').localeCompare(a.receivedDate || ''))
  const defaultId = (batches.find((b) => b.status === 'closed') || batches[0])?.id || ''
  const [picked, setBatchId] = useState('')
  const batchId = batches.some((b) => b.id === picked) ? picked : defaultId // data may arrive after the first render
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)
  const r = useMemo(() => (batchId ? advisorReport({ data, engine, asOf, batchId }) : null), [data, engine, asOf, batchId])

  if (!can.seesMoney) return <Empty>{t('common.notEnoughData')}</Empty>
  if (!batches.length || !r?.focus) return <Empty icon={GraduationCap}>{t('adv.noBatch')}</Empty>

  const money = (c) => formatDZD(c, { lang })
  const fmt = (params = {}) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'number' ? num(v, v % 1 ? (Math.abs(v) < 10 ? 2 : 1) : 0) : v]))
  const title = (f) => t(`${f.key}.${f.params?.reference ? 'titleRef' : 'title'}`, fmt(f.params))
  const why = (f) => (f.key === 'adv.mortWeek' ? t(`adv.mortWeek.why.${f.params.stage}`) : t(`${f.key}.why`, fmt(f.params)))
  const todo = (f) => (f.key === 'adv.mortWeek' ? t(`adv.mortWeek.do.${f.params.stage}`) : t(`${f.key}.do`))
  const others = r.facts.filter((f) => f.id !== r.focus.id && f.closed).length

  async function pdf() {
    setBusy(true)
    try {
      const blob = await renderPdf(ref.current, { footer: `${t('app.fullName')} · ${t('adv.title')} · ${r.focus.name}` })
      await shareOrDownload(blob, `fallous-${t('adv.title')}-${r.focus.name}.pdf`.replace(/\s+/g, '-'), t('adv.title'))
    } finally { setBusy(false) }
  }

  const rows = [
    ['mortality', (f) => (f.mortalityPct == null ? '—' : `${num(f.mortalityPct, 1)} %`)],
    ['fcr', (f) => (f.fcr == null ? '—' : num(f.fcr, 2))],
    ['price', (f) => (f.pricePerKgC == null ? '—' : `${money(f.pricePerKgC)}${f.priceKind === 'slaughterKg' ? ` (${t('sale.slaughterKg')})` : ''}`)],
    ['chick', (f) => (f.chickPriceC == null ? '—' : money(f.chickPriceC))],
    ['feedBag', (f) => (f.feedPricePerKgC == null ? '—' : money(f.feedPricePerKgC * 50))],
    ['medicine', (f) => (f.medicinePerBirdC == null ? '—' : money(f.medicinePerBirdC))],
    ['age', (f) => (f.avgSaleAge == null ? '—' : num(Math.round(f.avgSaleAge)))],
    ['profit', (f) => (f.profitPerBirdC == null ? '—' : money(f.profitPerBirdC))],
    ['unpaid', (f) => (f.unpaidC ? money(f.unpaidC) : '—')],
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="w-11 h-11 rounded-xl bg-corn-100 text-leaf-700 flex items-center justify-center"><GraduationCap className="w-6 h-6" /></span>
        <h1 className="text-2xl font-extrabold text-leaf-700 grow">{t('adv.title')}</h1>
        <Button variant="soft" icon={FileDown} onClick={pdf} disabled={busy}>{t('adv.pdf')}</Button>
      </div>
      <p className="text-sm text-ink-soft">{t('adv.intro')}</p>
      <Select label={t('adv.pick')} value={batchId} onChange={setBatchId} options={batches.map((b) => ({ value: b.id, label: b.name }))} />

      <div ref={ref} className="space-y-4">
        <div data-pdf-block className="space-y-3 bg-cream">
          <p className="text-sm font-semibold text-ink-soft flex items-center gap-1.5"><Info className="w-4 h-4" />{r.basis === 'own' ? t('adv.basisOwn', { n: num(others) }) : t('adv.basisRef')}</p>
          {r.totalImpactC > 0 && (
            <div className="rounded-2xl bg-leaf-700 text-white p-4">
              <p className="text-sm font-bold opacity-90">{t('adv.totalLost')} · {r.focus.name}</p>
              <p className="text-3xl font-extrabold tabular-nums mt-1">{money(r.totalImpactC)}</p>
              <p className="text-xs opacity-80 mt-1">{t('adv.lostHint')}</p>
            </div>
          )}
        </div>

        <section className="space-y-2">
          <h2 data-pdf-block className="text-lg font-extrabold text-leaf-700 flex items-center gap-2 bg-cream"><TrendingDown className="w-5 h-5 text-beak-500" />{t('adv.findingsTitle')}</h2>
          {r.findings.length === 0 && <p data-pdf-block className="tile p-3 text-sm">{t('adv.none')}</p>}
          {r.findings.map((f) => (
            <article key={f.key} data-pdf-block className="tile p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-extrabold text-leaf-700 leading-snug">{title(f)}</h3>
                {f.impactC > 0 && (
                  <span className="shrink-0 text-end">
                    <span className="block text-[11px] font-bold text-ink-faint">{t('adv.lost')}{f.estimated ? ` (${t('adv.estimated')})` : ''}</span>
                    <span className="block text-lg font-extrabold text-beak-600 tabular-nums">{money(f.impactC)}</span>
                  </span>
                )}
              </div>
              {f.params?.reference && <span className="chip bg-cream-200 text-ink-soft">{t('adv.referenceTag')}</span>}
              <p className="text-sm text-ink-soft">{why(f)}</p>
              <div className="rounded-xl bg-corn-50 p-3">
                <p className="text-sm font-extrabold text-leaf-700 flex items-center gap-1.5"><Lightbulb className="w-4 h-4 text-corn-600" />{t('adv.doNext')}</p>
                <p className="text-sm text-leaf-700 mt-1">{todo(f)}</p>
              </div>
            </article>
          ))}
        </section>

        {r.strengths.length > 0 && (
          <section data-pdf-block className="tile p-4 space-y-2">
            <h2 className="text-lg font-extrabold text-leaf-700">{t('adv.strengthsTitle')}</h2>
            {r.strengths.map((s) => <p key={s.key} className="text-sm flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-leaf-500 shrink-0" />{t(s.key, fmt(s.params))}</p>)}
          </section>
        )}

        {r.gaps.length > 0 && (
          <section data-pdf-block className="space-y-2">
            <h2 className="text-lg font-extrabold text-leaf-700">{t('adv.gapsTitle')}</h2>
            {r.gaps.map((g) => <Notice key={g.key} tone="info">{t(g.key)}</Notice>)}
          </section>
        )}

        {r.facts.length > 1 && (
          <section data-pdf-block className="tile p-3 space-y-2">
            <h2 className="text-lg font-extrabold text-leaf-700">{t('adv.compareTitle')}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-ink-faint">
                    <th className="text-start py-1.5 pe-2 font-bold" />
                    {r.facts.map((f) => <th key={f.id} className={`text-start py-1.5 px-2 font-extrabold whitespace-nowrap ${f.id === r.focus.id ? 'text-leaf-700 bg-corn-50' : ''}`}>{f.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([key, val]) => (
                    <tr key={key} className="border-t border-cream-200">
                      <td className="py-1.5 pe-2 font-semibold text-ink-soft whitespace-nowrap">{t(`adv.row.${key}`)}</td>
                      {r.facts.map((f) => <td key={f.id} className={`py-1.5 px-2 tabular-nums whitespace-nowrap ${f.id === r.focus.id ? 'bg-corn-50 font-bold' : ''}`}>{val(f)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <p data-pdf-block className="text-xs text-ink-faint bg-cream">{t('adv.disclaimer')}</p>
      </div>
    </div>
  )
}
