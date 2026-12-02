// «خروج». Signing out wipes this phone's copy of the farm — saves not yet sent
// would be lost — so with saves waiting the person is warned first.
import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Button, Confirm } from './ui/index.jsx'

export default function SignOutButton({ pendingCount = 0, onSignOut }) {
  const { t } = useI18n()
  const [warn, setWarn] = useState(false)
  return (
    <>
      <Button variant="soft" icon={LogOut} block onClick={() => (pendingCount > 0 ? setWarn(true) : onSignOut())}>{t('auth.logout')}</Button>
      <Confirm open={warn} title={t('signout.unsentTitle')} message={t('signout.unsentMessage', { n: pendingCount })}
        confirmLabel={t('signout.force')} tone="danger"
        onCancel={() => setWarn(false)} onConfirm={() => { setWarn(false); onSignOut() }} />
    </>
  )
}
