// Charts for the dashboards (Recharts). Each says «لا توجد بيانات كافية»
// when it has nothing real to draw. Numbers on axes use Latin digits; charts
// are drawn left-to-right (time) in both languages, labels follow the page.
import { ResponsiveContainer, BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ComposedChart } from 'recharts'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { formatDZD } from '../../engine/money.js'

export const COLORS = { leaf: '#348A3B', corn: '#F2A900', alert: '#C62828', info: '#1F6FB2', ink: '#4B5563', night: '#3B3F8F', day: '#F2A900', unknown: '#9CA3AF' }
const CAT_COLORS = ['#348A3B', '#F2A900', '#1F6FB2', '#C62828', '#7A5100', '#74BE7A', '#E07B00', '#3B3F8F', '#9CA3AF', '#A8D8AC', '#FFD54F', '#15507F', '#225B28', '#6B7280']

function Empty() {
  const { t } = useI18n()
  return <p className="text-sm text-ink-faint py-6 text-center">{t('common.notEnoughData')}</p>
}

function Frame({ children, height = 220 }) {
  return <div dir="ltr" style={{ width: '100%', height }}><ResponsiveContainer>{children}</ResponsiveContainer></div>
}

const shortDate = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '')

export function CostByCategory({ costByCategory }) {
  const { t, lang } = useI18n()
  const rows = Object.entries(costByCategory || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([cat, v]) => ({ name: cat === 'chicks' ? t('kind.chicks') : t(`cat.${cat}`), value: v / 100 }))
  if (!rows.length) return <Empty />
  return (
    <Frame height={Math.max(160, rows.length * 34)}>
      <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke="#00000010" />
        <XAxis type="number" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <YAxis type="category" dataKey="name" width={130} fontSize={12} />
        <Tooltip formatter={(v) => formatDZD(v * 100, { lang })} />
        <Bar dataKey="value" name={t('common.total')} radius={[0, 6, 6, 0]}>
          {rows.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
        </Bar>
      </BarChart>
    </Frame>
  )
}

export function FeedByType({ rows }) {
  const { t } = useI18n()
  if (!rows.some((r) => r.purchasedKg > 0 || r.issuedKg > 0)) return <Empty />
  const data = rows.map((r) => ({ name: t(`feed.${r.type}`), purchased: r.purchasedKg, issued: r.issuedKg }))
  return (
    <Frame>
      <BarChart data={data}>
        <CartesianGrid stroke="#00000010" />
        <XAxis dataKey="name" fontSize={12} />
        <YAxis fontSize={11} width={48} />
        <Tooltip formatter={(v) => `${v} ${t('common.kg')}`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="purchased" name={t('feed.purchased')} fill={COLORS.corn} radius={[6, 6, 0, 0]} />
        <Bar dataKey="issued" name={t('feed.issued')} fill={COLORS.leaf} radius={[6, 6, 0, 0]} />
      </BarChart>
    </Frame>
  )
}

export function DailyCost({ rows }) {
  const { t, lang } = useI18n()
  if (!rows.length) return <Empty />
  const data = rows.map((r) => ({ date: shortDate(r.date), day: r.amountC / 100, total: r.cumulativeC / 100 }))
  return (
    <Frame>
      <ComposedChart data={data}>
        <CartesianGrid stroke="#00000010" />
        <XAxis dataKey="date" fontSize={11} />
        <YAxis fontSize={11} width={52} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v) => formatDZD(v * 100, { lang })} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="day" name={t('charts.daily')} fill={COLORS.corn} radius={[4, 4, 0, 0]} />
        <Line dataKey="total" name={t('charts.cumulative')} stroke={COLORS.leaf} strokeWidth={2} dot={false} />
      </ComposedChart>
    </Frame>
  )
}

export function PerBirdTrend({ timeline }) {
  const { t, lang } = useI18n()
  const data = (timeline || []).filter((p) => p.perBirdC != null).map((p) => ({ date: shortDate(p.date), v: p.perBirdC / 100 }))
  if (data.length < 2) return <Empty />
  return (
    <Frame>
      <LineChart data={data}>
        <CartesianGrid stroke="#00000010" />
        <XAxis dataKey="date" fontSize={11} />
        <YAxis fontSize={11} width={48} />
        <Tooltip formatter={(v) => formatDZD(v * 100, { lang, decimals: 2 })} />
        <Line dataKey="v" name={t('money.perBird')} stroke={COLORS.leaf} strokeWidth={3} dot />
      </LineChart>
    </Frame>
  )
}

export function MortalityChart({ series }) {
  const { t } = useI18n()
  if (!series?.length) return <Empty />
  const data = series.map((r) => ({ ...r, date: shortDate(r.date) }))
  return (
    <Frame>
      <BarChart data={data}>
        <CartesianGrid stroke="#00000010" />
        <XAxis dataKey="date" fontSize={11} />
        <YAxis fontSize={11} width={36} allowDecimals={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="day" stackId="m" name={t('mortality.day')} fill={COLORS.day} />
        <Bar dataKey="night" stackId="m" name={t('mortality.night')} fill={COLORS.night} />
        <Bar dataKey="unknown" stackId="m" name={t('mortality.unknown')} fill={COLORS.unknown} />
      </BarChart>
    </Frame>
  )
}

export function SalesOverTime({ sales }) {
  const { t, lang } = useI18n()
  const byDate = {}
  for (const s of sales || []) if (s.netC != null) byDate[s.date] = (byDate[s.date] || 0) + s.netC
  const data = Object.keys(byDate).sort().map((d) => ({ date: shortDate(d), v: byDate[d] / 100 }))
  if (!data.length) return <Empty />
  return (
    <Frame>
      <BarChart data={data}>
        <CartesianGrid stroke="#00000010" />
        <XAxis dataKey="date" fontSize={11} />
        <YAxis fontSize={11} width={52} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v) => formatDZD(v * 100, { lang })} />
        <Bar dataKey="v" name={t('money.salesNet')} fill={COLORS.info} radius={[6, 6, 0, 0]} />
      </BarChart>
    </Frame>
  )
}
