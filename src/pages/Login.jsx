import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { login } from '../lib/auth.js'

const FEATURES = [
  ['layers', 'Six portals, one workspace', 'Sales, Design, Execution, HRMS, ERM and Procurement unified under a single login.'],
  ['shield', 'Role-based access', 'Coordinators, Managers and Heads each see exactly what they need — nothing more.'],
  ['trend', 'Live pipeline & reporting', '₹28.6 Cr in pipeline tracked across every stage, in real time.'],
]

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [u, setU] = useState('vimal')
  const [p, setP] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const dest = loc.state?.from || '/'

  function submit(e) {
    e.preventDefault()
    setBusy(true)
    setTimeout(() => { login(); nav(dest, { replace: true }) }, 450)
  }

  return (
    <div className="auth2">
      {/* brand panel */}
      <aside className="auth2-brand">
        <div className="auth2-brand-top">
          <div className="auth2-mark"><img src="/favicon.png" alt="Tesco Structures" width="28" height="28" /></div>
        </div>

        <div className="auth2-hero">
          <h2>The command center for<br />every Tesco department.</h2>
          <p>One secure platform connecting sales, design, execution, people and procurement — from first lead to final handover.</p>

          <ul className="auth2-feats">
            {FEATURES.map(([ic, t, d]) => (
              <li key={t}>
                <span className="auth2-feat-ic"><Icon name={ic} size={18} color="#fff" /></span>
                <div><b>{t}</b><span>{d}</span></div>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth2-brand-foot">
          <div className="auth2-stat"><b>6</b><span>Modules</span></div>
          <div className="auth2-stat"><b>₹28.6 Cr</b><span>Pipeline</span></div>
          <div className="auth2-stat"><b>38%</b><span>Win rate</span></div>
        </div>
      </aside>

      {/* form panel */}
      <main className="auth2-main">
        <form className="auth2-card" onSubmit={submit}>
          <div className="auth2-lockup">
            <span className="auth2-lockup-tile"><img src="/favicon.png" alt="" width="26" height="26" /></span>
            <span className="auth2-lockup-name">Tesco <b>Structures</b><em>Master CRM</em></span>
          </div>
          <h1>Welcome back</h1>
          <p className="auth2-sub">Sign in to your Tesco Master CRM workspace</p>

          <label className="auth-l">Username or Email</label>
          <div className="auth-inp"><Icon name="id" size={17} /><input value={u} onChange={e => setU(e.target.value)} placeholder="name@tescostructures.in" autoComplete="username" /></div>

          <label className="auth-l">Password</label>
          <div className="auth-inp">
            <Icon name="lock" size={17} />
            <input type={show ? 'text' : 'password'} value={p} onChange={e => setP(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
            <button type="button" className="auth2-eye" onClick={() => setShow(s => !s)} tabIndex={-1} aria-label="Toggle password"><Icon name={show ? 'eye' : 'eye'} size={16} /></button>
          </div>

          <div className="auth-row">
            <label className="auth-check"><input type="checkbox" defaultChecked /> Remember me</label>
            <span className="link">Forgot password?</span>
          </div>

          <button className={'btn pri auth-btn' + (busy ? ' is-busy' : '')} type="submit" disabled={busy}>
            {busy ? 'Signing in…' : <>Sign in <Icon name="chev" size={16} color="#fff" /></>}
          </button>

          <div className="auth2-divider"><span>Secure enterprise access</span></div>
          <div className="auth2-foot">
            <Icon name="shield" size={14} /> Protected by Tesco Structures LLP · 256-bit encrypted
          </div>
        </form>
      </main>
    </div>
  )
}
