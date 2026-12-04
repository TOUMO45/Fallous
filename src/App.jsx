import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import SyncBar from './components/SyncBar.jsx'
import { ActionHost } from './components/ActionHost.jsx'
import { AuthProvider, useAuth } from './auth/AuthContext.jsx'
import { FarmProvider, useFarm } from './data/useFarm.jsx'
import { IS_DEMO } from './data/firebase.js'
import { useI18n } from './i18n/I18nProvider.jsx'
import Login from './pages/Login.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Home from './pages/Home.jsx'
import Batches from './pages/Batches.jsx'
import BatchDetail from './pages/BatchDetail.jsx'
import Settings from './pages/Settings.jsx'
import Feed from './pages/Feed.jsx'
import DailyRound from './pages/DailyRound.jsx'
import Money from './pages/Money.jsx'
import NotifyBridge from './components/NotifyBridge.jsx'
import Reports from './pages/Reports.jsx'
import ReportView from './pages/ReportView.jsx'
import AuditLog from './pages/AuditLog.jsx'
import NotSaved from './pages/NotSaved.jsx'
import Conflicts from './pages/Conflicts.jsx'
import Records from './pages/Records.jsx'
import More from './pages/More.jsx'
import Advisor from './pages/Advisor.jsx'

function Loading() {
  const { t } = useI18n()
  return <p className="p-8 text-center text-ink-soft">{t('common.loading')}</p>
}

function DemoBanner() {
  const { t } = useI18n()
  return <div className="bg-corn-500 text-ink text-center text-sm font-bold py-1">{t('common.demoBanner')}</div>
}

function FarmApp() {
  const { loading, hasFarm, removed, farm, outbox, can } = useFarm()
  if (loading) return <Loading />
  if (!hasFarm || removed) return <Onboarding removed={removed} />
  return (
    <ActionHost>
      <NotifyBridge />
      <Layout farmName={farm?.name} syncBar={<SyncBar outbox={outbox} />} banner={IS_DEMO ? <DemoBanner /> : null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/batches" element={<Batches />} />
          <Route path="/batches/:id" element={<BatchDetail />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/round" element={<DailyRound />} />
          <Route path="/money" element={<Money />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/batch/:id" element={<ReportView />} />
          <Route path="/reports/period" element={<ReportView />} />
          <Route path="/audit" element={<AuditLog />} />
          <Route path="/not-saved" element={<NotSaved />} />
          <Route path="/conflicts" element={<Conflicts />} />
          <Route path="/records" element={<Records />} />
          <Route path="/more" element={<More />} />
          <Route path="/advisor" element={<Advisor />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Layout>
    </ActionHost>
  )
}

function Gate() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Login />
  return (
    <FarmProvider>
      <FarmApp />
    </FarmProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  )
}
