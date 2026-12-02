import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Sheet, TextInput, AmountInput, DateInput } from '../ui/index.jsx'
import { buildPayment, newId } from '../../data/records.js'
import { formatDZD, toC } from '../../engine/money.js'
import { todayAlgiers } from '../../engine/dates.js'
import { useFarm } from '../../data/useFarm.jsx'
import { useSubmit, FormError, SaveBar } from './common.jsx'

// Collecting from a customer («تحصيل») or paying a supplier / worker («تسديد»).
// It settles the debt only: no new revenue, no new expense.
export default function PaymentForm({ open, onClose, onSave, ctx = {} }) {
  const { t, lang } = useI18n()
  const { engine } = useFarm()
  const [id] = useState(newId)
  const all = engine.debts ? [...engine.debts.receivables, ...engine.debts.payables] : []
  const debt = all.find((d) => d.id === ctx.againstId)
  const direction = engine.debts?.receivables.some((d) => d.id === ctx.againstId) ? 'in' : 'out'
  const [f, setF] = useState({ date: todayAlgiers(), amount: debt ? debt.dueC / 100 : null })
  const { busy, error, run } = useSubmit(onSave, onClose)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const title = direction === 'in' ? t('kind.collection') : t('kind.payment')
  const over = debt && f.amount != null && toC(f.amount) > debt.dueC

  return (
    <Sheet open={open} onClose={onClose} title={title}
      footer={<SaveBar onClose={onClose} disabled={!debt || !(f.amount > 0) || over || busy}
        onSave={() => run(() => buildPayment({ id, againstId: debt.id, direction, amount: f.amount, date: f.date, method: f.method, dueC: debt.dueC }), { summaryKey: `kind.${direction === 'in' ? 'collection' : 'payment'}` })} />}>
      {debt && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-3 text-sm space-y-1">
            {debt.party && <p className="font-bold">{debt.party}</p>}
            <p>{t('common.total')}: {formatDZD(debt.totalC, { lang })} · {t('common.paid')}: {formatDZD(debt.paidC, { lang })}</p>
            <p className="font-bold">{t('common.remaining')}: {formatDZD(debt.dueC, { lang })}</p>
          </div>
          <AmountInput label={t('payment.amount')} value={f.amount} onChange={set('amount')} unit={t('common.dzd')}
            error={over ? t('payment.err.overDue') : null} />
          <DateInput label={t('common.date')} value={f.date} onChange={set('date')} />
          <TextInput label={t('payment.method')} value={f.method} onChange={set('method')} placeholder={t('payment.methodExample')} />
          <p className="text-sm text-ink-faint">{t('payment.hint')}</p>
          <FormError error={error} />
        </div>
      )}
    </Sheet>
  )
}
