import { useState } from 'react'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'

export default function ChangePassword({ onDone }) {
  const [pw, setPw] = useState({ cur: '', nw: '' })
  const [busy, setBusy] = useState(false)
  const bind = (k) => ({ type: 'password', value: pw[k], onChange: e => setPw(s => ({ ...s, [k]: e.target.value })) })
  const changePassword = async () => {
    if (!pw.cur) return toast('Enter your current password', 'error')
    if (pw.nw.length < 8) return toast('Password must be at least 8 characters', 'error')
    setBusy(true)
    try {
      await api.post('/auth/change-password', { currentPassword: pw.cur, newPassword: pw.nw })
      toast('Password updated')
      setPw({ cur: '', nw: '' })
      onDone?.()
    } catch (e) { toast(e.message || 'Could not update password', 'error') }
    setBusy(false)
  }
  return (
    <>
      <div className="field" style={{ marginBottom: 14 }}><label>Current Password</label><input {...bind('cur')} autoComplete="current-password" /></div>
      <div className="field" style={{ marginBottom: 6 }}><label>New Password</label><input {...bind('nw')} autoComplete="new-password" /></div>
      <div className="page-sub" style={{ marginBottom: 16 }}>Minimum 8 characters</div>
      <button className="btn pri" onClick={changePassword} disabled={busy}>{busy ? 'Updating…' : 'Update Password'}</button>
    </>
  )
}
