import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'
import { useUser, refreshUser, canOpen } from '../lib/auth.js'
import { pref, setPref } from '../lib/prefs.js'
import { Dropdown } from '../lib/ui.jsx'
import { MODULES, ORDER } from '../data.js'
import UserManagement from '../components/UserManagement.jsx'
import ChangePassword from '../components/ChangePassword.jsx'

const TABS = [
  ['General', 'gear'], ['Profile', 'id'], ['Notifications', 'bell'],
  ['Security', 'shield'], ['User & Role Management', 'people'],
]

// A switch saved with the account. Without `k` there is no service behind it yet, so it stays off.
function Row({ l, d, k }) {
  const on = k ? !!pref(k) : false
  const flip = async () => { if (k && (await setPref(k, !on))) toast(`${l} ${on ? 'turned off' : 'turned on'}`, 'info') }
  return (
    <div className="set-row" style={k ? undefined : { opacity: 0.55 }}>
      <div><div className="set-l">{l}</div><div className="set-d">{d}</div></div>
      <button type="button" className={'sw' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={l} disabled={!k} style={k ? undefined : { cursor: 'not-allowed' }} onClick={flip}><i /></button>
    </div>
  )
}

function ReadOnly({ label, value }) {
  return <div className="field"><label>{label}</label><input value={value} disabled style={{ background: 'var(--soft)' }} /></div>
}

export default function Settings() {
  const [params, setParams] = useSearchParams()
  const tab = Math.max(0, TABS.findIndex(([t]) => t.toLowerCase().startsWith(params.get('tab') || '-')))
  const setTab = (i) => setParams(i ? { tab: TABS[i][0].toLowerCase().split(' ')[0] } : {}, { replace: true })
  const user = useUser()
  const saved = { name: user.name || '', email: user.email || '', desig: user.designation || '', phone: user.phone || '' }
  const [prof, setProf] = useState(saved)
  const [pwOpen, setPwOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const pset = (k) => (e) => setProf(s => ({ ...s, [k]: e.target.value }))
  const [landing, setLanding] = useState(pref('landing'))
  const homes = ['Master Dashboard', ...ORDER.filter((id) => canOpen(id, user)).map((id) => MODULES[id].name)]
  const saveGeneral = async () => { setBusy(true); if (await setPref('landing', landing)) toast('Settings saved'); setBusy(false) }
  const updateProfile = async () => {
    if (!prof.name.trim()) return toast('Full name is required', 'error')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(prof.email.trim())) return toast('Enter a valid email address', 'error')
    setBusy(true)
    try { await api.patch('/auth/profile', { name: prof.name.trim(), email: prof.email.trim(), designation: prof.desig.trim(), phone: prof.phone.trim() }); await refreshUser(); toast('Profile updated') }
    catch (e) { toast(e.message || 'Could not update profile', 'error') }
    setBusy(false)
  }
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-sub">Manage your workspace, account and preferences</div>
        </div>
      </div>

      <div className="set-layout">
        <aside className="set-side">
          {TABS.map(([t, ic], i) => (
            <button key={t} className={'set-navi' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>
              <Icon name={ic} size={17} /> {t}
            </button>
          ))}
        </aside>

        <div className="set-main">
          {tab === 0 && (
            <div className="panel" style={{ padding: 22 }}>
              <div className="form-sec-title"><Icon name="gear" size={15} /> Workspace</div>
              <div className="form-grid" style={{ marginBottom: 20 }}>
                <ReadOnly label="Organisation name" value="Tesco Structures LLP" />
                <ReadOnly label="Primary contact" value="Vimal R" />
                <ReadOnly label="Time zone" value="Asia/Kolkata (GMT+5:30)" />
                <ReadOnly label="Currency" value="Indian Rupee (₹)" />
                <ReadOnly label="Date format" value="DD/MM/YYYY" />
                <div className="field"><label>Default landing</label><Dropdown className="sel full" options={homes} value={landing} onChange={setLanding} /></div>
              </div>
              <Row l="Compact tables" d="Reduce row height for denser data views." k="compactTables" />
              <Row l="Auto-refresh dashboards" d="Keep dashboards and lists up to date while a page is open." k="autoRefresh" />
              <div className="form-foot"><button className="btn pri" onClick={saveGeneral} disabled={busy}>Save changes</button></div>
            </div>
          )}

          {tab === 1 && (
            <div className="panel" style={{ padding: 22 }}>
              <div className="form-sec-title"><Icon name="id" size={15} /> My profile</div>
              <div className="form-grid">
                <div className="field"><label>Full name</label><input value={prof.name} onChange={pset('name')} /></div>
                <div className="field"><label>Designation</label><input value={prof.desig} onChange={pset('desig')} /></div>
                <div className="field"><label>Email</label><input type="email" value={prof.email} onChange={pset('email')} /></div>
                <div className="field"><label>Phone</label><input value={prof.phone} onChange={pset('phone')} /></div>
                <ReadOnly label="Department" value={user.department || '—'} />
                <ReadOnly label="Employee ID" value={user.employeeId || '—'} />
              </div>
              <div className="form-foot"><button className="btn" onClick={() => setProf(saved)}>Cancel</button><button className="btn pri" onClick={updateProfile} disabled={busy}>{busy ? 'Saving…' : 'Update profile'}</button></div>
            </div>
          )}

          {tab === 2 && (
            <div className="panel" style={{ padding: 6 }}>
              <Row l="Email notifications" d="Not available: no email service is connected to Master CRM." />
              <Row l="Push notifications" d="Browser alerts for new notifications while Master CRM is open." k="browserAlerts" />
              <Row l="Daily summary digest" d="Not available: no email service is connected to Master CRM." />
              <Row l="Payment alerts" d="Notify on new collections and overdue dues." k="paymentAlerts" />
              <Row l="Weekly report email" d="Not available: no email service is connected to Master CRM." />
            </div>
          )}

          {tab === 3 && (
            <div className="panel" style={{ padding: 6 }}>
              <Row l="Two-factor authentication" d="Not available: no SMS or email service is connected to send the OTP." />
              <Row l="Single sign-on (SSO)" d="Not available: no organisation identity provider is connected." />
              <Row l="Auto-logout on idle" d="Sign out after 30 minutes of inactivity." k="idleLogout" />
              <div className="set-row">
                <div><div className="set-l">Change password</div><div className="set-d">Minimum 8 characters.</div></div>
                <button className="btn" onClick={() => setPwOpen(o => !o)}>{pwOpen ? 'Close' : 'Update'}</button>
              </div>
              {pwOpen && <div style={{ padding: '16px 0', maxWidth: 520 }}><ChangePassword onDone={() => setPwOpen(false)} /></div>}
            </div>
          )}

          {tab === 4 && <UserManagement />}
        </div>
      </div>
    </>
  )
}
