import { useMemo, useRef, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { FileDown, Sheet as SheetIcon, Share2, Image, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Button, Empty, Notice } from '../components/ui/index.jsx'
import { buildBatchReport, buildPeriodReport } from '../reports/reportData.js'
import { summarize } from '../engine/summary.js'
import { excelBlob } from '../reports/excel.js'
import { renderPdf, renderPng } from '../reports/pdf.js'
import { shareOrDownload, download } from '../reports/share.js'
import { formatDZD } from '../engine/money.js'
import { breedLabel } from '../engine/breeds.js'
import { todayAlgiers, nowTimeAlgiers } from '../engine/dates.js'
import { IS_DEMO } from '../data/firebase.js'
import { CostByCategory, MortalityChart, PerBirdTrend, DailyCost } from '../components/charts/index.jsx'
import WeightCurve from '../components/charts/WeightCurve.jsx'

// The printable report (A4). On screen it fits the phone; when exported it is
// laid out at A4 width, block by block, so nothing is cut across pages.
export default function ReportView() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { t, lang, num, date } = useI18n()
  const { data, engine, farm, settings, can } = useFarm()
  const ref = useRef(null)
  const summaryRef = useRef(null)
  const [busy, setBusy] = useState(null)
  const [printing, setPrinting] = useState(false)
  const issuedAt = useMemo(() => `${todayAlgiers()}T${nowTimeAlgiers()}`, [])
  const Back = lang === 'ar' ? ArrowRight : ArrowLeft

  const report = useMemo(() => {
    if (!can.seesMoney) return null
    if (id) return data.batches.find((b) => b.id === id) && engine.batches[id] ? buildBatchReport({ data, engine, farm, settings, batchId: id, issuedAt }) : null
    const from = params.get('from')
    const to = params.get('to')
    return from && to ? buildPeriodReport({ data, engine, farm, from, to, issuedAt }) : null
  }, [id, params, data, engine, farm, settings, issuedAt, can.seesMoney])

  if (!can.seesMoney) return <Empty>{t('report.ownerOnly')}</Empty>
  if (!report) return <Empty>{t('common.loading')}</Empty>

  const money = (c, d = 0) => (c == null ? t('common.notComputable') : formatDZD(c, { lang, decimals: d }))
  const base = id ? `fallous-${report.batch.name}-${todayAlgiers()}` : `fallous-${report.period.from}_${report.period.to}`
  const fileName = base.replace(/\s+/g, '-')

  async function withLayout(fn) {
    setPrinting(true)
    await new Promise((r) => setTimeout(r, 350)) // let charts redraw at A4 width
    try { return await fn() } finally { setPrinting(false) }
  }
  async function pdf(share) {
    setBusy(share ? 'share' : 'pdf')
    try {
      const blob = await withLayout(() => renderPdf(ref.current, { footer: `${t('app.fullName')} · ${t('report.issuedAt')} ${issuedAt.replace('T', ' ')}` }))
      if (share) await shareOrDownload(blob, `${fileName}.pdf`, t('report.title'))
      else download(blob, `${fileName}.pdf`)
    } finally { setBusy(null) }
  }
  async function excel() {
    setBusy('excel')
    try { if (id) download(excelBlob(report, t, lang), `${fileName}.xlsx`) } finally { setBusy(null) }
  }
  async function image() {
    setBusy('image')
    try { await shareOrDownload(await withLayout(() => renderPng(summaryRef.current)), `${fileName}.png`, t('report.title')) } finally { setBusy(null) }
  }

  const sum = id ? summarize(report) : []
  const sentence = (l) => t(l.key, {
    ...l.params,
    category: l.params.category ? (l.params.category === 'chicks' ? t('kind.chicks') : t(`cat.${l.params.category}`)) : undefined,
    amount: l.params.amountC != null ? money(l.params.amountC) : undefined,
    from: l.params.fromC != null ? money(l.params.fromC, 2) : undefined,
    to: l.params.toC != null ? money(l.params.toC, 2) : undefined,
    pct: l.params.pct != null ? num(l.params.pct, 1) : undefined,
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Link to="/reports" className="min-h-tap min-w-[48px] inline-flex items-center justify-center rounded-xl hover:bg-ink/5" aria-label={t('common.back')}><Back className="w-5 h-5" /></Link>
        <h1 className="text-xl font-bold grow">{id ? t('report.title') : t('report.periodTitle')}</h1>
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button icon={busy === 'pdf' ? Loader2 : FileDown} disabled={Boolean(busy)} onClick={() => pdf(false)}>PDF</Button>
        {id && <Button variant="soft" icon={busy === 'excel' ? Loader2 : SheetIcon} disabled={Boolean(busy)} onClick={excel}>Excel</Button>}
        <Button variant="soft" icon={busy === 'share' ? Loader2 : Share2} disabled={Boolean(busy)} onClick={() => pdf(true)}>{t('report.share')}</Button>
        {id && <Button variant="soft" icon={busy === 'image' ? Loader2 : Image} disabled={Boolean(busy)} onClick={image}>{t('report.summaryImage')}</Button>}
      </div>

      <div className={printing ? 'overflow-hidden' : ''}>
        <div ref={ref} className="bg-white text-ink rounded-xl" style={printing ? { width: 760 } : undefined} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <Block>
            {IS_DEMO && <p className="text-center font-bold text-warn-700">{t('common.demoBanner')}</p>}
            <div className="flex items-center gap-3 border-b-2 border-leaf-500 pb-2">
              <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-lg" />
              <div className="grow">
                <p className="text-lg font-bold">{id ? `${t('batch.formalTitle')} — ${report.batch.name}` : t('report.periodTitle')}</p>
                <p className="text-sm text-ink-soft">{report.farm.name}{report.farm.ownerName && ` · ${report.farm.ownerName}`}</p>
              </div>
              <p className="text-xs text-ink-faint text-end">{t('report.issuedAt')}<br />{date(issuedAt.slice(0, 10))} {issuedAt.slice(11)}</p>
            </div>
          </Block>
          {id ? <BatchReport report={report} money={money} sum={sum} sentence={sentence} summaryRef={summaryRef} breeds={data.breeds} /> : <PeriodReport report={report} money={money} />}
          <Block>
            {report.missing.length > 0 && <><h3 className="font-bold">{t('report.missingTitle')}</h3><Bullets items={report.missing.map((k) => t(k))} /></>}
            <h3 className="font-bold mt-2">{t('report.assumptionsTitle')}</h3>
            <Bullets items={report.assumptions.map((k) => t(k))} />
            <p className="text-xs text-ink-faint mt-2">{t('ready.disclaimer')}</p>
          </Block>
        </div>
      </div>
      {busy && <Notice tone="info">{t('report.preparing')}</Notice>}
    </div>
  )
}

// Lines starting with «•» (browser list markers are drawn on the wrong side
// in the PDF capture for right-to-left text).
function Bullets({ items, className = '' }) {
  return <div className={`text-sm space-y-0.5 ${className}`}>{items.map((x) => <p key={x}>• {x}</p>)}</div>
}

function Block({ children, className = '' }) {
  return <div data-pdf-block className={`px-4 py-3 ${className}`}>{children}</div>
}

// A table split into blocks of `size` rows, each with its header, so a PDF
// page never cuts a row.
function Table({ title, head, rows, size = 14 }) {
  const { t } = useI18n()
  if (!rows.length) return <Block><h3 className="font-bold">{title}</h3><p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p></Block>
  const chunks = []
  for (let i = 0; i < rows.length; i += size) chunks.push(rows.slice(i, i + size))
  return chunks.map((chunk, ci) => (
    <Block key={ci}>
      {ci === 0 && <h3 className="font-bold mb-1">{title}</h3>}
      <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead><tr className="bg-cream-100">{head.map((h) => <th key={h} className="p-1.5 text-start font-semibold border border-ink/10">{h}</th>)}</tr></thead>
        <tbody>{chunk.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="p-1.5 border border-ink/10 tabular-nums">{c}</td>)}</tr>)}</tbody>
      </table>
      </div>
    </Block>
  ))
}

