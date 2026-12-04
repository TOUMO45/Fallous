// PDF from the on-screen report page. The browser draws the Arabic text (so
// letters join correctly), each block `[data-pdf-block]` is captured as an
// image and placed on A4 pages; a block that does not fit starts a new page,
// so no table row or number is cut in half. Long tables are already split
// into several blocks by the report page.
const A4 = { w: 210, h: 297, margin: 10 }

export async function renderPdf(root, opts = {}) {
  // a PDF is printed light, even when the app is in dark mode
  const wasDark = document.documentElement.classList.contains('dark')
  document.documentElement.classList.remove('dark')
  try { return await draw(root, opts) } finally { if (wasDark) document.documentElement.classList.add('dark') }
}

async function draw(root, { footer } = {}) {
  const [{ default: JsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')])
  const pdf = new JsPDF({ orientation: 'p', unit: 'mm', format: 'a4' })
  const usableW = A4.w - A4.margin * 2
  const usableH = A4.h - A4.margin * 2 - 6
  let y = A4.margin
  let page = 1
  const blocks = [...root.querySelectorAll('[data-pdf-block]')]

  // the PDF library draws only Latin letters: Arabic in the footer came out as
  // garbage. Keep its Latin part (dates, numbers), always starting with «Fallous».
  const latin = String(footer || '').replace(/[^\x20-\x7E]+/g, ' ').replace(/\s*·\s*(·\s*)+/g, ' · ').replace(/\s+/g, ' ').replace(/^[\s·—-]+|[\s·—-]+$/g, '')
  footer = `Fallous${latin ? ` · ${latin}` : ''}`
  const stamp = () => {
    if (!footer) return
    pdf.setFontSize(8)
    pdf.setTextColor(120)
    pdf.text(`${footer} — ${page}`, A4.w / 2, A4.h - 5, { align: 'center' })
  }

  for (const el of blocks) {
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false })
    let w = usableW
    let h = (canvas.height * w) / canvas.width
    if (h > usableH) { h = usableH; w = (canvas.width * h) / canvas.height } // a single very tall block: shrink to one page
    if (y + h > A4.margin + usableH && y > A4.margin) {
      stamp()
      pdf.addPage()
      page += 1
      y = A4.margin
    }
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', A4.margin + (usableW - w) / 2, y, w, h)
    y += h + 3
  }
  stamp()
  return pdf.output('blob')
}

export async function renderPng(el) {
  const { default: html2canvas } = await import('html2canvas')
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false })
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
