// Reading the review card aloud with the voice already on the phone
// (speechSynthesis). No service, no data sent. If the phone has no Arabic or
// French voice, the button is simply not shown.
export function hasVoice(lang) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false
  const prefix = lang === 'ar' ? 'ar' : 'fr'
  return window.speechSynthesis.getVoices().some((v) => v.lang?.toLowerCase().startsWith(prefix))
}

export function speak(text, lang) {
  if (!hasVoice(lang)) return false
  const prefix = lang === 'ar' ? 'ar' : 'fr'
  const u = new SpeechSynthesisUtterance(text)
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(prefix))
  if (voice) { u.voice = voice; u.lang = voice.lang }
  u.rate = 0.95
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
  return true
}