function KV({ items }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-sm">
      {items.map(([k, v]) => <div key={k}><span className="text-ink-faint">{k}: </span><b className="tabular-nums">{v}</b></div>)}
    </div>
  )
}

function BatchReport({ report: r, money, sum, sentence, summaryRef, breeds }) {
  const { t, lang, num, date } = useI18n()
  const kg = (v) => (v == null ? '—' : `${num(v, v % 1 ? 1 : 0)} ${t('common.kg')}`)
  const breed = breeds.find((b) => b.id === r.batch.breedId)
  return (
    <>
      <Block>
        <KV items={[
          [t('batch.breed'), breedLabel(breed, lang, r.batch.breedVersion, r.batch.breedOtherName)],
          [t('batch.supplier'), r.batch.supplier || '—'],
          [t('batch.receivedDate'), date(r.dates.receivedDate)],
          [t('batch.hatchDate'), date(r.dates.hatchDate)],
          [t('report.ageAtReception'), r.counts.ageAtReception ?? '—'],
          [t('report.ageAtLastSale'), r.counts.ageAtLastSale ?? '—'],
          [t('report.lastSale'), r.dates.lastSale ? date(r.dates.lastSale) : '—'],
          [t('report.closed'), r.dates.closedDate ? date(r.dates.closedDate) : t('batch.open')],
        ]} />
      </Block>
      <div ref={summaryRef}>
        <Block className="bg-corn-50">
          <h3 className="font-bold">{t('report.summary')}</h3>
          <KV items={[
            [t('batch.received_short'), num(r.counts.received)], [t('batch.live'), num(r.counts.live)], [t('batch.dead'), num(r.counts.dead)],
            [t('batch.sold'), num(r.counts.sold)], [t('money.perBird'), money(r.costPerBird.currentC, 2)], [t('money.productionCost'), money(r.profit.productionCostC)],
            [t('money.salesNet'), money(r.profit.salesNetC)], [r.profit.final ? t('money.netProfit') : t('money.realizedProfit'), money(r.profit.realizedC)],
            [t('money.margin'), r.profit.marginPct == null ? '—' : `${num(r.profit.marginPct, 1)} %`],
          ]} />
          {!r.profit.final && <p className="text-xs text-warn-700 mt-1">{t('money.notFinal')}</p>}
          <Bullets items={sum.map(sentence)} className="mt-2" />
        </Block>
      </div>
      <Block><h3 className="font-bold mb-1">{t('money.byCategory')}</h3><div style={{ height: 'auto' }}><CostByCategory costByCategory={r.charts.costByCategory} /></div></Block>
      <Table title={t('report.expenses')} head={[t('common.date'), t('expense.category'), t('expense.label'), t('expense.amount')]}
        rows={r.expenses.rows.map((x) => [date(x.date), x.category === 'chicks' ? t('kind.chicks') : t(`cat.${x.category}`), x.feedType ? t(`feed.${x.feedType}`) : `${x.label}${x.shared ? ` (${t('report.shared')})` : ''}`, money(x.amountC)])} />
      <Table title={t('feed.title')} head={[t('feed.type'), t('feed.bags'), t('common.kg'), t('feed.purchaseValue'), t('feed.issued'), t('perf.feedEaten'), t('feed.left'), t('feed.charged')]}
        rows={r.feed.rows.map((x) => [t(`feed.${x.type}`), num(x.bags, x.bags % 1 ? 1 : 0), kg(x.kg), money(x.purchasedC), kg(x.issuedKg - x.returnedKg), kg(x.consumedKg), kg(x.leftKg), `${money(x.chargedC)}${x.estimated ? ` (${t('common.estimated')})` : ''}`])} />
      <Table title={t('report.labor')} head={[t('wage.workerName'), t('wage.kind'), t('wage.due'), t('common.paid'), t('common.remaining')]}
        rows={r.labor.rows.map((x) => [x.worker, t(`wage.${x.kind}`), money(x.dueC), money(x.paidC), money(x.remainingC)])} />
      <Block>
        <h3 className="font-bold">{t('report.mortality')}</h3>
        <KV items={[[t('mortality.day'), num(r.mortality.day)], [t('mortality.night'), num(r.mortality.night)], [t('mortality.unknown'), num(r.mortality.unknown)], [t('mortality.cumulative'), r.mortality.cumulativePct == null ? '—' : `${num(r.mortality.cumulativePct, 2)} %`]]} />
        <MortalityChart series={r.charts.mortalitySeries} />
      </Block>
      <Table title={t('weight.curve')} head={[t('common.date'), t('common.day'), t('weight.avg'), t('weight.change')]}
        rows={r.weights.rows.map((x) => [date(x.date), x.dayN ?? '—', `${num(x.avgG)} ${t('common.g')}`, x.deltaG == null ? '—' : `${num(x.deltaG)} ${t('common.g')}`])} />
      {r.weights.rows.length > 0 && <Block><WeightCurve growth={r.weights.rows} breed={breeds.find((b) => b.id === r.batch.breedId)} /></Block>}
      {r.weights.performance?.fcr != null && <Block><KV items={[['FCR', num(r.weights.performance.fcr, 2)], [t('perf.costPerKg'), money(r.weights.performance.costPerKgC, 2)], [t('perf.produced'), kg(r.weights.performance.producedKg)]]} /><p className="text-xs text-ink-faint mt-1">{t('perf.formula')}</p></Block>}
      <Table title={t('vaccine.programme')} head={[t('common.day'), t('common.date'), t('vaccine.name'), t('report.status')]}
        rows={r.vaccinations.rows.map((x) => [x.dayN, date(x.date), x.vaccineName || '—', t(`vaccine.status.${x.status}`)])} />
      <Table title={t('report.treatments')} head={[t('treatment.product'), t('treatment.start'), t('treatment.lastUse'), t('treatment.withdrawal'), t('treatment.source')]}
        rows={r.health.rows.map((x) => [x.product, date(x.startDate), date(x.lastUseDate), x.withdrawalUnknown ? t('ready.checkWithdrawal') : `${x.withdrawal.value} ${t(`treatment.${x.withdrawal.unit}`)}`, x.source || '—'])} />
      <Table title={t('report.sales')} head={[t('common.date'), t('sale.kind'), t('sale.count'), t('common.kg'), t('report.price'), t('money.salesNet'), t('common.paid'), t('common.remaining')]}
        rows={r.sales.rows.map((x) => [date(x.date), t(`sale.${x.kind}`), num(x.count), kg(x.weightKg), money(x.unitPriceC), money(x.netC), money(x.paidC), money(x.dueC)])} />
      <Block>
        <h3 className="font-bold">{t('report.costAndProfit')}</h3>
        <KV items={[
          [t('money.productionCost'), money(r.profit.productionCostC)], [t('money.cogs'), money(r.profit.cogsC)], [t('money.salesNet'), money(r.profit.salesNetC)],
          [t('money.otherIncome'), money(r.profit.otherIncomeC)], [t('money.sellingCosts'), money(r.profit.sellingCostsC)], [t('money.recognizedLoss'), money(r.profit.recognizedLossC)],
          [t('money.receivable'), money(r.debts.receivableC)], [t('money.payable'), money(r.debts.payableC)],
        ]} />
        <p className="text-xs text-ink-faint mt-1">{t('report.method.perBird')}</p>
        <PerBirdTrend timeline={r.charts.timeline} />
        <DailyCost rows={r.charts.dailyCosts} />
      </Block>
    </>
  )
}

