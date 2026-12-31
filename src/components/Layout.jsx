import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useParams, useLocation } from 'react-router-dom'
import Icon, { Logo } from '../lib/icons.jsx'
import { MODULES, ORDER, navIcons, slug } from '../data.js'
import { logout, useUser, canOpen, initials, roleLabel } from '../lib/auth.js'
import { Toaster } from '../lib/toast.jsx'
import { Dropdown } from '../lib/ui.jsx'
import { DialogHost, closeDialog, confirmDialog } from '../lib/dialog.jsx'
import { useApi, keepFresh } from '../live/useLive.js'
import { pref } from '../lib/prefs.js'
import Search from './Search.jsx'
import Bell from './Bell.jsx'
import HrmsSidebar, { HrmsIcon } from './HrmsSidebar.jsx'
import { useLocationPing } from '../lib/location.js'
import { useErmSession, ermLogout } from '../lib/ermAuth.js'
import { useHrmsSession, hrmsLogout, hrmsPortal } from '../lib/hrmsAuth.js'
import { DEPARTMENTS, signIns, connected, leaveAccount } from '../lib/department.js'
import MdSetup from './MdSetup.jsx'
import { useViewed } from '../lib/viewing.js'
import { navFor, heldSalesRoles, getSalesRole, setSalesRole, heldDesignRoles, getDesignRole, setDesignRole, heldExecRoles, getExecRole, setExecRole } from '../lib/role.js'

// A Managing Director is signed in to the portals by the backend and sees only the ERM's login page.
const directOf = (id) => id !== 'erm' && (id === 'hrms' ? hrmsPortal : signIns[id]).direct()

