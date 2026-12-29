// The existing HRMS login screen. HR uses the email and password they already have; the original
// HRMS checks them, and sends the code when a password was forgotten. HrmsGate shows this until
// someone has signed in.
import { useState, useEffect, useRef } from 'react'
import '../../styles/hrms-login.css'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { toast } from '../../lib/toast.jsx'
import Opening from '../../components/Opening.jsx'
import { hrmsLogin, useHrmsSession, hrmsEndedBy, hrmsPortal } from '../../lib/hrmsAuth.js'

const LENGTH = 6, VALID = 600, COOLDOWN = 55
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const masked = (e) => { const [a, d] = e.split('@'); return a.length <= 2 ? `${a[0]}***@${d}` : `${a.slice(0, 2)}${'*'.repeat(Math.max(1, a.length - 4))}${a.slice(-2)}@${d}` }
const Eye = ({ off }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M3 3l18 18" />}</svg>

const Header = ({ title, sub, children }) => <div className="login-header"><img src="/hrms-logo.png" alt="TESCO Structures" />{children}<h1 className="login-title">{title}</h1><p className="login-subtitle">{sub}</p></div>
const Email = ({ value, onChange }) => <div className="ne-field"><label className="ne-label" htmlFor="hrms-email">Email Address</label><div className="ne-input-wrap"><span className="ne-input-icon"><Icon name="mail" size={18} /></span><input id="hrms-email" name="hrms-email" type="email" className="ne-input" placeholder="name@company.com" autoComplete="section-hrms username" value={value} onChange={(e) => onChange(e.target.value)} /></div></div>
function Password({ value, onChange, label = 'Password', placeholder = '••••••••', isNew, action }) {
  const [show, setShow] = useState(false)
  return <div className="ne-field"><div className="login-row"><label className="ne-label" htmlFor="hrms-password">{label}</label>{action}</div><div className="ne-input-wrap"><span className="ne-input-icon"><Icon name="lock" size={18} /></span><input id="hrms-password" name="hrms-password" type={show ? 'text' : 'password'} className="ne-input" placeholder={placeholder} autoComplete={`section-hrms ${isNew ? 'new' : 'current'}-password`} value={value} onChange={(e) => onChange(e.target.value)} /><button type="button" className="pass-toggle-btn" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}><Eye off={show} /></button></div></div>
}

