import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { login, isAuthed, getUser, canOpen, sessionEndedBy } from '../lib/auth.js'
import { MODULES, ORDER } from '../data.js'
import { SALES_ROLES, DESIGN_ROLES, EXEC_ROLES, setSalesRole, setDesignRole, setExecRole } from '../lib/role.js'
import { signIns } from '../lib/department.js'
import { toast } from '../lib/toast.jsx'

const FEATURES = [
  'Sales & Lead Pipeline', 'Design & Drafting',
  'Site Execution', 'Procurement & Vendors',
  'HR & Payroll', 'Enterprise Reports (ERM)',
]

// Optional: go straight to the dashboard of one role. The backend checks that the login has it.
const ANY_ROLE = 'My account role'
const LOGIN_ROLES = ['Managing Director', ...SALES_ROLES, ...DESIGN_ROLES, ...EXEC_ROLES, 'HR Admin', 'ERM', 'Purchase Manager', 'Accounts Manager']
// For people who hold several roles in one module: the chosen one is the one they work in.
const WORK_AS = [[SALES_ROLES, (r) => { setSalesRole(r); signIns.sales.change(r) }], [DESIGN_ROLES, setDesignRole], [EXEC_ROLES, setExecRole]]

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [role, setRole] = useState(ANY_ROLE)
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!busy) return undefined
    const t = setTimeout(() => setSlow(true), 6000)
    return () => { clearTimeout(t); setSlow(false) }
  }, [busy])
  const [msg, setMsg] = useState(() => sessionEndedBy() === 'expired' ? 'Your session has ended. Please log in again.' : '')
  // Where to go after login: the page asked for if this person may open it, else the landing page
  // chosen in Settings, else the dashboard of their role, which the backend takes from their account.
  const dest = () => {
    const from = loc.state?.from, mod = from?.split('/')[1], u = getUser()
    if (from && from !== '/' && (!MODULES[mod] || canOpen(mod, u))) return from
    const chosen = u?.preferences?.landing
    const id = chosen ? ORDER.find((m) => MODULES[m].name === chosen) : u?.home
    return id ? `/${id}` : '/'
  }

  // Home goes first, so that Back leads there from the login page of a module.
  const enter = (to) => { nav('/', { replace: true }); if (to !== '/') nav(to) }

  const policy = (what) => setMsg(`The ${what} has not been added to Master CRM yet. Please contact your CRM administrator.`)

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!u.trim() || !p) { setMsg('Enter your email or employee ID and your password.'); return }
    setMsg('')
    setBusy(true)
    try {
      const chosen = role === ANY_ROLE ? undefined : role
      const { home, unchecked, other } = await login(u.trim(), p, { remember, role: chosen })
      WORK_AS.find(([roles]) => roles.includes(chosen))?.[1](chosen)
      enter(chosen && home ? `/${home}` : dest())
      if (other) toast(`This password does not open ${other.join(' and ')}. To work there, log out and log in with your ${other.join(' or ')} password.`, 'info')
      if (unchecked) toast(`${unchecked.join(' and ')} could not be checked just now. If you work there, please log out and log in again in 15 minutes.`, 'info')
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

          {/* what the CRM covers: site work, design and material delivery */}
          <div className="nx-art">
            <img src="/login/site.svg" width="400" height="270" alt="Steel building being put up on site with a crane" />
            <img src="/login/design.svg" width="220" height="131" alt="Drawing of a steel frame" />
            <img src="/login/delivery.svg" width="220" height="131" alt="Truck delivering steel sections" />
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
            <p className="nx-card-sub">Login with the email and password of your Tesco portal.</p>

            <label className="auth-l" htmlFor="login-role">Role</label>
            <div className="auth-inp nx-role">
              <select id="login-role" value={role} onChange={e => setRole(e.target.value)}>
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
              <span className="link" onClick={() => setMsg('Master CRM uses the password of your own Tesco portal. Reset it there or ask your department head, and then log in here with the new password.')}>Forgot Password?</span>
            </div>

            {msg && <div className="auth-msg" role="alert">{msg}</div>}
            {slow && <div className="nx-slow" role="status">Checking your login. A portal that has not been used for a while can take up to a minute to start.</div>}

            <button className={'btn pri auth-btn' + (busy ? ' is-busy' : '')} type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Login to Dashboard'}
            </button>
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