export default function Layout() {
  const nav = useNavigate()
  const { moduleId } = useParams(), seen = useViewed(moduleId)
  const loc = useLocation()
  const user = useUser(), erm = useErmSession(), hrms = useHrmsSession(), department = signIns[DEPARTMENTS[moduleId] ? moduleId : 'sales'].use()
  useEffect(() => { document.documentElement.setAttribute('data-theme', 'light') }, [])
  const [sideOpen, setSideOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mini, setMini] = useState(false) // HRMS menu narrowed to its icons
  const [, setRoleTick] = useState(0) // re-render after a role switch
  const salesRole = getSalesRole(), designRole = getDesignRole(), execRole = getExecRole()
  const mod = moduleId && MODULES[moduleId]
  // Modules on an original portal use its sign-in, and have no menu until someone has signed in.
  const portal = { erm: { name: 'ERM', at: erm, id: erm?.user.employeeId, need: 'ERM Employee ID and password', end: ermLogout }, hrms: { name: 'HRMS', at: hrms, id: hrms?.user.email, need: 'HRMS email and password', end: hrmsLogout } }[moduleId]
    || (connected(moduleId) ? { name: DEPARTMENTS[moduleId].name, at: department, id: department?.user.role, need: `${DEPARTMENTS[moduleId].name} login`, end: () => { signIns[moduleId].end(); if (moduleId === 'sales') signIns.handover.end() } } : undefined)
  const side = mod && (!portal || portal.at)
  // The login pages are those of the original portals and take the whole screen, as they do there.
  // Only the ERM's stands inside the menu and header of Master CRM.
  const loginPage = mod && portal && !portal.at && canOpen(moduleId, user) && !directOf(moduleId)
  // A Managing Director whose logins are not set on the server yet: say what is missing.
  const setup = loginPage && moduleId !== 'erm' && !new URLSearchParams(loc.search).has('signin') && user.setup?.[moduleId]
  const navItems = mod ? navFor(moduleId, mod.nav) : []

  // Back to the department as a whole, which is what its head sees.
  function backToDepartment() {
    ({ sales: () => setSalesRole('Sales Head'), design: () => setDesignRole('Design Head'), execution: () => setExecRole('Execution Head') })[moduleId]?.()
    leaveAccount(moduleId)
    nav('/' + moduleId)
  }
  function doLogout() { logout(); nav('/login', { replace: true }) }

  async function leavePortal() {
    const { name, need, end } = portal
    if (await confirmDialog({ title: `Log out of ${name}?`, message: `You stay signed in to Master CRM. To open ${name} again, sign in with your ${need}.`, confirmLabel: 'Log out' })) { end(); nav(`/${moduleId}`, { replace: true }) }
  }

  // set accent to active module
  useEffect(() => {
    const r = document.documentElement
    if (mod) { r.style.setProperty('--acc', mod.accent); r.style.setProperty('--acc-soft', mod.soft) }
    else { r.style.setProperty('--acc', '#4f46e5'); r.style.setProperty('--acc-soft', '#ecebfb') }
  }, [mod])

  useEffect(() => { setSideOpen(false); closeDialog() }, [loc.pathname])
  useEffect(() => { closeDialog() }, [erm?.token, hrms?.token, department?.token, seen?.id])

  useLocationPing()

  // The person's own settings: denser tables, fresh figures, sign-out when idle.
  const compact = pref('compactTables'), auto = pref('autoRefresh'), idle = pref('idleLogout')
  useEffect(() => { document.documentElement.classList.toggle('compact', compact) }, [compact])
  useEffect(() => (auto ? keepFresh() : undefined), [auto])
  useEffect(() => {
    if (!idle) return undefined
    let last = Date.now()
    const seen = () => { last = Date.now() }
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel']
    events.forEach((e) => window.addEventListener(e, seen, { passive: true }))
    const t = setInterval(() => { if (Date.now() - last > 30 * 60000) doLogout() }, 30000)
    return () => { clearInterval(t); events.forEach((e) => window.removeEventListener(e, seen)) }
  }, [idle])
  const overview = useApi('/overview').data?.modules[moduleId], own = useApi(portal?.at && moduleId === 'erm' ? '/erm/stats' : null).data, theirs = useApi(seen && side ? `/overview/${moduleId}` : null).data
  const stats = moduleId === 'erm' || moduleId === 'hrms' ? own : seen ? theirs : overview

  const activeSlug = loc.pathname.split('/')[2] || 'dashboard'

  const framed = loginPage && moduleId === 'erm'
  if (loginPage && !setup && !framed) return <><Outlet /><DialogHost /><Toaster /></>

  return (
    <div className={'shell' + (seen ? ' view-only' : '')}>
      <nav className="rail">
        <div className="rail-logo" onClick={() => nav('/')}><img src="/favicon.png" alt="Tesco" width="30" height="30" /></div>
        <button className={'ritem' + (!moduleId ? ' on' : '')} onClick={() => nav('/')}>
          <Icon name="home" size={22} /><span>Home</span>
        </button>
        {ORDER.filter(id => canOpen(id, user)).map(id => (
          <button key={id} className={'ritem' + (moduleId === id ? ' on' : '')} onClick={() => nav('/' + id)}>
            <Icon name={MODULES[id].icon} size={22} /><span>{MODULES[id].short}</span>
          </button>
        ))}
        <div className="rail-sp" />
        {user.isSuperAdmin && <button className={'ritem' + (loc.pathname === '/settings' ? ' on' : '')} onClick={() => nav('/settings')}><Icon name="gear" size={22} /><span>Settings</span></button>}
        <div className="av" title={user.name}>{initials(user)}</div>
      </nav>

      {side && (
        <>
          {moduleId === 'hrms' ? <HrmsSidebar active={activeSlug} mini={mini} setMini={setMini} open={sideOpen} onClose={() => setSideOpen(false)} /> : <aside className={'side' + (sideOpen ? ' open' : '')}>
            <div className="side-head">
              <span className="side-badge"><Icon name={mod.icon} size={13} /> Module</span>
              <div className="side-name">{mod.name}</div>
              <div className="side-sub">{stats ? stats.map(s => s[0] + ' ' + s[1].toLowerCase()).join(' · ') : ' '}</div>
              {seen && (
                <div className="role-switch">
                  <span className="role-lbl">Viewing account</span>
                  <span className="u-txt"><span className="u-nm">{seen.name}</span><span className="cell-sub">{seen.role}</span></span>
                </div>
              )}
              {portal && !seen && (
                <div className="role-switch">
                  <span className="role-lbl">Signed in to {portal.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="u-txt" style={{ flex: 1, minWidth: 0 }}><span className="u-nm">{portal.at.user.name}</span><span className="cell-sub" style={{ overflowWrap: 'anywhere' }}>{portal.id}</span></span>{!portal.at.direct && !portal.at.main && <button className="btn sm" onClick={leavePortal}><Icon name="logout" size={13} /> Log out</button>}</div>
                </div>
              )}
              {portal?.at?.also?.length > 0 && !seen && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={[portal.at, ...portal.at.also].map(s => s.user.role).sort()} value={portal.at.user.role}
                    onChange={r => { signIns[moduleId].change(r); nav('/' + moduleId) }} />
                </div>
              )}
              {moduleId === 'sales' && !portal && !seen && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={heldSalesRoles()} value={salesRole}
                    onChange={r => { setSalesRole(r); setRoleTick(t => t + 1); nav('/sales') }} />
                </div>
              )}
              {moduleId === 'design' && !portal && !seen && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={heldDesignRoles()} value={designRole}
                    onChange={r => { setDesignRole(r); setRoleTick(t => t + 1); nav('/design') }} />
                </div>
              )}
              {moduleId === 'execution' && !portal && !seen && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={heldExecRoles()} value={execRole}
                    onChange={r => { setExecRole(r); setRoleTick(t => t + 1); nav('/execution') }} />
                </div>
              )}
            </div>
            <div className="side-nav">
              <div className="nav-sec">Sections</div>
              {navItems.map(label => {
                const s = slug(label)
                const active = activeSlug === s || (s === 'dashboard' && activeSlug === 'dashboard')
                return (
                  <button key={label} className={'nav-item' + (active ? ' active' : '')}
                    onClick={() => nav('/' + moduleId + (s === 'dashboard' ? '' : '/' + s))}>
                    <span className="ni-ic"><Icon name={navIcons[label] || 'grid'} size={19} /></span>
                    {label}
                  </button>
                )
              })}
            </div>
          </aside>}
          <div className={'backdrop' + (sideOpen ? ' on' : '')} onClick={() => setSideOpen(false)} />
        </>
      )}

      <main className="main">
        <header className="topbar">
          <button className="hamb" onClick={() => setSideOpen(o => !o)} aria-label="Menu">
            <Icon name="grid" size={20} />
          </button>
          {side && moduleId === 'hrms' && <button className="hs-toggle" onClick={() => setMini((v) => !v)} aria-label={mini ? 'Widen menu' : 'Narrow menu'}><HrmsIcon name={mini ? 'panelOpen' : 'panelClose'} /></button>}
          <Breadcrumb moduleId={moduleId} mod={mod} />
          <div className="top-sp" />
          <Search />
          <Bell />
          <div className="prof" onClick={() => setMenuOpen(o => !o)}>
            <span className="av">{initials(user)}</span>
            <span className="pmeta"><span className="pn">{user.name}</span><span className="pr">{roleLabel(user)}</span></span>
            <Icon name="chev" size={14} color="var(--faint)" />
            {menuOpen && (
              <div className="pmenu" onClick={e => e.stopPropagation()}>
                <div className="pmenu-head"><span className="av">{initials(user)}</span><div><div className="pn">{user.name}</div><div className="pr">{user.email}</div></div></div>
                <button className="pmenu-i" onClick={() => { setMenuOpen(false); nav(user.isSuperAdmin ? '/settings?tab=profile' : '/account') }}><Icon name="id" size={16} /> My Profile</button>
                {user.isSuperAdmin && <button className="pmenu-i" onClick={() => { setMenuOpen(false); nav('/settings') }}><Icon name="gear" size={16} /> Settings</button>}
                <div className="pmenu-sep" />
                {moduleId === 'hrms' && hrms && !hrms.direct && !hrms.main && <button className="pmenu-i" title={hrms.user.email} onClick={() => { setMenuOpen(false); leavePortal() }}><Icon name="logout" size={16} /> Log out of HRMS</button>}
                <button className="pmenu-i danger" onClick={doLogout}><Icon name="logout" size={16} /> Log out</button>
              </div>
            )}
          </div>
          {menuOpen && <div className="pmenu-back" onClick={() => setMenuOpen(false)} />}
        </header>
        {seen && side && (
          <div className="view-bar" role="status">
            <Icon name="eye" size={17} />
            <span className="view-who">Viewing the account of <b>{seen.name}</b>{[seen.employeeId, seen.role].filter(Boolean).map((x) => ` · ${x}`)}</span>
            <span className="tag t-amber">View only</span>
            <button className="btn sm" onClick={backToDepartment}><span style={{ transform: 'rotate(180deg)' }}><Icon name="chev" size={13} /></span> Back to Department Dashboard</button>
          </div>
        )}
        <div className={'content' + (framed ? ' has-login' : '')}>{setup ? <MdSetup id={moduleId} name={portal.name} email={user.email} missing={setup} /> : <Outlet />}</div>
      </main>
      <DialogHost />
      <Toaster />
    </div>
  )
}

function Breadcrumb({ moduleId, mod }) {
  const nav = useNavigate()
  if (!moduleId) return <div className="crumb"><Icon name="home" size={15} /> <b>Master CRM</b></div>
  return (
    <div className="crumb">
      <span style={{ cursor: 'pointer' }} onClick={() => nav('/')}>Master CRM</span>
      <span className="sep"><Icon name="chev" size={13} /></span>
      <b>{mod?.name}</b>
    </div>
  )
}
