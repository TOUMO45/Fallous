import { describe, it, expect } from 'vitest'
import { farmGate } from '../../src/data/farmGate.js'

describe('which screen: loading, no farm yet, removed from the farm, or the farm', () => {
  it('still finding out', () => {
    expect(farmGate({ farmId: undefined })).toBe('loading')
    expect(farmGate({ farmId: 'f1', role: undefined, farm: null })).toBe('loading')
  })
  it('no farm yet → onboarding', () => {
    expect(farmGate({ farmId: null, role: null })).toBe('none')
  })
  it('the farm says this person is not a member (removed): not an endless loading', () => {
    expect(farmGate({ farmId: 'f1', role: null, farm: null })).toBe('removed')
  })
  it('member with the farm loaded', () => {
    expect(farmGate({ farmId: 'f1', role: 'worker', farm: { name: 'x' } })).toBe('ready')
    expect(farmGate({ farmId: 'f1', role: 'worker', farm: null })).toBe('loading')
  })
})
