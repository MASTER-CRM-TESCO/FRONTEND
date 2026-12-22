import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useParams, useLocation } from 'react-router-dom'
import Icon, { Logo } from '../lib/icons.jsx'
import { MODULES, ORDER, navIcons, slug } from '../data.js'
import { logout } from '../lib/auth.js'
import { Toaster } from '../lib/toast.jsx'
import { Dropdown } from '../lib/ui.jsx'
import { SALES_ROLES, SALES_MENUS, getSalesRole, setSalesRole, DESIGN_ROLES, DESIGN_MENUS, getDesignRole, setDesignRole, EXEC_ROLES, EXEC_MENUS, getExecRole, setExecRole } from '../lib/role.js'

export default function Layout() {
  const nav = useNavigate()
  const { moduleId } = useParams()
  const loc = useLocation()
  useEffect(() => { document.documentElement.setAttribute('data-theme', 'light') }, [])
  const [sideOpen, setSideOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [salesRole, setRole] = useState(getSalesRole())
  const [designRole, setDRole] = useState(getDesignRole())
  const [execRole, setERole] = useState(getExecRole())
  const mod = moduleId && MODULES[moduleId]
  const navItems = (moduleId === 'sales')
    ? mod.nav.filter(n => SALES_MENUS[salesRole].includes(n))
    : (moduleId === 'design')
      ? mod.nav.filter(n => DESIGN_MENUS[designRole].includes(n))
      : (moduleId === 'execution')
        ? mod.nav.filter(n => EXEC_MENUS[execRole].includes(n))
        : (mod ? mod.nav : [])

  function doLogout() { logout(); nav('/login', { replace: true }) }

  // set accent to active module
  useEffect(() => {
    const r = document.documentElement
    if (mod) { r.style.setProperty('--acc', mod.accent); r.style.setProperty('--acc-soft', mod.soft) }
    else { r.style.setProperty('--acc', '#4f46e5'); r.style.setProperty('--acc-soft', '#ecebfb') }
  }, [mod])

  useEffect(() => { setSideOpen(false) }, [loc.pathname])

  const activeSlug = loc.pathname.split('/')[2] || 'dashboard'

  return (
    <div className="shell">
      <nav className="rail">
        <div className="rail-logo" onClick={() => nav('/')}><img src="/favicon.png" alt="Tesco" width="30" height="30" /></div>
        <button className={'ritem' + (!moduleId ? ' on' : '')} onClick={() => nav('/')}>
          <Icon name="home" size={22} /><span>Home</span>
        </button>
        {ORDER.map(id => (
          <button key={id} className={'ritem' + (moduleId === id ? ' on' : '')} onClick={() => nav('/' + id)}>
            <Icon name={MODULES[id].icon} size={22} /><span>{MODULES[id].short}</span>
          </button>
        ))}
        <div className="rail-sp" />
        <button className={'ritem' + (loc.pathname === '/settings' ? ' on' : '')} onClick={() => nav('/settings')}><Icon name="gear" size={22} /><span>Settings</span></button>
        <div className="av" title="Vimal R">VR</div>
      </nav>

      {mod && (
        <>
          <aside className={'side' + (sideOpen ? ' open' : '')}>
            <div className="side-head">
              <span className="side-badge"><Icon name={mod.icon} size={13} /> Module</span>
              <div className="side-name">{mod.name}</div>
              <div className="side-sub">{mod.stats.map(s => s[0] + ' ' + s[1].toLowerCase()).join(' · ')}</div>
              {moduleId === 'sales' && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={SALES_ROLES} value={salesRole}
                    onChange={r => { setSalesRole(r); setRole(r); nav('/sales') }} />
                </div>
              )}
              {moduleId === 'design' && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={DESIGN_ROLES} value={designRole}
                    onChange={r => { setDesignRole(r); setDRole(r); nav('/design') }} />
                </div>
              )}
              {moduleId === 'execution' && (
                <div className="role-switch">
                  <span className="role-lbl">Role</span>
                  <Dropdown className="role-sel" options={EXEC_ROLES} value={execRole}
                    onChange={r => { setExecRole(r); setERole(r); nav('/execution') }} />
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
          </aside>
          <div className={'backdrop' + (sideOpen ? ' on' : '')} onClick={() => setSideOpen(false)} />
        </>
      )}

      <main className="main">
        <header className="topbar">
          <button className="hamb" onClick={() => setSideOpen(o => !o)} aria-label="Menu">
            <Icon name="grid" size={20} />
          </button>
          <Breadcrumb moduleId={moduleId} mod={mod} />
          <div className="top-sp" />
          <div className="search">
            <Icon name="search" size={17} />
            <input placeholder="Search across all modules…" />
          </div>
          <button className="tbtn" title="Notifications"><Icon name="bell" size={19} /><i className="dot" /></button>
          <div className="prof" onClick={() => setMenuOpen(o => !o)}>
            <span className="av">VR</span>
            <span className="pmeta"><span className="pn">Vimal R</span><span className="pr">Managing Director</span></span>
            <Icon name="chev" size={14} color="var(--faint)" />
            {menuOpen && (
              <div className="pmenu" onClick={e => e.stopPropagation()}>
                <div className="pmenu-head"><span className="av">VR</span><div><div className="pn">Vimal R</div><div className="pr">vimal@tescostructures.com</div></div></div>
                <button className="pmenu-i" onClick={() => { setMenuOpen(false); nav('/settings') }}><Icon name="id" size={16} /> My Profile</button>
                <button className="pmenu-i" onClick={() => { setMenuOpen(false); nav('/settings') }}><Icon name="gear" size={16} /> Settings</button>
                <div className="pmenu-sep" />
                <button className="pmenu-i danger" onClick={doLogout}><Icon name="logout" size={16} /> Log out</button>
              </div>
            )}
          </div>
          {menuOpen && <div className="pmenu-back" onClick={() => setMenuOpen(false)} />}
        </header>
        <div className="content"><Outlet /></div>
      </main>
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
