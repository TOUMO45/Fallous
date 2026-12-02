import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { useI18n } from './i18n/I18nProvider.jsx'

function Placeholder() {
  const { t } = useI18n()
  return <h1 className="text-2xl font-bold">{t('home.title')}</h1>
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="*" element={<Placeholder />} />
      </Routes>
    </Layout>
  )
}
