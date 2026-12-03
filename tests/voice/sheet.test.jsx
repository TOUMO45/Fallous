import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import VoicePanel from '../../src/components/VoicePanel.jsx'
import { DEFAULT_SETTINGS } from '../../src/data/records.js'
import { mergeSegments } from '../../src/voice/provider.js'

const batches = [{ id: 'b1', number: 1, name: 'كوطة 01', status: 'open' }, { id: 'b2', number: 2, name: 'كوطة 02', status: 'open' }]
const env = { settings: DEFAULT_SETTINGS, liveOf: () => 950, dueOf: () => null, nextNumber: 3, defaultName: (n) => `كوطة 0${n}` }

function fakeProvider(text, error, alternatives = []) {
  return {
    supported: true,
    start: ({ onText, onError, onEnd }) => { if (error) onError(error); else onText(text, alternatives); onEnd?.() },
    stop: () => {},
    keepsAudio: false,
  }
}

const setup = (provider, { commit = vi.fn(async () => {}), undo = vi.fn(async () => {}), currentBatchId = 'b1' } = {}) => {
  render(
    <I18nProvider>
      <VoicePanel provider={provider} env={env} batches={batches} currentBatchId={currentBatchId} asOf="2026-12-10"
        readerCtx={{ liveOf: () => 950, stageOf: () => 'croissance', scheduleOf: () => null }}
        commit={commit} undo={undo} onDone={() => {}} />
    </I18nProvider>,
  )
  return { commit, undo }
}
const speak = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تكلّم' })) }) }

describe('voice: sure → saved by itself, with «تراجع»', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('a new batch in one sentence is saved at once and shown', async () => {
    const { commit } = setup(fakeProvider('دخلت 1000 فلوس كوب الواحد بـ 100 دينار'))
    await speak()
    expect(commit).toHaveBeenCalledTimes(1)
    const writes = commit.mock.calls[0][0]
    expect(writes.find((w) => w.col === 'batches').data).toMatchObject({ received: 1000, breedId: 'cobb500', number: 3 })
    expect(screen.getByText('تم الحفظ')).toBeInTheDocument()
  })

  it('«تراجع» undoes exactly what was saved', async () => {
    const { commit, undo } = setup(fakeProvider('ماتو 5 فالليل'))
    await speak()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تراجع' })) })
    expect(undo).toHaveBeenCalledWith(commit.mock.calls[0][0])
    expect(screen.getByText('تم التراجع، لم يُحفظ شيء')).toBeInTheDocument()
  })

  it('of the versions the phone heard, the one that makes sense is used', async () => {
    const { commit } = setup(fakeProvider('ما تو خمسة', null, ['ماتو خمسة فالليل']))
    await speak()
    expect(commit.mock.calls[0][0][0].data).toMatchObject({ type: 'mortality', count: 5, period: 'night' })
  })

  it('with «احفظ وحدها» off, nothing is saved before «تأكيد», and twice saves once', async () => {
    localStorage.setItem('fallous.voiceAuto', 'false')
    const { commit } = setup(fakeProvider('ماتولي خمسة فالليل وثلاثة فالنهار'))
    await speak()
    expect(commit).not.toHaveBeenCalled()
    const confirm = screen.getByRole('button', { name: 'تأكيد' })
    await act(async () => { fireEvent.click(confirm); fireEvent.click(confirm) })
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit.mock.calls[0][0].map((w) => [w.data.count, w.data.period])).toEqual([[5, 'night'], [3, 'day']])
  })
})

describe('voice: not sure → one card, only the doubt to settle', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('«شريت دوا 30000»: 300 or 30 000 DA? one tap switches', async () => {
    const { commit } = setup(fakeProvider('شريت دوا 30000'))
    await speak()
    expect(commit).not.toHaveBeenCalled()
    expect(screen.getByTestId('draft-total-0').textContent).toBe('300 دج')
    fireEvent.click(screen.getByRole('button', { name: /لا، قصدي 30\s000 دج/ }))
    expect(screen.getByTestId('draft-total-0').textContent).toBe('30 000 دج')
  })

  it('which batch, when two are open and none is on screen: big buttons', async () => {
    const { commit } = setup(fakeProvider('ماتو 4 فلوس'), { currentBatchId: null })
    await speak()
    expect(commit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'تأكيد' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'كوطة 02' }))
    expect(screen.getByRole('button', { name: 'تأكيد' })).not.toBeDisabled()
  })

  it('when listening fails, typing works the same', async () => {
    setup(fakeProvider(null, 'network'))
    await speak()
    expect(screen.getByRole('alert').textContent).toContain('الإنترنت')
    fireEvent.change(screen.getByLabelText('اكتب بالدارجة'), { target: { value: 'شريت دوا 30000' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'فهم' })) })
    expect(screen.getByRole('heading', { name: 'مصروف' })).toBeInTheDocument()
  })

  it('the speech service keeps no recording', () => {
    expect(fakeProvider('x').keepsAudio).toBe(false)
  })
})

describe('mergeSegments (Chrome on Android repeats pieces)', () => {
  it('keeps each piece once', () => {
    expect(mergeSegments(['ماتو خمسة', 'ماتو خمسة فالليل'])).toBe('ماتو خمسة فالليل')
    expect(mergeSegments(['ماتو خمسة', 'ماتو خمسة'])).toBe('ماتو خمسة')
    expect(mergeSegments(['ماتو خمسة', 'وعطيتهم 3 شكاير'])).toBe('ماتو خمسة وعطيتهم 3 شكاير')
  })
})
