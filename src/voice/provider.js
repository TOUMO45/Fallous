// Speech → text, through the browser's own speech recognition (Chrome / Edge
// on Android and computers). Free, but the sound goes to the browser maker's
// server, so it needs the internet; nothing is recorded or kept by Fallous.
// Replaceable: anything with { supported, start, stop, keepsAudio } works
// (an offline model can be plugged in later without changing the screens).
//
//   start({ lang, onText(text, alternatives), onInterim(text), onError(code), onEnd() })
//   error codes: 'unsupported' | 'denied' | 'network' | 'noSpeech' | 'other'
//
// It listens until 2,2 s of quiet (or «أوقف»), restarts by itself if the phone
// stops it during a pause, and gives the other versions the engine heard so the
// reader can keep the one that makes sense.

const SILENCE_MS = 2200
const MAX_MS = 60000
const MAX_RESTARTS = 8

// Chrome on Android repeats what it already gave: keep each piece once.
export function mergeSegments(pieces) {
  let out = ''
  for (const raw of pieces) {
    const p = raw.trim()
    if (!p) continue
    if (out.endsWith(p)) continue
    if (p.startsWith(out) && out) { out = p; continue }
    out = out ? `${out} ${p}` : p
  }
  return out
}

export function createSpeechProvider() {
  const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  let rec = null
  let stopTimer = null
  let maxTimer = null
  let pieces = []
  let lastAlternatives = []
  let done = false
  let userStopped = false
  let restarts = 0

  const clear = () => { clearTimeout(stopTimer); clearTimeout(maxTimer) }

  return {
    supported: Boolean(Rec),
    keepsAudio: false,
    start({ lang = 'ar-DZ', onText, onInterim, onError, onEnd }) {
      if (!Rec) { onError?.('unsupported'); return }
      pieces = []
      lastAlternatives = []
      done = false
      userStopped = false
      restarts = 0
      const finish = () => {
        if (done) return
        done = true
        clear()
        try { rec.stop() } catch { /* already stopped */ }
        const text = mergeSegments(pieces)
        const head = mergeSegments(pieces.slice(0, -1))
        const alternatives = lastAlternatives.slice(1).map((a) => mergeSegments([head, a]))
        if (text) onText?.(text, alternatives)
        onEnd?.()
      }
      const begin = () => {
        rec = new Rec()
        rec.lang = lang
        rec.continuous = true
        rec.interimResults = true
        rec.maxAlternatives = 5
        rec.onresult = (e) => {
          let interim = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i]
            if (r.isFinal) {
              pieces.push(r[0].transcript)
              lastAlternatives = Array.from(r).map((a) => a.transcript)
            } else interim += r[0].transcript
          }
          onInterim?.(mergeSegments([...pieces, interim]))
          clearTimeout(stopTimer)
          stopTimer = setTimeout(finish, SILENCE_MS)
        }
        rec.onerror = (e) => {
          const map = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', network: 'network', 'no-speech': 'noSpeech' }
          if (e.error === 'aborted') return
          if (e.error === 'no-speech' && pieces.length) return // a pause after speaking: keep what was said
          done = true
          clear()
          onError?.(map[e.error] || 'other')
          onEnd?.()
        }
        rec.onend = () => {
          if (done) return
          // the phone stopped during a pause: listen again, unless asked to stop
          if (!userStopped && restarts < MAX_RESTARTS && !pieces.length) {
            restarts += 1
            try { begin() } catch { finish() }
            return
          }
          finish()
        }
        rec.start()
      }
      maxTimer = setTimeout(finish, MAX_MS)
      try { begin() } catch { onError?.('other') }
    },
    stop() {
      userStopped = true
      clearTimeout(stopTimer)
      try { rec?.stop() } catch { /* not started */ }
    },
  }
}
