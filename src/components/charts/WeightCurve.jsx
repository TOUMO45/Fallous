import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts'
import { useI18n } from '../../i18n/I18nProvider.jsx'

// Average weight by day N. A target curve typed by the farmer from a named
// source is drawn dashed and labelled with that source; none is built in.
export default function WeightCurve({ growth, breed }) {
  const { t, lang, num } = useI18n()
  const curve = breed?.curve?.length ? breed.curve : null
  const days = new Map()
  for (const g of growth) if (g.dayN != null && g.avgG != null) days.set(g.dayN, { day: g.dayN, actual: Math.round(g.avgG) })
  if (curve) for (const c of curve) days.set(c.day, { ...(days.get(c.day) || { day: c.day }), target: c.g })
  const rows = [...days.values()].sort((a, b) => a.day - b.day)
  if (rows.filter((r) => r.actual != null).length === 0) return <p className="text-sm text-ink-faint">{t('common.notEnoughData')}</p>
  const targetName = curve ? t('weight.targetFrom', { source: breed.curveSource, year: breed.curveYear }) : null

  return (
    <div className="space-y-1" dir="ltr">
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#00000010" />
          <XAxis dataKey="day" tickFormatter={(d) => `${d}`} fontSize={12} />
          <YAxis fontSize={12} width={44} tickFormatter={(v) => num(v)} />
          <Tooltip formatter={(v) => `${num(v)} ${t('common.g')}`} labelFormatter={(d) => t('batch.dayN', { n: d })} />
          <Legend wrapperStyle={{ direction: lang === 'ar' ? 'rtl' : 'ltr', fontSize: 12 }} />
          <Line type="monotone" dataKey="actual" name={t('weight.actual')} stroke="#348A3B" strokeWidth={3} dot connectNulls />
          {curve && <Line type="monotone" dataKey="target" name={targetName} stroke="#D18E00" strokeDasharray="6 4" dot={false} connectNulls />}
        </LineChart>
      </ResponsiveContainer>
      {curve && breed.curveStartsAtZero && <p className="text-xs text-warn-700" dir="auto">{t('weight.dayZeroNote')}</p>}
    </div>
  )
}
