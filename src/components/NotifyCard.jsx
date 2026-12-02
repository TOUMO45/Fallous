import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { useFarm } from '../data/useFarm.jsx'
import { Button, Badge } from './ui/index.jsx'
import { permissionState, askPermission, backgroundSupported, showDue } from '../lib/notify.js'

// Settings → التنبيهات: the true state of phone notifications, in words, and
// what to expect when the app is closed.
export default function NotifyCard() {
  const { t, num } = useI18n()
  const { settings } = useFarm()
  const [state, setState] = useState(permissionState)
  const [background, setBackground] = useState(false)
  useEffect(() => { backgroundSupported().then(setBackground) }, [state])

  const tone = { granted: 'ok', denied: 'alert', default: 'warn', unsupported: 'neutral' }[state]
  return (
    <section className="card space-y-2">
      <h2 className="font-bold flex items-center gap-2"><BellRing className="w-5 h-5" />{t('notify.title')}</h2>
      <div className="flex items-center gap-2 flex-wrap">
        <Badge tone={tone}>{t(`notify.state.${state}`)}</Badge>
        <span className="text-sm text-ink-soft">{t('notify.hour', { h: num(settings.notifyHour) })}</span>
      </div>
      <p className="text-sm text-ink-soft">{t('notify.inApp')}</p>
      {state === 'granted' && <p className="text-sm text-ink-soft">{background ? t('notify.background') : t('notify.noBackground')}</p>}
      {state === 'denied' && <p className="text-sm text-alert-700">{t('notify.deniedHelp')}</p>}
      {state === 'default' && <Button onClick={async () => { setState(await askPermission()); await showDue() }}>{t('notify.enable')}</Button>}
    </section>
  )
}
