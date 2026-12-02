import { describe, it, expect, vi } from 'vitest'
import { retryListen } from '../../src/data/retryListen.js'

// A fake listener: records each start, lets the test fire errors.
function fakeStart() {
  const runs = []
  const start = (onError) => {
    const run = { onError, stopped: false }
    runs.push(run)
    return () => { run.stopped = true }
  }
  return { runs, start }
}

describe('retryListen (a new farm: the server may refuse the first read while the creation is still on its way)', () => {
  it('starts again after a permission error, after a short wait', () => {
    vi.useFakeTimers()
    const { runs, start } = fakeStart()
    retryListen(start, { delayMs: 1000, tries: 3 })
    runs[0].onError({ code: 'permission-denied' })
    expect(runs).toHaveLength(1)
    vi.advanceTimersByTime(1000)
    expect(runs).toHaveLength(2)
    vi.useRealTimers()
  })

  it('gives up after the number of tries and reports the error once', () => {
    vi.useFakeTimers()
    const { runs, start } = fakeStart()
    const giveUp = vi.fn()
    retryListen(start, { delayMs: 10, tries: 2, onGiveUp: giveUp })
    runs[0].onError({ code: 'permission-denied' }); vi.advanceTimersByTime(10)
    runs[1].onError({ code: 'permission-denied' }); vi.advanceTimersByTime(10)
    expect(runs).toHaveLength(2)
    expect(giveUp).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('does not retry other errors', () => {
    vi.useFakeTimers()
    const { runs, start } = fakeStart()
    const giveUp = vi.fn()
    retryListen(start, { delayMs: 10, tries: 3, onGiveUp: giveUp })
    runs[0].onError({ code: 'unavailable' }); vi.advanceTimersByTime(100)
    expect(runs).toHaveLength(1)
    expect(giveUp).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('stopping cancels the listener and any waiting retry', () => {
    vi.useFakeTimers()
    const { runs, start } = fakeStart()
    const stop = retryListen(start, { delayMs: 10, tries: 3 })
    runs[0].onError({ code: 'permission-denied' })
    stop()
    vi.advanceTimersByTime(100)
    expect(runs).toHaveLength(1)
    expect(runs[0].stopped).toBe(true)
    vi.useRealTimers()
  })
})
