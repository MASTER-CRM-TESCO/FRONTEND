// The sign-in of a connected department portal, shown in place of the module until someone has
// signed in there. The original portal checks the login; Master CRM does not keep the password.
import { useState, useEffect, useRef } from 'react'
import Icon from '../lib/icons.jsx'
import { DEPARTMENTS, signIns, needsSignIn } from '../lib/department.js'
import { formDialog } from '../lib/dialog.jsx'
import { refreshLive } from '../live/useLive.js'
import { getUser } from '../lib/auth.js'
import { toast } from '../lib/toast.jsx'
import Opening from './Opening.jsx'

// The role this person has in Master CRM is chosen first.
const roleFor = (id) => DEPARTMENTS[id].roles?.find((r) => getUser()?.access.some((a) => a.role === r)) || DEPARTMENTS[id].roles?.[0]

export default function PortalLogin({ id }) {
  return signIns[id].direct() ? <Opening portal={signIns[id]} name={DEPARTMENTS[id].name} /> : <SignIn id={id} />
}

function SignIn({ id }) {
  const { name, roles, login } = DEPARTMENTS[id], alive = useRef(true)
  const [v, setV] = useState({ role: roleFor(id), userId: '', password: '', remember: false }), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [slow, setSlow] = useState(false)
  const [error, setError] = useState(() => (signIns[id].endedBy() === 'expired' ? `Your ${name} session has ended. Please sign in again.` : ''))
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!v.userId.trim() || !v.password) { setError('Enter your login and password.'); return }
    setError(''); setBusy(true)
    const t = setTimeout(() => setSlow(true), 6000)
    try { await signIns[id].login({ userId: v.userId.trim(), password: v.password, role: v.role }, v.remember); refreshLive() } catch (x) { if (alive.current) { setError(x.message || 'Could not sign in. Please try again.'); setV((s) => ({ ...s, password: '' })) } }
    clearTimeout(t)
    if (alive.current) { setBusy(false); setSlow(false) }
  }
  return (
    <div style={{ maxWidth: 440, margin: '6vh auto 0' }}>
      <form className="form-card" onSubmit={submit} noValidate>
        <div className="form-sec-title"><span className="fs-ic"><Icon name="lock" size={15} /></span>Sign in to {name}</div>
        <p className="page-sub" style={{ marginBottom: 16 }}>Use the login you already have in the {name}. Your work here is saved in its records, so both always show the same.</p>
        <div style={{ display: 'grid', gap: 14 }}>
          {roles && <div className="field"><label htmlFor="portal-role">Role</label><select id="portal-role" style={{ width: '100%', height: 46, padding: '0 14px', border: '1px solid var(--line)', borderRadius: 10, background: 'var(--card)' }} value={v.role} onChange={set('role')}>{roles.map((r) => <option key={r}>{r}</option>)}</select></div>}
          <div className="field"><label htmlFor="portal-user">{login}</label><input id="portal-user" name={`${id}-user`} autoComplete={`section-${id} username`} autoCapitalize="none" spellCheck={false} value={v.userId} onChange={set('userId')} /></div>
          <div className="field"><label htmlFor="portal-password" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Password</span><button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></label><input id="portal-password" name={`${id}-password`} type={show ? 'text' : 'password'} autoComplete={`section-${id} current-password`} value={v.password} onChange={set('password')} /></div>
          <label className="chk"><input type="checkbox" checked={v.remember} onChange={set('remember')} /> <span>Remember me on this computer</span></label>
          {error && <div role="alert" className="review-note" style={{ color: '#e11d48', fontWeight: 600 }}><Icon name="alert" size={16} color="#e11d48" /> {error}</div>}
          <button className="btn pri" type="submit" disabled={busy} style={{ justifyContent: 'center' }}>{busy ? 'Signing in…' : 'Sign in'}</button>
          {slow && <p role="status" className="page-sub">The {name} server is starting up. This can take up to a minute.</p>}
          <p className="page-sub">Forgot your password? Reset it in the {name}, or ask your department head.</p>
        </div>
      </form>
    </div>
  )
}

// Orders reach Execution through the Sales Portal, which has logins of its own.
const signInToSalesPortal = () => formDialog({
  title: 'Sign in to Sales Portal', submitLabel: 'Sign in', message: 'Use the login you already have in the Sales Portal.', values: { role: roleFor('handover') },
  fields: [{ k: 'role', label: 'Role', type: 'select', options: DEPARTMENTS.handover.roles, required: true }, { k: 'userId', label: DEPARTMENTS.handover.login, required: true }, { k: 'password', label: 'Password', type: 'password', required: true }],
  onSubmit: async (v) => { await signIns.handover.login(v); refreshLive(); toast('Signed in to Sales Portal') },
})
export function HandoverSignIn() {
  signIns.handover.use() // hides itself after signing in
  if (!needsSignIn('handover') || signIns.handover.direct()) return null
  return (
    <div className="review-note" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
      <span>Orders are sent to Execution, Procurement and Design through the Sales Portal. Sign in to it to send them and to see their status.</span><button type="button" className="btn sm" onClick={signInToSalesPortal}>Sign in to Sales Portal</button>
    </div>
  )
}
