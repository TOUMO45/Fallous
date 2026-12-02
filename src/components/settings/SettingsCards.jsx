import { useRef, useState } from 'react'
import { Save, Plus, Trash2, Copy, Download, Upload, Users, Bird, ListChecks, SlidersHorizontal, Home } from 'lucide-react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useFarm, live as notVoided } from '../../data/useFarm.jsx'
import { Button, TextInput, AmountInput, Choice, Notice, Select, Badge, Field } from '../ui/index.jsx'
import { breedLabel } from '../../engine/breeds.js'
import { FEED_TYPES } from '../../engine/feed.js'
import { newId } from '../../data/records.js'
import { exportFarm, importFarm } from '../../data/backup.js'
import { download } from '../../reports/share.js'
import { IS_DEMO } from '../../data/firebase.js'
import { createInvite, setMemberRole, removeMember } from '../../data/members.js'
import { todayAlgiers } from '../../engine/dates.js'
import { seedDemo } from '../../demo/seed.js'

function Card({ icon: Icon, title, children }) {
  return (
    <section className="card space-y-3">
      <h2 className="font-bold flex items-center gap-2"><Icon className="w-5 h-5 text-leaf-600" />{title}</h2>
      {children}
    </section>
  )
}

// Saving a settings change: farm doc (owner only by the rules).
function useSaveSettings() {
  const { store, settings } = useFarm()
  const [saved, setSaved] = useState(false)
  return {
    saved,
    save: async (patch, farmPatch = {}) => {
      await store.setFarm({ ...farmPatch, settings: { ...settings, ...patch } })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
  }
}

export function FarmCard() {
  const { t } = useI18n()
  const { farm, settings } = useFarm()
  const { save, saved } = useSaveSettings()
  const [f, setF] = useState({ name: farm?.name || '', ownerName: farm?.ownerName || '', phone: farm?.phone || '', whatsapp: settings.whatsapp || '' })
  return (
    <Card icon={Home} title={t('settings.farm')}>
      <TextInput label={t('onboarding.farmName')} value={f.name} onChange={(v) => setF({ ...f, name: v })} />
      <TextInput label={t('onboarding.ownerName')} value={f.ownerName} onChange={(v) => setF({ ...f, ownerName: v })} />
      <TextInput label={t('auth.phone')} value={f.phone} onChange={(v) => setF({ ...f, phone: v })} inputMode="tel" className="input num" />
      <TextInput label={t('settings.whatsapp')} value={f.whatsapp} onChange={(v) => setF({ ...f, whatsapp: v })} inputMode="tel" className="input num" hint={t('settings.whatsappHint')} />
      <Button icon={Save} disabled={!f.name.trim()} onClick={() => save({ whatsapp: f.whatsapp }, { name: f.name.trim(), ownerName: f.ownerName.trim(), phone: f.phone.trim() })}>{saved ? t('common.saved') : t('common.save')}</Button>
    </Card>
  )
}

export function LimitsCard() {
  const { t } = useI18n()
  const { settings } = useFarm()
  const { save, saved } = useSaveSettings()
  const [f, setF] = useState({ ...settings, feedLowBags: { ...settings.feedLowBags }, readinessWindow: [...(settings.readinessWindow || [35, 45])] })
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Card icon={SlidersHorizontal} title={t('settings.limits')}>
      <AmountInput label={t('settings.mortalityAlertPct')} value={f.mortalityAlertPct} onChange={set('mortalityAlertPct')} unit="%" hint={t('settings.mortalityAlertHint')} />
      <AmountInput label={t('settings.unusualFactor')} value={f.unusualFactor} onChange={set('unusualFactor')} unit="×" hint={t('settings.unusualHint')} />
      <AmountInput label={t('settings.saleTolerance')} value={f.saleWeightTolerancePct} onChange={set('saleWeightTolerancePct')} unit="%" />
      <div className="grid grid-cols-2 gap-2">
        <AmountInput label={t('settings.windowFrom')} value={f.readinessWindow[0]} onChange={(v) => setF({ ...f, readinessWindow: [v, f.readinessWindow[1]] })} />
        <AmountInput label={t('settings.windowTo')} value={f.readinessWindow[1]} onChange={(v) => setF({ ...f, readinessWindow: [f.readinessWindow[0], v] })} />
      </div>
      <p className="text-xs text-ink-faint">{t('settings.windowHint')}</p>
      <AmountInput label={t('settings.notifyHour')} value={f.notifyHour} onChange={set('notifyHour')} unit=":00" />
      <AmountInput label={t('feed.bagKg')} value={f.bagKgDefault} onChange={set('bagKgDefault')} unit={t('common.kg')} />
      <p className="label">{t('settings.feedLow')}</p>
      <div className="grid grid-cols-3 gap-2">
        {FEED_TYPES.map((x) => <AmountInput key={x} label={t(`feed.${x}`)} value={f.feedLowBags[x]} onChange={(v) => setF({ ...f, feedLowBags: { ...f.feedLowBags, [x]: v } })} unit={t('common.bags')} />)}
      </div>
      <Button icon={Save} onClick={() => save({
        mortalityAlertPct: f.mortalityAlertPct ?? 1, unusualFactor: f.unusualFactor ?? 3, saleWeightTolerancePct: f.saleWeightTolerancePct ?? 20,
        readinessWindow: f.readinessWindow, notifyHour: Math.min(23, Math.max(0, Math.round(f.notifyHour ?? 8))), bagKgDefault: f.bagKgDefault || 50, feedLowBags: f.feedLowBags,
      })}>{saved ? t('common.saved') : t('common.save')}</Button>
    </Card>
  )
}

