import { useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { login, isAuthed, getUser, sessionEndedBy } from '../lib/auth.js'
import { MODULES, ORDER } from '../data.js'
import { SALES_ROLES, DESIGN_ROLES, EXEC_ROLES, setSalesRole, setDesignRole, setExecRole } from '../lib/role.js'

const FEATURES = [
  'Sales & Lead Pipeline', 'Design & Drafting',
  'Site Execution', 'Procurement & Vendors',
  'HR & Payroll', 'Enterprise Reports (ERM)',
]

// Optional: go straight to one role's workspace. The backend checks that the account holds the
// role and answers which dashboard to open.
const ANY_ROLE = 'My account role'
const LOGIN_ROLES = [...SALES_ROLES, ...DESIGN_ROLES, ...EXEC_ROLES, 'HR Admin', 'ERM', 'Purchase Manager', 'Accounts Manager']
// For people who hold several roles in one module: the chosen one is the one they work in.
const WORK_AS = [[SALES_ROLES, setSalesRole], [DESIGN_ROLES, setDesignRole], [EXEC_ROLES, setExecRole]]

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [role, setRole] = useState(ANY_ROLE)
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(() => sessionEndedBy() === 'expired' ? 'Your session has ended. Please log in again.' : '')
  // Where to go after login: the page asked for, else the landing page chosen in Settings, else their department.
  const dest = () => {
    if (loc.state?.from && loc.state.from !== '/') return loc.state.from
    const u = getUser(), chosen = u?.preferences?.landing
    const id = chosen ? ORDER.find((m) => MODULES[m].name === chosen) : u?.home
    return id ? `/${id}` : '/'
  }

  const policy = (what) => setMsg(`The ${what} has not been added to Master CRM yet. Please contact your CRM administrator.`)

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!u.trim() || !p) { setMsg('Enter your email or employee ID and your password.'); return }
    setMsg('')
    setBusy(true)
    const chosen = role === ANY_ROLE ? null : role
    try {
      const { home } = await login(u.trim(), p, { remember, role: chosen })
      WORK_AS.find(([roles]) => roles.includes(chosen))?.[1](chosen)
      nav(chosen && home ? `/${home}` : dest(), { replace: true })
    } catch (err) {
      setMsg(err.message || 'Could not log in. Please try again.')
      setBusy(false)
    }
  }

  if (isAuthed() && !busy) return <Navigate to={dest()} replace />

  return (
    <div className="nx">
      <div className="nx-wrap">
        {/* brand / showcase panel */}
        <section className="nx-brand">
          <div className="nx-brand-top">
            <span className="nx-logo"><img src="/favicon.png" alt="" width="24" height="24" /></span>
            <span className="nx-logo-name">Tesco <b>Master CRM</b></span>
          </div>

          <h1 className="nx-head">Run Every Department<br />From One CRM.</h1>
          <p className="nx-lede">Sales, Design, Execution, Procurement, HR and ERM — six portals unified into a single secure platform, from first lead to final handover.</p>

          {/* dashboard preview */}
          <div className="nx-preview">
            <div className="nx-pv-bar"><span /><span /><span /><em>Master CRM · Dashboard</em></div>
            <div className="nx-pv-body">
              <div className="nx-pv-stats">
                <div className="nx-pv-stat"><b>6</b><span>Modules</span></div>
                <div className="nx-pv-stat"><b>₹28.6 Cr</b><span>Pipeline</span></div>
                <div className="nx-pv-stat"><b>42</b><span>Projects</span></div>
              </div>
              <svg className="nx-pv-chart" viewBox="0 0 320 90" preserveAspectRatio="none">
                <polyline points="0,70 45,55 90,60 135,38 180,44 225,22 270,30 320,12" fill="none" stroke="#8b85ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points="0,80 45,72 90,74 135,60 180,64 225,50 270,55 320,42" fill="none" stroke="#43b02a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />
              </svg>
              <div className="nx-pv-bars">{[46, 68, 54, 80, 62, 90].map((h, i) => <i key={i} style={{ height: h + '%' }} />)}</div>
            </div>
          </div>

          <ul className="nx-feats">
            {FEATURES.map(f => (
              <li key={f}><Icon name="checkcircle" size={18} color="#4f46e5" /> {f}</li>
            ))}
          </ul>
        </section>

        {/* login card */}
        <section className="nx-card">
          <form onSubmit={submit}>
            <h2 className="nx-welcome">Welcome Back <span>👋</span></h2>
            <p className="nx-card-sub">Login to continue to your Master CRM workspace.</p>

            <label className="auth-l">Role</label>
            <div className="auth-inp nx-role">
              <select value={role} onChange={e => setRole(e.target.value)}>
                {[ANY_ROLE, ...LOGIN_ROLES].map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <Icon name="shield" size={17} />
            </div>

            <label className="auth-l">Email / Employee ID</label>
            <div className="auth-inp"><input value={u} onChange={e => setU(e.target.value)} placeholder="name@tescostructures.in" autoComplete="username" /><Icon name="org" size={17} /></div>

            <label className="auth-l">Password</label>
            <div className="auth-inp">
              <input type={show ? 'text' : 'password'} value={p} onChange={e => setP(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
              <button type="button" className="auth2-eye" onClick={() => setShow(s => !s)} tabIndex={-1} aria-label="Toggle password"><Icon name="eye" size={16} /></button>
            </div>

            <div className="auth-row">
              <label className="auth-check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember Me</label>
              <span className="link" onClick={() => setMsg('Password reset by email is not available. Please contact your CRM administrator.')}>Forgot Password?</span>
            </div>

            {msg && <div className="auth-msg" role="alert">{msg}</div>}

            <button className={'btn pri auth-btn' + (busy ? ' is-busy' : '')} type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Login to Dashboard'}
            </button>

            <div className="nx-privacy"><span className="link" onClick={() => policy('privacy policy')}>Privacy Policy</span></div>
          </form>
        </section>
      </div>

      <footer className="nx-foot">
        <span>© 2026 Tesco Master CRM · Tesco Structures LLP. All rights reserved.</span>
        <nav><span className="link" onClick={() => policy('privacy policy')}>Privacy Policy</span><span className="link" onClick={() => policy('terms of service')}>Terms of Service</span><span className="link" onClick={() => policy('security statement')}>Security</span></nav>
      </footer>
    </div>
  )
}
