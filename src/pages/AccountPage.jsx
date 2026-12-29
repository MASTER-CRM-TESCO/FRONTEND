import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'
import { useUser, refreshUser, initials, roleLabel } from '../lib/auth.js'
import ChangePassword from '../components/ChangePassword.jsx'

export default function AccountPage() {
  const user = useUser()
  const [f, setF] = useState({ name: user.name || '', desig: user.designation || '', phone: user.phone || '' })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  const saveProfile = async () => {
    if (!f.name.trim()) return toast('Full name is required', 'error')
    setBusy(true)
    try { await api.patch('/auth/profile', { name: f.name.trim(), phone: f.phone.trim(), designation: f.desig.trim() }); await refreshUser(); toast('Profile saved') }
    catch (e) { toast(e.message || 'Could not save profile', 'error') }
    setBusy(false)
  }
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">My Account</div></div>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--acc-soft)', color: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 19 }}>{initials(user)}</span>
          <div><div style={{ fontSize: 18, fontWeight: 800 }}>{user.name}</div><div className="page-sub">{user.email} · {roleLabel(user)}</div></div>
        </div>
      </div>

      {user.via ? (
        <div className="panel">
          <div className="panel-head"><div className="panel-title">Your Login</div></div>
          <div className="panel-body">
            <div className="page-sub">You sign in with your existing {user.viaName} login. Your name, email and password are changed there, and apply here from your next login.</div>
          </div>
        </div>
      ) : <>
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head"><div className="panel-title">Profile Details</div></div>
        <div className="panel-body">
          <div className="acct-grid">
            <div className="field"><label>Full Name<span className="req">*</span></label><input value={f.name} onChange={e => set('name', e.target.value)} /></div>
            <div className="field"><label>Designation</label><input value={f.desig} onChange={e => set('desig', e.target.value)} /></div>
            <div className="field"><label>Phone</label><input value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="Phone number" /></div>
            <div className="field"><label>Email</label><input value={user.email} disabled style={{ background: 'var(--soft)' }} /></div>
          </div>
          <div className="page-sub" style={{ margin: '4px 0 16px' }}>Your email and role can't be changed here.</div>
          <button className="btn pri" onClick={saveProfile} disabled={busy}><Icon name="doc" size={14} color="#fff" /> {busy ? 'Saving…' : 'Save Profile'}</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><div className="panel-title">Change Password</div></div>
        <div className="panel-body" style={{ maxWidth: 520 }}>
          <ChangePassword />
        </div>
      </div>
      </>}
    </>
  )
}
