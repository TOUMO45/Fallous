import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput, Choice, More } from '../ui/index.jsx'
import { buildWageAgreement, buildWageAccrual, newId } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useFarm, live } from '../../data/useFarm.jsx'
import { useSubmit, FormError, useOpenBatches, SaveBar } from './common.jsx'

// Worker wages. 1) the agreement (daily wage / fixed for the cycle / for a
// period, and which batches he follows); 2) recording what is owed (days
// worked, or the amount). Paying it later is a payment, never a new expense.
export default function WageForm({ open, onClose, onSave, ctx = {} }) {
  const { t, lang } = useI18n()
  const { data } = useFarm()
  const batches = useOpenBatches()
  const agreements = live(data.money).filter((m) => m.type === 'wageAgreement')
  const [step, setStep] = useState(ctx.agreementId || agreements.length ? 'due' : 'agreement')
  const [id] = useState(newId)
  const [a, setA] = useState({ kind: 'daily', shares: Object.fromEntries(batches.map((b, i) => [b.id, i === 0 ? 100 : null])) })
  const [d, setD] = useState({ agreementId: ctx.agreementId || agreements[0]?.id || '', date: todayAlgiers() })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const agreement = agreements.find((x) => x.id === d.agreementId)

  const dueC = useMemo(() => {
    if (!agreement) return null
    if (agreement.kind === 'daily') return d.days > 0 ? agreement.rateC * d.days : null
    return d.amount != null ? toC(d.amount) : agreement.rateC
  }, [agreement, d])

  const saveAgreement = () => run(() => buildWageAgreement({
    id, workerName: a.workerName, kind: a.kind, rate: a.rate, date: todayAlgiers(), note: a.note,
    batchShares: Object.entries(a.shares).map(([batchId, pct]) => ({ batchId, pct })),
  }), { summaryKey: 'kind.wage' })

  const saveDue = () => run(() => buildWageAccrual({
    id, agreement, days: d.days, amount: d.amount, date: d.date, note: d.note, paidNow: d.paidNow,
  }), { summaryKey: 'kind.wage' })

  const sharesTotal = Object.values(a.shares).reduce((s, v) => s + (Number(v) || 0), 0)

  return (
    <Sheet open={open} onClose={onClose} title={t('wage.title')}
      footer={step === 'agreement'
        ? <SaveBar onClose={onClose} onSave={saveAgreement} disabled={!a.workerName?.trim() || !(a.rate > 0) || (batches.length > 0 && Math.abs(sharesTotal - 100) > 0.001) || busy} />
        : <SaveBar onClose={onClose} onSave={saveDue} disabled={!agreement || !(dueC > 0) || busy} />}>
      <div className="space-y-4">
        <Choice value={step} onChange={setStep} options={[
          ...(agreements.length ? [{ value: 'due', label: agreements.length ? t('wage.addDue') : '' }] : []),
          { value: 'agreement', label: t('wage.newAgreement') },
        ]} />

        {step === 'agreement' ? (
          <>
            <TextInput label={t('wage.workerName')} value={a.workerName} onChange={(v) => setA({ ...a, workerName: v })} />
            <Choice label={t('wage.kind')} value={a.kind} onChange={(v) => setA({ ...a, kind: v })}
              options={['daily', 'fixed', 'period'].map((k) => ({ value: k, label: t(`wage.${k}`) }))} />
            <AmountInput label={t('wage.rate')} value={a.rate} onChange={(v) => setA({ ...a, rate: v })} unit={t('common.dzd')} />
            {batches.length > 0 && (
              <div className="space-y-2">
                <span className="label">{t('wage.shares')}</span>
                {batches.map((b) => (
                  <AmountInput key={b.id} label={b.name} value={a.shares[b.id]} unit="%"
                    onChange={(v) => setA({ ...a, shares: { ...a.shares, [b.id]: v } })} />
                ))}
              </div>
            )}
            <More><TextInput label={t('common.notes')} value={a.note} onChange={(v) => setA({ ...a, note: v })} /></More>
          </>
        ) : (
          <>
            <Choice label={t('wage.workerName')} value={d.agreementId} onChange={(v) => setD({ ...d, agreementId: v })}
              options={agreements.map((x) => ({ value: x.id, label: `${x.workerName} · ${t(`wage.${x.kind}`)}` }))} />
            {agreement?.kind === 'daily'
              ? <AmountInput label={t('wage.days')} value={d.days} onChange={(v) => setD({ ...d, days: v })} />
              : <AmountInput label={t('wage.due')} value={d.amount ?? (agreement ? agreement.rateC / 100 : null)} onChange={(v) => setD({ ...d, amount: v })} unit={t('common.dzd')} />}
            <div className="flex items-center justify-between bg-corn-50 rounded-xl px-3 py-2">
              <span className="font-semibold">{t('wage.due')}</span>
              <span className="text-lg font-bold">{dueC == null ? '—' : formatDZD(dueC, { lang })}</span>
            </div>
            <DateInput label={t('common.date')} value={d.date} onChange={(v) => setD({ ...d, date: v })} />
            <More>
              <AmountInput label={t('expense.paidNow')} value={d.paidNow} onChange={(v) => setD({ ...d, paidNow: v })} unit={t('common.dzd')} />
              <TextInput label={t('common.notes')} value={d.note} onChange={(v) => setD({ ...d, note: v })} />
            </More>
          </>
        )}
        <FormError error={error} />
      </div>
    </Sheet>
  )
}
