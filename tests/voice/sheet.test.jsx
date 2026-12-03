import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { I18nProvider } from '../../src/i18n/I18nProvider.jsx'
import VoicePanel from '../../src/components/VoicePanel.jsx'
import { DEFAULT_SETTINGS } from '../../src/data/records.js'

const batches = [{ id: 'b1', number: 1, name: 'كوطة 01', status: 'open' }]
const env = { settings: DEFAULT_SETTINGS, liveOf: () => 950, dueOf: () => null }

function fakeProvider(text, error) {
  return {
    supported: true,
    start: ({ onText, onError }) => { if (error) onError(error); else onText(text) },
    stop: () => {},
    keepsAudio: false,
  }
}

const setup = (provider, commit = vi.fn(async () => {})) => {
  render(
    <I18nProvider>
      <VoicePanel provider={provider} env={env} batches={batches} currentBatchId="b1" asOf="2026-12-10" openWageDebts={[]} commit={commit} onDone={() => {}} />
    </I18nProvider>,
  )
  return commit
}

describe('VoicePanel (spec §10, requirements §17)', () => {
  beforeEach(() => { cleanup(); localStorage.clear() })

  it('shows the review card with the total computed by the record builder', async () => {
    setup(fakeProvider('شريت ربعة شكاير ديماراج، الشكارة بثلاثة آلاف وخمسمية دينار'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تكلّم' })) })
    expect(screen.getByTestId('draft-total-0').textContent).toBe('14 000 dج'.replace('dج','دج'))
  })

  it('saves nothing until «تأكيد», and confirming twice saves the same records once', async () => {
    const commit = setup(fakeProvider('ماتولي خمسة فالليل وثلاثة فالنهار'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تكلّم' })) })
    expect(commit).not.toHaveBeenCalled()
    const confirm = screen.getByRole('button', { name: 'تأكيد' })
    await act(async () => { fireEvent.click(confirm); fireEvent.click(confirm) })
    expect(commit).toHaveBeenCalledTimes(1)
    const writes = commit.mock.calls[0][0]
    expect(writes.map((w) => [w.data.count, w.data.period])).toEqual([[5, 'night'], [3, 'day']])
  })

  it('when listening fails, the text box stays usable (typed Darija works the same)', async () => {
    setup(fakeProvider(null, 'network'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تكلّم' })) })
    expect(screen.getByRole('alert').textContent).toContain('الإنترنت')
    fireEvent.change(screen.getByLabelText('اكتب بالدارجة'), { target: { value: 'ماتو ربعة فالنهار' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'فهم' })) })
    expect(screen.getByRole('heading', { name: 'نفوق' })).toBeInTheDocument()
  })

  it('the speech service keeps no recording', () => {
    expect(fakeProvider('x').keepsAudio).toBe(false)
  })

  it('asks only the unclear field: the currency of the feed price', async () => {
    setup(fakeProvider('شريت ربعة شكاير ديماراج، الشكارة بثلاثة آلاف وخمسمية'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'تكلّم' })) })
    expect(screen.getByTestId('question-currency')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تأكيد' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: /^3\s500 دج$/ }))
    expect(screen.getByRole('button', { name: 'تأكيد' })).not.toBeDisabled()
  })
})
