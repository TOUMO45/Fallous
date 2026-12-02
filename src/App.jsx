import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { AuthProvider, useAuth } from './auth/AuthContext.jsx'
import { useI18n } from './i18n/I18nProvider.jsx'
import Login from './pages/Login.jsx'

function Placeholder() {
  const { t } = useI18n()
  return <h1 className="text-2xl font-bold">{t('home.title')}</h1>
}

function Gate() {
  const { user, loading } = useAuth()
  const { t } = useI18n()
  if (loading) return <p className="p-8 text-center text-ink-soft">{t('common.loading')}</p>
  if (!user) return <Login />
  return (
    <Layout>
      <Routes>
        <Route path="*" element={<Placeholder />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  )
}