export function TemplatesCard() {
  const { t } = useI18n()
  const { settings } = useFarm()
  const { save, saved } = useSaveSettings()
  const [items, setItems] = useState((settings.vaccineTemplate || []).map((x) => ({ ...x })))
  const [plan, setPlan] = useState({ ...settings.feedPlanTemplate })
  return (
    <Card icon={ListChecks} title={t('settings.templates')}>
      <p className="font-semibold">{t('vaccine.template')}</p>
      <p className="text-xs text-ink-faint">{t('vaccine.templateHint')} {t('vaccine.disclaimer')}</p>
      {items.map((it, i) => (
        <div key={i} className="flex gap-2 items-end">
          <div className="w-24"><AmountInput label={t('vaccine.dayN')} value={it.dayN} onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, dayN: v == null ? null : Math.floor(v) } : x)))} /></div>
          <div className="grow"><TextInput label={t('vaccine.title')} value={it.title} onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, title: v } : x)))} /></div>
          <Button variant="ghost" icon={Trash2} aria-label={t('common.delete')} onClick={() => setItems(items.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button variant="soft" icon={Plus} onClick={() => setItems([...items, { dayN: null }])}>{t('vaccine.add')}</Button>
      <p className="font-semibold pt-2">{t('settings.feedPlan')}</p>
      <p className="text-xs text-ink-faint">{t('settings.feedPlanHint')}</p>
      <div className="grid grid-cols-2 gap-2">
        <AmountInput label={t('settings.toCroissance')} value={plan.croissanceDay} onChange={(v) => setPlan({ ...plan, croissanceDay: v })} />
        <AmountInput label={t('settings.toFinition')} value={plan.finitionDay} onChange={(v) => setPlan({ ...plan, finitionDay: v })} />
      </div>
      <Button icon={Save} onClick={() => save({ vaccineTemplate: items.filter((x) => x.dayN >= 1).sort((a, b) => a.dayN - b.dayN), feedPlanTemplate: plan })}>{saved ? t('common.saved') : t('common.save')}</Button>
    </Card>
  )
}

const parseCurve = (text) => String(text || '').split(/\n+/).map((l) => l.trim().split(/[\s;,]+/).map(Number)).filter(([d, g]) => d >= 0 && g > 0).map(([day, g]) => ({ day, g }))

