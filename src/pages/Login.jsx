import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { login } from '../lib/auth.js'
import { setSalesRole, SALES_ROLES } from '../lib/role.js'

const FEATURES = [
  'Sales & Lead Pipeline', 'Design & Drafting',
  'Site Execution', 'Procurement & Vendors',
  'HR & Payroll', 'Enterprise Reports (ERM)',
]

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [role, setRole] = useState('Sales Coordinator')
  const [u, setU] = useState('tescosalescrm@gmail.com')
  const [p, setP] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const dest = loc.state?.from || '/'

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setSalesRole(role)
    setTimeout(() => { login(); nav(dest, { replace: true }) }, 450)
  }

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
                {SALES_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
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
              <label className="auth-check"><input type="checkbox" defaultChecked /> Remember Me</label>
              <span className="link">Forgot Password?</span>
            </div>

            <button className={'btn pri auth-btn' + (busy ? ' is-busy' : '')} type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Login to Dashboard'}
            </button>

            <div className="nx-privacy"><span className="link">Privacy Policy</span></div>
          </form>
        </section>
      </div>

      <footer className="nx-foot">
        <span>© 2026 Tesco Master CRM · Tesco Structures LLP. All rights reserved.</span>
        <nav><span className="link">Privacy Policy</span><span className="link">Terms of Service</span><span className="link">Security</span></nav>
      </footer>
    </div>
  )
}
