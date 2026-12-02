import { describe, it, expect, beforeEach } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import AllocationEditor, { allocationCheck } from '../../src/components/forms/AllocationEditor.jsx'
import { toC } from '../../src/engine/money.js'

const batches = [{ id: 'b1', name: 'كوطة 01' }, { id: 'b2', name: 'كوطة 02' }]

function Harness({ totalC }) {
  const [value, setValue] = useState({ mode: 'split', lines: [{ batchId: 'b1', amount: 4000 }, { batchId: 'b2', amount: 4000 }] })
  const check = allocationCheck(totalC, value)
  return (
    <I18nProvider>
      <AllocationEditor batches={batches} totalC={totalC} value={value} onChange={setValue} />
      <button type="button" disabled={!check.ok}>save</button>
    </I18nProvider>
  )
}

describe('AllocationEditor', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('shows what is missing and blocks saving when the parts do not add up', () => {
    render(<Harness totalC={toC(9000)} />)
    expect(screen.getByTestId('alloc-diff').textContent).toContain('1 000')
    expect(screen.getByRole('button', { name: 'save' })).toBeDisabled()
  })

  it('allows saving once the parts add up to the bill', () => {
    render(<Harness totalC={toC(9000)} />)
    fireEvent.change(screen.getByLabelText('كوطة 02'), { target: { value: '5000' } })
    expect(screen.getByRole('button', { name: 'save' })).not.toBeDisabled()
  })
})

describe('allocationCheck', () => {
  it('one batch or the whole farm is always fine', () => {
    expect(allocationCheck(toC(100), { mode: 'one', batchId: 'b1' }).ok).toBe(true)
    expect(allocationCheck(toC(100), { mode: 'farm' }).ok).toBe(true)
  })
  it('percentages must make 100', () => {
    expect(allocationCheck(toC(100), { mode: 'split', unit: 'pct', lines: [{ batchId: 'b1', pct: 60 }, { batchId: 'b2', pct: 30 }] }).ok).toBe(false)
    expect(allocationCheck(toC(100), { mode: 'split', unit: 'pct', lines: [{ batchId: 'b1', pct: 60 }, { batchId: 'b2', pct: 40 }] }).ok).toBe(true)
  })
  it('turns the choice into builder lines', () => {
    expect(allocationCheck(toC(100), { mode: 'one', batchId: 'b1' }).lines).toEqual([{ batchId: 'b1', pct: 100 }])
    expect(allocationCheck(toC(100), { mode: 'farm' }).lines).toEqual([])
  })
})
