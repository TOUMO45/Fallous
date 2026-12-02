// Speech → text, through the browser's own speech recognition (Chrome / Edge
// on Android and computers). Free, but the sound goes to the browser maker's
// server, so it needs the internet; nothing is recorded or kept by Fallous.
// Replaceable: anything with { supported, start, stop, keepsAudio } works
// (an offline model can be plugged in later without changing the screens).
//
//   start({ lang, onText(text), onInterim(text), onError(code), onEnd() })
//   error codes: 'unsupported' | 'denied' | 'network' | 'noSpeech' | 'other'

const SILENCE_MS = 2200 // quiet after the last word before the sentence is taken as finished
const MAX_MS = 60000

export function createSpeechProvider() {
  const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  let rec = null
  let stopTimer = null
  let maxTimer = null
  let finalText = ''
  let done = false

  const clear = () => { clearTimeout(stopTimer); clearTimeout(maxTimer) }

  return {
    supported: Boolean(Rec),
    keepsAudio: false,
    start({ lang = 'ar-DZ', onText, onInterim, onError, onEnd }) {
      if (!Rec) { onError?.('unsupported'); return }
      finalText = ''
      done = false
      rec = new Rec()
      rec.lang = lang
      rec.continuous = true
      rec.interimResults = true
      rec.maxAlternatives = 1
      const finish = () => {
        if (done) return
        done = true
        clear()
        try { rec.stop() } catch { /* already stopped */ }
        if (finalText.trim()) onText?.(finalText.trim())
        onEnd?.()
      }
      rec.onresult = (e) => {
        let interim = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          if (r.isFinal) finalText += ` ${r[0].transcript}`
          else interim += r[0].transcript
        }
        onInterim?.(`${finalText} ${interim}`.trim())
        clearTimeout(stopTimer)
        stopTimer = setTimeout(finish, SILENCE_MS)
      }
      rec.onerror = (e) => {
        const map = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', network: 'network', 'no-speech': 'noSpeech' }
        if (e.error === 'aborted') return
        done = true
        clear()
        onError?.(map[e.error] || 'other')
        onEnd?.()
      }
      rec.onend = () => { if (!done) finish() }
      maxTimer = setTimeout(finish, MAX_MS)
      try { rec.start() } catch { onError?.('other') }
    },
    stop() {
      clearTimeout(stopTimer)
      try { rec?.stop() } catch { /* not started */ }
    },
  }
}