export function HrmsLogin() {
  const alive = useRef(true), boxes = useRef([])
  const [mode, setMode] = useState('signin') // signin | forgot | otp | reset | success
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [digits, setDigits] = useState(Array(LENGTH).fill('')), [token, setToken] = useState('')
  const [sentAt, setSentAt] = useState(0), [now, setNow] = useState(0)
  const [busy, setBusy] = useState(false), [slow, setSlow] = useState(false), [error, setError] = useState(() => (hrmsEndedBy() === 'expired' ? 'Your HRMS session has ended. Please sign in again.' : ''))
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => { if (mode !== 'otp') return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [mode])
  const passed = Math.max(0, Math.floor((now - sentAt) / 1000)), valid = Math.max(0, VALID - passed), wait = Math.max(0, COOLDOWN - passed)
  const show = (m) => { setError(''); setMode(m) }
  // Runs one step against the original HRMS; its refusal is shown on the card.
  const run = async (fn) => {
    setError(''); setBusy(true)
    const t = setTimeout(() => setSlow(true), 6000)
    try { await fn() } catch (e) { if (alive.current) setError(e.message || 'Something went wrong. Please try again.') }
    clearTimeout(t)
    if (alive.current) { setBusy(false); setSlow(false) }
  }
  const send = async () => {
    await api.post('/hrms/forgot/send', { email: email.trim() })
    setDigits(Array(LENGTH).fill('')); setSentAt(Date.now()); setNow(Date.now()); setMode('otp')
  }
  const submit = (e) => {
    e.preventDefault()
    if (busy) return
    if (['signin', 'forgot'].includes(mode) && !isEmail(email)) { setError('Please enter a valid email address.'); return }
    if (mode === 'signin') { if (!pw) setError('Please enter your password.'); else run(async () => { try { await hrmsLogin(email.trim(), pw) } catch (x) { setPw(''); throw x } }) }
    if (mode === 'forgot') run(send)
    if (mode === 'otp') { if (valid <= 0) setError('OTP expired. Please resend and try again.'); else run(async () => { setToken((await api.post('/hrms/forgot/verify', { email: email.trim(), otp: digits.join('') })).data.resetToken); setPw(''); setMode('reset') }) }
    if (mode === 'reset') { if (pw.length < 6) setError('Password must be at least 6 characters.'); else run(async () => { await api.post('/hrms/forgot/reset', { resetToken: token, password: pw }); setPw(''); setToken(''); setMode('success') }) }
  }
  const type = (v, i) => {
    const typed = v.replace(/\D/g, '').slice(0, LENGTH - i).split('')
    setDigits((d) => d.map((x, j) => (typed.length ? typed[j - i] ?? x : j === i ? '' : x)))
    if (typed.length) boxes.current[Math.min(i + typed.length, LENGTH - 1)]?.focus()
  }
  const back = (e, i) => { if (e.key === 'Backspace' && !digits[i] && i > 0) { setDigits((d) => d.map((x, j) => (j === i - 1 ? '' : x))); boxes.current[i - 1]?.focus() } }
  const grey = mode === 'signin' ? !email.trim() || !pw : mode === 'otp' ? digits.some((d) => !d) || valid <= 0 : false
  const button = (l, doing) => <><button type="submit" className="ne-btn-primary" disabled={busy || grey} style={busy || grey ? { background: '#94A3B8', cursor: 'not-allowed', opacity: .85 } : undefined}>{busy ? doing : l}</button>{slow && <p role="status" className="login-slow">The HRMS server is starting up. This can take up to a minute.</p>}</>
  const problem = error && <div className="login-error" role="alert">{error}</div>
  const link = (l, to) => <button type="button" className="text-btn-with-icon" onClick={() => show(to)}><span style={{ display: 'flex', transform: 'scaleX(-1)' }}><Icon name="chev" size={16} /></span> {l}</button>
  return (
    <div className="hrms-login"><div className="login-card">
      {mode === 'signin' && <>
        <Header title="Welcome Back" sub="Sign in to your HRM dashboard" />
        <form className="login-form" noValidate onSubmit={submit}><Email value={email} onChange={setEmail} /><Password value={pw} onChange={setPw} action={<button type="button" className="login-forgot" onClick={() => show('forgot')}>Forgot?</button>} />{problem}{button('Sign In', 'Signing in…')}</form>
        <div className="login-footer">Need access? Contact your administrator.</div>
      </>}
      {mode === 'forgot' && <>
        <Header title="Forgot Password" sub="Enter your email to receive a reset code" />
        <form className="login-form" noValidate onSubmit={submit}><Email value={email} onChange={setEmail} />{problem}{button('Send Reset Code', 'Sending…')}</form>
        <div className="login-footer">{link('Back to Sign In', 'signin')}</div>
      </>}
      {mode === 'otp' && <>
        <Header title="Enter OTP" sub={`Sent to ${masked(email.trim())}`}><div className="login-badge"><Icon name="shield" size={26} color="#4CAA17" /></div></Header>
        <form className="login-form" noValidate onSubmit={submit}>
          <div className="login-otp">{digits.map((d, i) => <input key={i} ref={(el) => { boxes.current[i] = el }} aria-label={`Digit ${i + 1}`} type="text" inputMode="numeric" autoComplete={i ? 'off' : 'one-time-code'} autoFocus={!i} className={d ? 'on' : ''} value={d} onChange={(e) => type(d && e.target.value.length === 2 ? e.target.value.replace(d, '') : e.target.value, i)} onKeyDown={(e) => back(e, i)} />)}</div>
          <p className="login-slow">OTP valid for <b style={{ color: '#4CAA17' }}>{clock(valid)}</b></p>{problem}{button('Verify OTP', 'Verifying…')}
        </form>
        <div className="login-footer" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="text-btn-with-icon" disabled={wait > 0 || busy} style={{ opacity: wait > 0 ? .55 : 1 }} onClick={() => run(async () => { await send(); boxes.current[0]?.focus(); toast('A new OTP was sent') })}><Icon name="refresh" size={14} /> {wait > 0 ? `Resend OTP (${clock(wait)})` : 'Resend OTP'}</button>{link('Change email', 'forgot')}
        </div>
      </>}
      {mode === 'reset' && <><Header title="Reset Password" sub="Set a new password for your account" /><form className="login-form" noValidate onSubmit={submit}><Password isNew label="New Password" placeholder="At least 6 characters" value={pw} onChange={setPw} />{problem}{button('Update Password', 'Updating…')}</form></>}
      {mode === 'success' && <div className="login-header" style={{ margin: 0 }}><div className="login-badge big"><Icon name="checkcircle" size={44} color="#4CAA17" /></div><h2 className="login-title">Password Updated</h2><p className="login-subtitle">Your password was reset successfully. Sign in with your new password to continue.</p><button type="button" className="ne-btn-primary" style={{ marginTop: 24 }} onClick={() => show('signin')}>Back to Sign In</button></div>}
    </div></div>
  )
}

// The page inside is rebuilt for every sign-in, so no figures of a previous account remain.
export function HrmsGate({ children }) {
  const s = useHrmsSession()
  return s ? <div key={s.token} style={{ display: 'contents' }}>{children}</div> : hrmsPortal.direct() ? <Opening portal={hrmsPortal} name="HRMS" /> : <HrmsLogin />
}