function PeriodReport({ report: r, money }) {
  const { t, num, date } = useI18n()
  return (
    <>
      <Block><KV items={[[t('report.from'), date(r.period.from)], [t('report.to'), date(r.period.to)]]} /></Block>
      <Table title={t('nav.batches')} head={[t('batch.title'), t('batch.received_short'), t('batch.live'), t('batch.dead'), t('batch.sold'), t('money.productionCost'), t('money.realizedProfit')]}
        rows={r.batches.map((b) => [b.name, num(b.received), num(b.live), num(b.dead), num(b.sold), money(b.productionCostC), money(b.realizedC)])} />
      <Table title={t('report.expenses')} head={[t('common.date'), t('expense.category'), t('expense.label'), t('nav.batches'), t('expense.amount')]}
        rows={r.expenses.rows.map((x) => [date(x.date), x.category === 'chicks' ? t('kind.chicks') : t(`cat.${x.category}`), x.label, x.batches, money(x.totalC)])} />
      <Table title={t('report.sales')} head={[t('common.date'), t('batch.title'), t('sale.kind'), t('sale.count'), t('money.salesNet')]}
        rows={r.sales.rows.map((x) => [date(x.date), x.batch, t(`sale.${x.kind}`), num(x.count), money(x.netC)])} />
      <Block><h3 className="font-bold">{t('report.mortality')}</h3><KV items={[[t('mortality.day'), num(r.mortality.day)], [t('mortality.night'), num(r.mortality.night)], [t('mortality.unknown'), num(r.mortality.unknown)]]} /></Block>
    </>
  )
}
