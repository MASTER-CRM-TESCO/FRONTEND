import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'

const TABS = [
  ['General', 'gear'], ['Profile', 'id'], ['Notifications', 'bell'],
  ['Security', 'shield'], ['Team & Roles', 'people'],
]

function Row({ l, d, on }) {
  return (
    <div className="set-row">
      <div><div className="set-l">{l}</div><div className="set-d">{d}</div></div>
      <span className={'sw' + (on ? ' on' : '')}><i /></span>
    </div>
  )
}
function FieldRow({ label, value, type = 'text' }) {
  return (
    <div className="field">
      <label>{label}</label>
      {type === 'select'
        ? <div className="sel full">{value}<Icon name="chev" size={13} /></div>
        : <input defaultValue={value} />}
    </div>
  )
}

export default function Settings() {
  const [tab, setTab] = useState(0)
  const [prof, setProf] = useState({ name: 'Vimal R', desig: 'Managing Director', phone: '+91 98xxxxxxxx' })
  const [busy, setBusy] = useState(false)
  const pset = (k) => (e) => setProf(s => ({ ...s, [k]: e.target.value }))
  const saveGeneral = () => { try { localStorage.setItem('mcrm-workspace-prefs', '1') } catch { /* noop */ } toast('Settings saved') }
  const updateProfile = async () => {
    if (!prof.name.trim()) return toast('Full name is required', 'error')
    setBusy(true)
    try { await api.patch('/auth/profile', { name: prof.name.trim(), designation: prof.desig.trim(), phone: prof.phone.trim() }); toast('Profile updated') }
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
                <FieldRow label="Organisation name" value="Tesco Structures LLP" />
                <FieldRow label="Primary contact" value="Vimal R" />
                <FieldRow label="Time zone" value="Asia/Kolkata (GMT+5:30)" type="select" />
                <FieldRow label="Currency" value="Indian Rupee (₹)" type="select" />
                <FieldRow label="Date format" value="DD/MM/YYYY" type="select" />
                <FieldRow label="Default landing" value="Master Dashboard" type="select" />
              </div>
              <Row l="Compact tables" d="Reduce row height for denser data views." on={false} />
              <Row l="Auto-refresh dashboards" d="Pull fresh figures from the API every 5 minutes." on={true} />
              <div className="form-foot"><button className="btn pri" onClick={saveGeneral}>Save changes</button></div>
            </div>
          )}

          {tab === 1 && (
            <div className="panel" style={{ padding: 22 }}>
              <div className="form-sec-title"><Icon name="id" size={15} /> My profile</div>
              <div className="form-grid">
                <div className="field"><label>Full name</label><input value={prof.name} onChange={pset('name')} /></div>
                <div className="field"><label>Designation</label><input value={prof.desig} onChange={pset('desig')} /></div>
                <FieldRow label="Email" value="vimal@tescostructures.com" />
                <div className="field"><label>Phone</label><input value={prof.phone} onChange={pset('phone')} /></div>
                <FieldRow label="Department" value="Management" type="select" />
                <FieldRow label="Employee ID" value="TES001" />
              </div>
              <div className="form-foot"><button className="btn">Cancel</button><button className="btn pri" onClick={updateProfile} disabled={busy}>{busy ? 'Saving…' : 'Update profile'}</button></div>
            </div>
          )}

          {tab === 2 && (
            <div className="panel" style={{ padding: 6 }}>
              <Row l="Email notifications" d="Receive summaries and alerts by email." on={true} />
              <Row l="Push notifications" d="Browser alerts for approvals and mentions." on={true} />
              <Row l="Daily summary digest" d="A morning digest across all modules." on={true} />
              <Row l="Payment alerts" d="Notify on new collections and overdue dues." on={false} />
              <Row l="Weekly report email" d="Consolidated performance report every Monday." on={false} />
            </div>
          )}

          {tab === 3 && (
            <div className="panel" style={{ padding: 6 }}>
              <Row l="Two-factor authentication" d="Require an OTP on every new sign-in." on={false} />
              <Row l="Single sign-on (SSO)" d="Allow login via your organisation identity." on={false} />
              <Row l="Auto-logout on idle" d="Sign out after 30 minutes of inactivity." on={true} />
              <div className="set-row">
                <div><div className="set-l">Change password</div><div className="set-d">Last changed 3 months ago.</div></div>
                <button className="btn">Update</button>
              </div>
            </div>
          )}

          {tab === 4 && (
            <div className="panel" style={{ padding: 22 }}>
              <div className="form-sec-title"><Icon name="people" size={15} /> Roles & access</div>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead><tr><th>Role</th><th>Members</th><th>Modules</th><th>Access</th></tr></thead>
                  <tbody>
                    <tr><td>Managing Director</td><td>1</td><td>All modules</td><td>Full access</td></tr>
                    <tr><td>Sales Manager</td><td>3</td><td>Sales</td><td>Manage</td></tr>
                    <tr><td>Design Head</td><td>1</td><td>Design</td><td>Manage</td></tr>
                    <tr><td>Execution Head</td><td>1</td><td>Execution, Procurement</td><td>Manage</td></tr>
                    <tr><td>Team Member</td><td>48</td><td>Assigned module</td><td>Standard</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="form-foot"><button className="btn pri" onClick={() => toast("Role added")}><Icon name="plus" size={14} color="#fff" /> Add role</button></div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
