// Share a file (WhatsApp, Telegram, e-mail…) with the phone's share menu
// when the browser allows it; otherwise download it.
export async function shareOrDownload(blob, filename, title) {
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: blob.type }) : null
  if (file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled'
    }
  }
  download(blob, filename)
  return 'downloaded'
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
