// The existing ERM login screen. People use the Employee ID and password they already have; the
// original ERM checks them. ErmGate shows this until someone has signed in.
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import '../../styles/erm.css'
import '../../styles/erm-login.css'
import Icon from '../../lib/icons.jsx'
import Opening from '../../components/Opening.jsx'
import { ermLogin, useErmSession, ermEndedBy, refreshErm, ermPortal } from '../../lib/ermAuth.js'

const Eye = ({ off }) => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M3 3l18 18" />}</svg>
const dots = () => Array.from({ length: 18 }, () => ({ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 6}s`, animationDuration: `${4 + Math.random() * 4}s`, width: 3 + Math.random() * 4, height: 3 + Math.random() * 4, opacity: 0.15 + Math.random() * 0.3 }))
const note = { borderRadius: 10, padding: '10px 12px', fontSize: 13, lineHeight: 1.5 }

export function ErmLogin() {
  const nav = useNavigate(), alive = useRef(true)
  const [id, setId] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [remember, setRemember] = useState(false), [busy, setBusy] = useState(false), [slow, setSlow] = useState(false), [forgot, setForgot] = useState(false)
  const [error, setError] = useState(() => (ermEndedBy() === 'expired' ? 'Your ERM session has ended. Please sign in again.' : '')), [particles] = useState(dots)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const off = busy || !id.trim() || !pw
  const submit = async (e) => {
    e.preventDefault()
    if (off) return
    setError(''); setForgot(false); setBusy(true)
    const t = setTimeout(() => setSlow(true), 6000)
    try { await ermLogin(id.trim(), pw, remember); nav('/erm', { replace: true }) } catch (x) { if (alive.current) { setError(x.message || 'Could not sign in. Please try again.'); setPw('') } }
    clearTimeout(t)
    if (alive.current) { setBusy(false); setSlow(false) }
  }
  return (
    <div className="erm-login"><div className="auth-page">
      <div className="auth-bg"><div className="auth-bg-glow glow-1" /><div className="auth-bg-glow glow-2" /><div className="auth-bg-grid" />{particles.map((s, i) => <div key={i} className="auth-particle" style={s} />)}</div>
      <div className="auth-center"><div className="auth-card auth-card-enter">
        <div className="auth-logo"><img src="/erm-logo.svg" alt="TESCO ERM Logo" style={{ height: 64 }} /></div>
        <h1 className="auth-title">Sign In to your Account</h1>
        <p className="auth-subtitle">Enter your credentials to log in</p>
        <form className="auth-form" onSubmit={submit}>
          {error && <div role="alert" style={{ ...note, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B' }}>{error}</div>}
          {forgot && <div role="status" style={{ ...note, background: '#F1F9EE', border: '1px solid #CDE8C0', color: '#2F6B1E' }}>For your security, passwords can only be reset by HR. Please contact HR and they will help you regain access to your Tesco ERM account.</div>}
          <div className="auth-input-wrap"><span className="auth-input-icon"><Icon name="id" size={17} /></span><input className="auth-input" name="erm-user" aria-label="ERM Employee ID" placeholder="Employee ID or email" autoComplete="section-erm username" autoCapitalize="none" spellCheck={false} value={id} onChange={(e) => setId(e.target.value)} /></div>
          <div className="auth-input-wrap"><span className="auth-input-icon"><Icon name="lock" size={17} /></span><input className="auth-input" name="erm-password" aria-label="ERM password" type={show ? 'text' : 'password'} placeholder="Enter password" autoComplete="section-erm current-password" value={pw} onChange={(e) => setPw(e.target.value)} /><button type="button" className="auth-eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((v) => !v)}><Eye off={!show} /></button></div>
          <div className="auth-row"><label className="auth-remember"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> <span>Remember me</span></label><button type="button" className="auth-link" onClick={() => { setError(''); setForgot(true) }}>Forgot Password?</button></div>
          <button type="submit" className="auth-btn" disabled={off} style={off ? { background: '#94A3B8', boxShadow: 'none', cursor: 'not-allowed', opacity: 0.85 } : undefined}>{busy ? 'Signing in…' : 'Log In'}</button>
          {slow && <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 12.5, color: '#64748b' }}>The ERM server is starting up. This can take up to a minute.</p>}
        </form>
      </div></div>
      <footer className="auth-footer"><span>© {new Date().getFullYear()} Tesco Structures LLP</span></footer>
    </div></div>
  )
}

// The page inside is rebuilt for every sign-in, so no figures of a previous person remain.
export function ErmGate({ children }) {
  const s = useErmSession(), token = s?.token
  useEffect(() => { if (token) refreshErm() }, [token])
  return s ? <div className="erm-scope" key={token}>{children}</div> : ermPortal.direct() ? <Opening portal={ermPortal} name="ERM" /> : <ErmLogin />
}
