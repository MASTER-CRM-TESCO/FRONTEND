import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

export default function AccountPage({ name = 'Vimal', role = 'Execution Head', email = 'tescostructures@gmail.com' }) {
  const [f, setF] = useState({ name, desig: role, phone: '', email })
  const [pw, setPw] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  const saveProfile = async () => {
    if (!f.name.trim()) return toast('Full name is required', 'error')
    setBusy(true)
    try { await api.patch('/auth/profile', { name: f.name.trim(), phone: f.phone.trim(), designation: f.desig.trim() }); toast('Profile saved') }
    catch (e) { toast(e.message || 'Could not save profile', 'error') }
    setBusy(false)
  }
  const changePassword = async () => {
    if (!pw.cur) return toast('Enter your current password', 'error')
    if ((pw.nw || '').length < 8) return toast('Password must be at least 8 characters', 'error')
    setBusy(true)
    try { await api.post('/auth/change-password', { currentPassword: pw.cur, newPassword: pw.nw }); toast('Password updated'); setPw({}) }
    catch (e) { toast(e.message || 'Could not update password', 'error') }
    setBusy(false)
  }
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">My Account</div></div>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--acc-soft)', color: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 19 }}>{initials(f.name)}</span>
          <div><div style={{ fontSize: 18, fontWeight: 800 }}>{f.name}</div><div className="page-sub">@{f.email} · {f.desig}</div></div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head"><div className="panel-title">Profile Details</div></div>
        <div className="panel-body">
          <div className="acct-grid">
            <div className="field"><label>Full Name<span className="req">*</span></label><input value={f.name} onChange={e => set('name', e.target.value)} /></div>
            <div className="field"><label>Designation</label><input value={f.desig} onChange={e => set('desig', e.target.value)} /></div>
            <div className="field"><label>Phone</label><input value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="Phone number" /></div>
            <div className="field"><label>Email</label><input value={f.email} onChange={e => set('email', e.target.value)} /></div>
          </div>
          <div className="page-sub" style={{ margin: '4px 0 16px' }}>Your username and role can't be changed here.</div>
          <button className="btn pri" onClick={saveProfile} disabled={busy}><Icon name="doc" size={14} color="#fff" /> {busy ? 'Saving…' : 'Save Profile'}</button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><div className="panel-title">Change Password</div></div>
        <div className="panel-body" style={{ maxWidth: 520 }}>
          <div className="field" style={{ marginBottom: 14 }}><label>Current Password</label><input type="password" value={pw.cur || ''} onChange={e => setPw(s => ({ ...s, cur: e.target.value }))} /></div>
          <div className="field" style={{ marginBottom: 6 }}><label>New Password</label><input type="password" value={pw.nw || ''} onChange={e => setPw(s => ({ ...s, nw: e.target.value }))} /></div>
          <div className="page-sub" style={{ marginBottom: 16 }}>Minimum 8 characters</div>
          <button className="btn pri" onClick={changePassword} disabled={busy}>{busy ? 'Updating…' : 'Update Password'}</button>
        </div>
      </div>
    </>
  )
}