export function BreedsCard() {
  const { t, lang } = useI18n()
  const { data, store } = useFarm()
  const breeds = notVoided(data.breeds)
  const [editing, setEditing] = useState(null)
  const start = (b) => setEditing(b ? {
    id: b.id, isNew: false, officialName: b.officialName || '', arName: b.arName || '', frName: b.frName || '', aliases: (b.aliases || []).join('، '),
    targetDay: b.targetDay ?? null, targetWeightG: b.targetWeightG ?? null, curveText: (b.curve || []).map((c) => `${c.day} ${c.g}`).join('\n'),
    curveSource: b.curveSource || '', curveYear: b.curveYear ?? null, curveStartsAtZero: Boolean(b.curveStartsAtZero), builtin: b.builtin,
  } : { id: newId(), isNew: true, officialName: '', arName: '', frName: '', aliases: '', curveText: '', curveSource: '', curveYear: null })
  const curve = editing ? parseCurve(editing.curveText) : []
  const curveOk = !curve.length || (editing.curveSource.trim() && editing.curveYear)

  async function saveBreed() {
    const e = editing
    const patch = {
      officialName: e.officialName.trim(), arName: e.arName.trim(), frName: e.frName.trim(),
      aliases: e.aliases.split(/[،,]+/).map((x) => x.trim()).filter(Boolean),
      targetDay: e.targetDay ?? null, targetWeightG: e.targetWeightG ?? null,
      curve: curve.length ? curve : null, curveSource: curve.length ? e.curveSource.trim() : null, curveYear: curve.length ? e.curveYear : null, curveStartsAtZero: curve.length ? e.curveStartsAtZero : null,
    }
    if (e.isNew) await store.commit([{ col: 'breeds', id: e.id, data: { ...patch, suggest: [], builtin: false, date: null } }], {})
    else await store.edit('breeds', e.id, patch, t('settings.breedEdited'))
    setEditing(null)
  }

  return (
    <Card icon={Bird} title={t('settings.breeds')}>
      {!editing && (
        <>
          <ul className="divide-y divide-ink/10">
            {breeds.map((b) => (
              <li key={b.id} className="py-2 flex items-center gap-2">
                <span className="grow">{breedLabel(b, lang)} {b.curve?.length > 0 && <Badge tone="info">{t('settings.hasCurve')}</Badge>}</span>
                {!['other', 'unknown'].includes(b.id) && <Button variant="ghost" onClick={() => start(b)}>{t('common.edit')}</Button>}
              </li>
            ))}
          </ul>
          <Button variant="soft" icon={Plus} onClick={() => start(null)}>{t('settings.addBreed')}</Button>
        </>
      )}
      {editing && (
        <div className="space-y-3">
          <TextInput label={t('settings.officialName')} value={editing.officialName} onChange={(v) => setEditing({ ...editing, officialName: v })} />
          <div className="grid grid-cols-2 gap-2">
            <TextInput label={t('settings.arName')} value={editing.arName} onChange={(v) => setEditing({ ...editing, arName: v })} />
            <TextInput label={t('settings.frName')} value={editing.frName} onChange={(v) => setEditing({ ...editing, frName: v })} />
          </div>
          <TextInput label={t('settings.aliases')} value={editing.aliases} onChange={(v) => setEditing({ ...editing, aliases: v })} hint={t('settings.aliasesHint')} />
          <div className="grid grid-cols-2 gap-2">
            <AmountInput label={t('batch.targetDay')} value={editing.targetDay} onChange={(v) => setEditing({ ...editing, targetDay: v })} />
            <AmountInput label={t('batch.targetWeight')} value={editing.targetWeightG} onChange={(v) => setEditing({ ...editing, targetWeightG: v })} unit={t('common.g')} />
          </div>
          <Field label={t('settings.curve')} hint={t('settings.curveHint')}>
            <textarea aria-label={t('settings.curve')} className="input min-h-[96px] tabular-nums" value={editing.curveText} onChange={(e) => setEditing({ ...editing, curveText: e.target.value })} />
          </Field>
          {curve.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <TextInput label={t('settings.curveSource')} value={editing.curveSource} onChange={(v) => setEditing({ ...editing, curveSource: v })} />
                <AmountInput label={t('settings.curveYear')} value={editing.curveYear} onChange={(v) => setEditing({ ...editing, curveYear: v })} />
              </div>
              <label className="flex items-center gap-2 min-h-tap"><input type="checkbox" className="w-5 h-5" checked={editing.curveStartsAtZero} onChange={(e) => setEditing({ ...editing, curveStartsAtZero: e.target.checked })} />{t('settings.curveZero')}</label>
              {!curveOk && <Notice tone="warn">{t('settings.curveNeedsSource')}</Notice>}
            </>
          )}
          <div className="flex gap-2">
            <Button variant="soft" block onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button block disabled={!editing.officialName.trim() || !editing.arName.trim() || !curveOk} onClick={saveBreed}>{t('common.save')}</Button>
          </div>
        </div>
      )}
    </Card>
  )
}

