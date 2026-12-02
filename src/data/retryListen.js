// Keeps a live read going when the server refuses it only because the
// permission is not there YET: right after a farm is created or joined, the
// phone starts reading the farm before the server has saved the membership.
// `start(onError)` begins a listener and returns its stop function.
export function retryListen(start, { delayMs = 1500, tries = 5, onGiveUp } = {}) {
  let stop = () => {}
  let timer = null
  let done = false
  let attempt = 0
  const run = () => {
    attempt += 1
    stop = start((err) => {
      if (done) return
      if (err?.code === 'permission-denied' && attempt < tries) {
        timer = setTimeout(() => { timer = null; if (!done) run() }, delayMs)
      } else {
        onGiveUp?.(err)
      }
    })
  }
  run()
  return () => {
    done = true
    if (timer) clearTimeout(timer)
    stop()
  }
}
