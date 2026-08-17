import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import RequireAuth from './components/RequireAuth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import Indicators from './pages/Indicators'
import IndicatorDetail from './pages/IndicatorDetail'
import Activities from './pages/Activities'
import LogEntry from './pages/LogEntry'
import Reports from './pages/Reports'
import Issues from './pages/Issues'
import DataQuality from './pages/DataQuality'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Home />} />
          <Route path="indicators" element={<Indicators />} />
          <Route path="indicators/:id" element={<IndicatorDetail />} />
          <Route path="activities" element={<Activities />} />
          <Route path="log-entry" element={<LogEntry />} />
          <Route path="reports" element={<Reports />} />
          <Route path="issues" element={<Issues />} />
          <Route path="data-quality" element={<DataQuality />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
