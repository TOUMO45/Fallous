import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { AmountInput } from '../../src/components/ui/index.jsx'

const typeIn = (unit, text) => {
  const onChange = vi.fn()
  render(<AmountInput label="x" unit={unit} value={null} onChange={onChange} />)
  fireEvent.change(screen.getByLabelText('x'), { target: { value: text } })
  return onChange.mock.calls.at(-1)[0]
}

describe('AmountInput', () => {
  beforeEach(() => cleanup())
  it('a price in دج or DA: «250.000» is 250 000', () => {
    expect(typeIn('دج', '250.000')).toBe(250000)
    cleanup()
    expect(typeIn('DA', '3,500')).toBe(3500)
  })
  it('a weight in kg: «1.250» is 1.25', () => {
    expect(typeIn('كغ', '1.250')).toBe(1.25)
  })
})
