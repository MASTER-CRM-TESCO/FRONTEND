import { Fragment, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useParams, Outlet } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ModuleDashboard from './pages/ModuleDashboard.jsx'
import Section from './pages/Section.jsx'
import Settings from './pages/Settings.jsx'
import AccountPage from './pages/AccountPage.jsx'
import Login from './pages/Login.jsx'
import { useUser, refreshUser, canOpen, sessionEndedBy } from './lib/auth.js'
import { navFor } from './lib/role.js'
import { useErmSession } from './lib/ermAuth.js'
import { needsSignIn, sessionOf, signIns } from './lib/department.js'
import { useViewed } from './lib/viewing.js'
import PortalLogin from './components/PortalLogin.jsx'
import { MODULES, slug } from './data.js'

function Guard({ children }) {
  const loc = useLocation()
  const user = useUser()
  useEffect(() => { refreshUser() }, [])
  if (!user) {
    // After an explicit logout the next person starts at Home, not on the last page.
    const state = sessionEndedBy() === 'logout' ? null : { from: loc.pathname }
    return <Navigate to="/login" replace state={state} />
  }
  return children
}

// Opens only modules the user has access to, and only the sidebar sections of their role.
function ModuleGuard() {
  const { moduleId, section } = useParams()
  const user = useUser(), erm = useErmSession()
  const mod = MODULES[moduleId], seen = useViewed(moduleId)
  signIns.sales.use(); signIns.design.use(); signIns.procurement.use(); signIns.execution.use()
  if (!mod || !canOpen(moduleId, user)) return <Navigate to="/" replace />
  // Manager Access in ERM depends on the ERM account, which is known after signing in there.
  if (section && (moduleId === 'erm' ? erm : !user.isSuperAdmin || seen || sessionOf(moduleId))) {
    const isSection = (n) => slug(n) === section
    if (mod.nav.some(isSection) && !navFor(moduleId, mod.nav).some(isSection)) return <Navigate to={'/' + moduleId} replace />
  }
  return needsSignIn(moduleId) ? <PortalLogin key={moduleId} id={moduleId} /> : <Department key={moduleId} id={moduleId} view={seen?.id}><Outlet /></Department>
}

// The page inside is rebuilt for every sign-in and every viewed account, so nothing of a previous person remains.
function Department({ id, view = '', children }) {
  const token = sessionOf(id)?.token
  useEffect(() => { if (token) signIns[id].refresh() }, [id, token])
  return <Fragment key={`${token}:${view}`}>{children}</Fragment>
}

// Settings are for the Managing Directors; everyone else has their profile and password.
function MdOnly({ children }) {
  return useUser()?.isSuperAdmin ? children : <Navigate to="/account" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<MdOnly><Settings /></MdOnly>} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/:moduleId" element={<ModuleGuard />}>
          <Route index element={<ModuleDashboard />} />
          <Route path=":section" element={<Section />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
