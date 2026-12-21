import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ModuleDashboard from './pages/ModuleDashboard.jsx'
import Section from './pages/Section.jsx'
import Settings from './pages/Settings.jsx'
import Login from './pages/Login.jsx'
import { isAuthed } from './lib/auth.js'

function Guard({ children }) {
  const loc = useLocation()
  if (!isAuthed()) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/:moduleId">
          <Route index element={<ModuleDashboard />} />
          <Route path=":section" element={<Section />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
