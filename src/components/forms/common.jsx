// Shared pieces for entry forms.
import { useCallback, useState } from 'react'
import { Camera, X } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm, live } from '../../data/useFarm.jsx'
import { Select, Button, Notice } from '../ui/index.jsx'
import { newId } from '../../data/records.js'

// busy / error / run(build) for a form: build() returns the writes; errors
// thrown by builders carry a translation key.
export function useSubmit(onSave, onClose) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const run = useCallback(async (build, meta) => {
    setError(null)
    let writes
    try { writes = build() } catch (err) { setError({ key: err.key || 'common.saveFailed', params: err.params }); return false }
    setBusy(true)
    try { await onSave(writes, meta); onClose?.(); return true } catch (err) {
      setError({ key: err.key || 'common.saveFailed' }); return false
    } finally { setBusy(false) }
  }, [onSave, onClose])
  return { busy, error, setError, run }
}

export function FormError({ error }) {
  const { t, lang } = useI18n()
  if (!error) return null
  const params = error.params?.diff != null ? { ...error.params, diff: (error.params.diff / 100).toLocaleString(lang === 'ar' ? 'fr-FR' : 'fr-FR') } : error.params
  return <Notice tone="alert">{t(error.key, params)}</Notice>
}

export function useOpenBatches() {
  const { data } = useFarm()
  return live(data.batches).filter((b) => b.status !== 'closed' && !b.archived)
    .sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0))
}

export function BatchSelect({ value, onChange, label, includeClosed = false }) {
  const { t } = useI18n()
  const { data } = useFarm()
  const open = useOpenBatches()
  const list = includeClosed ? live(data.batches) : open
  return (
    <Select label={label || t('batch.title')} value={value || ''} onChange={onChange}
      options={[{ value: '', label: '—' }, ...list.map((b) => ({ value: b.id, label: b.name }))]} />
  )
}

// Photo of an invoice, prescription or dead birds. Resized on the phone to
// about 150 KB and kept inside the database (no paid file storage).
const MAX_BYTES = 150 * 1024
async function shrink(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url })
    let side = 1280
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, side / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      for (const q of [0.7, 0.55, 0.4]) {
        const data = canvas.toDataURL('image/jpeg', q)
        if (data.length * 0.75 <= MAX_BYTES) return data
      }
      side = Math.round(side * 0.75)
    }
    return null
  } finally { URL.revokeObjectURL(url) }
}

export function PhotoField({ label, photos, onChange, max = 3 }) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  async function add(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try { const data = await shrink(file); if (data) onChange([...photos, data].slice(0, max)) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-1">
      <span className="label">{label}</span>
      <div className="flex gap-2 flex-wrap">
        {photos.map((p, i) => (
          <div key={i} className="relative">
            <img src={p} alt="" className="w-20 h-20 object-cover rounded-xl border border-ink/10" />
            <button type="button" aria-label={t('common.delete')} onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute -top-2 -end-2 bg-white rounded-full shadow p-1"><X className="w-4 h-4" /></button>
          </div>
        ))}
        {photos.length < max && (
          <label className="w-20 h-20 rounded-xl border-2 border-dashed border-ink/20 flex flex-col items-center justify-center text-xs text-ink-faint cursor-pointer">
            <Camera className="w-6 h-6" />{busy ? '…' : t('common.addPhoto')}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={add} />
          </label>
        )}
      </div>
    </div>
  )
}

export const photoWrites = (recordId, photos, date) =>
  photos.map((dataUrl) => ({ col: 'attachments', id: newId(), data: { recordId, dataUrl, date } }))

export function SaveBar({ onClose, onSave, disabled, label }) {
  const { t } = useI18n()
  return (
    <>
      <Button variant="soft" onClick={onClose} block>{t('common.cancel')}</Button>
      <Button onClick={onSave} disabled={disabled} block>{label || t('common.save')}</Button>
    </>
  )
}
