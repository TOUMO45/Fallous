import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import BatchForm from '../../src/components/forms/BatchForm.jsx'
import { BUILTIN_BREEDS } from '../../src/engine/breeds.js'
import { DEFAULT_SETTINGS } from '../../src/data/records.js'

const setup = (props = {}) => {
  const onSave = vi.fn(async () => {})
  render(
    <I18nProvider>
      <BatchForm open settings={DEFAULT_SETTINGS} breeds={BUILTIN_BREEDS} nextNumber={1} onSave={onSave} onClose={() => {}} today="2026-12-01" {...props} />
    </I18nProvider>,
  )
  return { onSave }
}
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('BatchForm', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('shows the purchase total while typing: 1000 × 100 = 100 000 دج', () => {
    setup()
    type('عدد الكتاكيت المستلمة', '1000')
    type('ثمن الكتكوت الواحد', '100')
    expect(screen.getByTestId('batch-total').textContent).toBe('100 000 دج')
  })

  it('cannot be saved until the age or the hatch date is given', () => {
    setup()
    type('عدد الكتاكيت المستلمة', '1000')
    type('ثمن الكتكوت الواحد', '100')
    fireEvent.click(screen.getByRole('radio', { name: 'كوب 500' }))
    expect(screen.getByRole('button', { name: 'حفظ' })).toBeDisabled()
    type('عمر الكتاكيت عند الاستقبال (باليوم)', '3')
    expect(screen.getByRole('button', { name: 'حفظ' })).not.toBeDisabled()
  })

  it('shows the hatch date worked out from the age, for review', () => {
    setup()
    type('عمر الكتاكيت عند الاستقبال (باليوم)', '3')
    expect(screen.getByTestId('hatch-preview').textContent).toContain('29/11/2026')
  })

  it('saves the batch with its chick purchase and vaccination reminders', async () => {
    const { onSave } = setup()
    type('عدد الكتاكيت المستلمة', '1000')
    type('ثمن الكتكوت الواحد', '100')
    fireEvent.click(screen.getByRole('radio', { name: 'كوب 500' }))
    type('عمر الكتاكيت عند الاستقبال (باليوم)', '1')
    fireEvent.click(screen.getByRole('button', { name: 'حفظ' }))
    await vi.waitFor(() => expect(onSave).toHaveBeenCalled())
    const writes = onSave.mock.calls[0][0]
    expect(writes.filter((w) => w.col === 'schedule')).toHaveLength(3)
    expect(writes.find((w) => w.col === 'batches').data.breedId).toBe('cobb500')
  })
})