export function MembersCard() {
  const { t } = useI18n()
  const { data, farmId, user, settings } = useFarm()
  const { save } = useSaveSettings()
  const [role, setRole] = useState('worker')
  const [code, setCode] = useState(null)
  const [busy, setBusy] = useState(false)
  if (IS_DEMO) return <Card icon={Users} title={t('settings.members')}><p className="text-sm text-ink-faint">{t('settings.demoNoMembers')}</p></Card>
  const others = data.members.filter((m) => m.id !== user.uid)
  return (
    <Card icon={Users} title={t('settings.members')}>
      <ul className="divide-y divide-ink/10">
        {others.length === 0 && <li className="text-sm text-ink-faint py-1">{t('settings.noMembers')}</li>}
        {others.map((m) => (
          <li key={m.id} className="py-2 flex items-center gap-2 flex-wrap">
            <span className="grow font-semibold">{m.name || m.id.slice(0, 6)}</span>
            <Select aria-label={t('settings.role')} value={m.role} onChange={(v) => setMemberRole({ farmId, memberUid: m.id, role: v })}
              options={[{ value: 'worker', label: t('roles.worker') }, { value: 'viewer', label: t('roles.viewer') }]} />
            <Button variant="ghost" icon={Trash2} onClick={() => removeMember({ farmId, memberUid: m.id })}>{t('settings.remove')}</Button>
          </li>
        ))}
      </ul>
      <Choice label={t('settings.inviteAs')} value={role} onChange={setRole} options={[{ value: 'worker', label: t('roles.worker') }, { value: 'viewer', label: t('roles.viewer') }]} />
      <p className="text-xs text-ink-faint">{role === 'worker' ? t('settings.workerCan') : t('settings.viewerCan')}</p>
      <Button icon={Plus} disabled={busy} onClick={async () => { setBusy(true); try { setCode(await createInvite({ farmId, uid: user.uid, role })) } finally { setBusy(false) } }}>{t('settings.makeInvite')}</Button>
      {code && (
        <Notice tone="ok" title={t('settings.inviteCode')}>
          <p className="text-2xl font-bold tracking-widest num">{code}</p>
          <p>{t('settings.inviteHint')}</p>
          <Button variant="soft" icon={Copy} onClick={() => navigator.clipboard?.writeText(code)}>{t('settings.copy')}</Button>
        </Notice>
      )}
      <label className="flex items-center gap-2 min-h-tap">
        <input type="checkbox" className="w-5 h-5" checked={settings.viewerSeesMoney === true} onChange={(e) => save({ viewerSeesMoney: e.target.checked })} />
        {t('settings.viewerSeesMoney')}
      </label>
    </Card>
  )
}

export function BackupCard() {
  const { t } = useI18n()
  const { farm, data, store } = useFarm()
  const fileRef = useRef(null)
  const [msg, setMsg] = useState(null)
  const existing = notVoided(data.batches).length
  async function restore(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setMsg(null)
    try {
      const json = JSON.parse(await file.text())
      const counts = await importFarm(store, json, { existingBatches: existing })
      setMsg({ tone: 'ok', text: t('backup.restoredCount', { n: counts.batches }) })
    } catch (err) {
      setMsg({ tone: 'alert', text: t(err.key || 'backup.err.format') })
    }
  }
  return (
    <Card icon={Download} title={t('backup.title')}>
      <p className="text-sm text-ink-soft">{t('backup.hint')}</p>
      <Button icon={Download} onClick={() => download(new Blob([JSON.stringify(exportFarm({ farm, data }), null, 1)], { type: 'application/json' }), `fallous-backup-${todayAlgiers()}.json`)}>{t('backup.export')}</Button>
      <Button variant="soft" icon={Upload} disabled={existing > 0} onClick={() => fileRef.current?.click()}>{t('backup.import')}</Button>
      {existing > 0 && <p className="text-xs text-ink-faint">{t('backup.err.notEmpty')}</p>}
      <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={restore} />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </Card>
  )
}

export function DemoCard() {
  const { t } = useI18n()
  const { store } = useFarm()
  if (!IS_DEMO) return null
  return (
    <Card icon={Home} title={t('common.demoBanner')}>
      <p className="text-sm text-ink-soft">{t('settings.demoHint')}</p>
      <Button variant="soft" onClick={() => store.load(seedDemo(todayAlgiers()))}>{t('settings.demoReset')}</Button>
    </Card>
  )
}
