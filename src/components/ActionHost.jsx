// Opens any entry form from anywhere: useActions().open('mortality', { batchId }).
// Forms are registered in FORMS; a button for a kind with no form is never shown
// (no dead buttons). Each form gets { open, onClose, ctx, onSave } where
// onSave(writes, meta) commits them through the farm's store and offers «تراجع».
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useFarm } from '../data/useFarm.jsx'
import BatchForm from './forms/BatchForm.jsx'
import ExpenseForm from './forms/ExpenseForm.jsx'
import FeedPurchaseForm from './forms/FeedPurchaseForm.jsx'
import FeedMoveForm from './forms/FeedMoveForm.jsx'
import WageForm from './forms/WageForm.jsx'
import MortalityForm from './forms/MortalityForm.jsx'
import ExitForm from './forms/ExitForm.jsx'
import HealthNoteForm from './forms/HealthNoteForm.jsx'
import SaleForm from './forms/SaleForm.jsx'
import PaymentForm from './forms/PaymentForm.jsx'
import OtherIncomeForm from './forms/OtherIncomeForm.jsx'
import WeightForm from './forms/WeightForm.jsx'
import VaccinationForm from './forms/VaccinationForm.jsx'
import TreatmentForm from './forms/TreatmentForm.jsx'
import UndoToast from './UndoToast.jsx'

const ActionsContext = createContext(null)

// kind → { component, needs: 'manage' | 'dailyEntry' }
export const FORMS = {
  newBatch: { component: BatchForm, needs: 'manage' },
  addExpense: { component: ExpenseForm, needs: 'manage' },
  addFeed: { component: FeedPurchaseForm, needs: 'manage' },
  feedMove: { component: FeedMoveForm, needs: 'dailyEntry' },
  wage: { component: WageForm, needs: 'manage' },
  mortality: { component: MortalityForm, needs: 'dailyEntry' },
  exit: { component: ExitForm, needs: 'manage' },
  healthNote: { component: HealthNoteForm, needs: 'dailyEntry' },
  sale: { component: SaleForm, needs: 'manage' },
  payment: { component: PaymentForm, needs: 'manage' },
  otherIncome: { component: OtherIncomeForm, needs: 'manage' },
  weight: { component: WeightForm, needs: 'dailyEntry' },
  vaccination: { component: VaccinationForm, needs: 'dailyEntry' },
  treatment: { component: TreatmentForm, needs: 'dailyEntry' },
}

export function ActionHost({ children }) {
  const farm = useFarm()
  const [current, setCurrent] = useState(null) // { kind, ctx }
  const [lastSaved, setLastSaved] = useState(null)

  const open = useCallback((kind, ctx = {}) => setCurrent({ kind, ctx }), [])
  const close = useCallback(() => setCurrent(null), [])
  const available = useCallback((kind) => Boolean(FORMS[kind]) && Boolean(farm.can?.[FORMS[kind].needs]), [farm.can])

  const onSave = useCallback(async (writes, meta = {}) => {
    await farm.store.commit(writes, meta)
    setLastSaved({ writes, meta, at: Date.now() })
  }, [farm.store])

  const value = useMemo(() => ({ open, close, available }), [open, close, available])
  const Form = current && FORMS[current.kind]?.component

  const nextNumber = 1 + Math.max(0, ...farm.data.batches.map((b) => Number(b.number) || 0))
  const breeds = farm.data.breeds.length ? farm.data.breeds : undefined

  return (
    <ActionsContext.Provider value={value}>
      {children}
      {Form && (
        <Form open onClose={close} ctx={current.ctx} onSave={onSave}
          settings={farm.settings} breeds={breeds} nextNumber={nextNumber} />
      )}
      <UndoToast saved={lastSaved} onDone={() => setLastSaved(null)} />
    </ActionsContext.Provider>
  )
}

export function useActions() {
  const ctx = useContext(ActionsContext)
  if (!ctx) throw new Error('useActions must be used inside ActionHost')
  return ctx
}
