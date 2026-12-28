// Team & Logins of Execution: one card per member with their login, sites and today's updates.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { formDialog, infoDialog } from '../lib/dialog.jsx'
import { refreshLive, useApi } from '../live/useLive.js'
import { useUser } from '../lib/auth.js'
import { sessionOf } from '../lib/department.js'
import { toast } from '../lib/toast.jsx'
import { dmy, todayISO, uniq } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'
import { toggleAccount, removeAccount } from '../components/TeamAccounts.jsx'

const ROLES = [['Execution Team', 'Execution Team: Engineer, submits daily site updates'], ['Execution Head', 'Execution Head: Admin, full access to all projects']]
const DESIGNATIONS = ['FABRICATION ENGINEER', 'TECHNO COMMERCIAL MANAGER', 'SENIOR SITE ENGINEER']
const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newPassword = () => [...crypto.getRandomValues(new Uint32Array(12))].map((n) => LETTERS[n % LETTERS.length]).join('')
const password = (label) => ({ k: 'password', label, wide: true, placeholder: 'Min 8 characters', help: 'Leave empty to auto-generate a password', check: (v) => (v.length < 8 ? 'At least 8 characters' : '') })
const Generate = ({ onClick }) => <button type="button" className="btn sm" style={{ marginTop: 10 }} onClick={onClick}><Icon name="refresh" size={13} /> Generate password</button>

// Shown once, right after a login is made or its password is changed.
function showLogin(u, pw) {
  const rows = [['Name', u.name], ['Role', u.role], ['Portal', window.location.origin], ['Username', u.email], ...(u.employeeId ? [['Employee ID', u.employeeId]] : []), ['Password', pw]]
  const text = `Execution login, Tesco Structures\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}`
  const digits = (u.phone || '').replace(/\D/g, '')
  const to = digits.length === 10 ? `91${digits}` : digits
  const copy = () => navigator.clipboard.writeText(text).then(() => toast('Login details copied'), () => toast('Copying is blocked in this browser. Select the text instead.', 'error'))
  infoDialog({
    title: 'Login credentials ready',
    body: (
      <>
        {rows.map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v" style={{ userSelect: 'all' }}>{v}</span></div>)}
        <p className="page-sub" style={{ marginTop: 14 }}>The password is shown only now. Share it with the team member. Only an Execution Head can reset it later.</p>
      </>
    ),
    foot: <><button className="btn pri" onClick={copy}><Icon name="doc" size={14} color="#fff" /> Copy details</button><a className="btn" href={`https://wa.me/${to}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Icon name="chat" size={14} /> Share on WhatsApp</a></>,
  })
}
const fieldsFor = (designations) => [
  { k: 'role', label: 'Access Role', type: 'select', options: ROLES, required: true, wide: true }, { k: 'name', label: 'Full Name', required: true }, { k: 'employeeId', label: 'Employee ID', placeholder: 'e.g. EMP012', help: 'Optional. Can also be used to log in' },
  { k: 'email', label: 'Login Email', type: 'email', required: true, help: 'Used to log in' }, { k: 'phone', label: 'Phone', type: 'phone', help: 'Used for WhatsApp sharing' },
  { k: 'designation', label: 'Designation', type: 'combo', options: designations, placeholder: 'e.g. PROJECT MANAGER', help: 'Pick from the list or type a new one' },
]
// A form with a password that is typed, generated, or made when left empty.
function passwordForm({ title, submitLabel, fields = [], values = {}, label, onSave }) {
  const start = (vals) => formDialog({
    title, submitLabel, width: 720, values: vals, fields: [...fields, password(label)],
    onChange: (k, v, s) => { vals = { ...s, [k]: v } },
    foot: <Generate onClick={() => start({ ...vals, password: newPassword() })} />,
    onSubmit: async (v) => { const pw = v.password || newPassword(), u = await onSave({ ...v, password: pw }); refreshLive(); setTimeout(() => showLogin(u, pw)) },
  })
  start(values)
}
const create = (role, designations) => passwordForm({
  title: 'Create Login for Team Member', submitLabel: 'Create Login', fields: fieldsFor(designations), values: { role }, label: 'Password',
  onSave: async (v) => (await api.post('/team/execution', v)).data,
})
const reset = (u) => passwordForm({ title: `Reset password – ${u.name}`, submitLabel: 'Reset Password', label: 'New Password', onSave: async (v) => { await api.post(`/team/execution/${u._id}/password`, { newPassword: v.password }); return u } })
const edit = (u, designations) => formDialog({
  title: `Edit ${u.name}`, submitLabel: 'Save Changes', width: 720, fields: fieldsFor(designations), values: Object.fromEntries(['role', 'name', 'employeeId', 'email', 'phone', 'designation'].map((k) => [k, u[k]])), message: 'A new name is also updated on this person\'s existing records.',
  onSubmit: async (v) => { await api.patch(`/team/execution/${u._id}`, v); refreshLive(); toast('Account updated') },
})

const box = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px', background: 'var(--soft)', borderRadius: 10, padding: '12px 14px', fontSize: 13 }
const Pair = ({ k, v }) => <div style={{ minWidth: 0 }}><div className="cell-sub">{k}</div><div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{v || '—'}</div></div>

function Member({ u, me, sites, today, nav, designations }) {
  const self = String(u._id) === String(me.id), active = sites.filter((p) => p.status !== 'Completed')
  const stats = [['Active', active.length], ['Updates today', today], ['Pending today', active.filter((p) => !p.updatedToday).length, '#b45309'], ['Delayed', active.filter((p) => p.overdue || p.status === 'Delayed').length, '#dc2626']]
  return (
    <div className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14, opacity: u.isActive ? 1 : .7 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{u.name} {self && <span className="tag t-blue">You</span>}</div>
          <div className="cell-sub">{u.designation || u.role}</div>
          {u.phone && <a className="link" style={{ fontSize: 12.5 }} href={`tel:${u.phone}`}><Icon name="phone" size={12} /> {u.phone}</a>}
        </div>
        <Tag text={u.isActive ? 'Active' : 'Disabled'} kind={u.isActive ? 'green' : 'gray'} />
      </div>
      <div style={box}><Pair k="Login Email" v={u.email} /><Pair k="Employee ID" v={u.employeeId} /><Pair k="Role" v={u.role} /><Pair k="Password set" v={dmy(u.passwordSetAt)} /></div>
      {u.role === 'Execution Team' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, textAlign: 'center' }}>{stats.map(([l, n, c]) => <div key={l}><div style={{ fontWeight: 800, fontSize: 20, color: n && c ? c : 'var(--ink)' }}>{n}</div><div className="cell-sub">{l}</div></div>)}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{sites.length ? sites.map((p) => <button key={p.id} className={`tag t-${p.status === 'Completed' ? 'green' : 'gray'}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => nav(`/execution/projects?open=${p.id}`)}>{p.projectName}</button>) : <span className="cell-sub">No projects assigned</span>}</div>
        </>
      )}
      <div className="acct-acts" style={{ marginTop: 'auto' }}>
        <button onClick={() => edit(u, designations)}><Icon name="pencil" size={13} /> Edit</button>
        <button onClick={() => reset(u)}><Icon name="lock" size={13} /> Reset Password</button>
        {!self && <button onClick={() => toggleAccount('execution', u)}><Icon name="logout" size={13} /> {u.isActive ? 'Disable' : 'Enable'}</button>}
        {!self && <button className="danger" onClick={() => removeAccount('execution', u)}><Icon name="trash" size={13} /> Delete</button>}
        {u.role === 'Execution Team' && <button onClick={() => nav(`/execution/daily-reports?engineer=${encodeURIComponent(u.name)}`)}><Icon name="doc" size={13} /> Reports</button>}
      </div>
    </div>
  )
}

export default function ExecutionTeam() {
  const user = useUser(), me = sessionOf('execution')?.user || user, nav = useNavigate()
  const { data, loading, error, reload } = useApi('/team/execution')
  const sites = useApi('/execution/projects').data || []
  const reports = (useApi('/execution/daily-reports').data || []).filter((r) => r.date === todayISO())
  const [tab, setTab] = useState('Execution Team')
  const [q, setQ] = useState('')
  const team = data || [], count = (r) => team.filter((u) => u.role === r).length
  const rows = team.filter((u) => (tab === 'all' || u.role === tab) && [u.name, u.email, u.employeeId, u.phone].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const designations = uniq([...DESIGNATIONS, ...team.map((u) => u.designation)].filter((d) => d && !ROLES.some(([r]) => r === d))).sort()
  const add = () => create(tab === 'all' ? 'Execution Team' : tab, designations)
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Team &amp; Logins</div><div className="page-sub">Create login credentials for team members and manage access</div></div>
        <div className="ph-actions"><button className="btn pri" onClick={add}><Icon name="plus" size={15} color="#fff" /> Create Login</button></div>
      </div>
      <div className="filter-row" style={{ gap: 14, marginBottom: 16 }}>
        <div className="tabrow" style={{ margin: 0 }}>{[['Execution Team', `Execution Team (${count('Execution Team')})`], ['Execution Head', `Execution Heads (${count('Execution Head')})`], ['all', 'All']].map(([k, l]) => <button key={k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>
        <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, login email, employee ID" /></div>
      </div>
      {rows.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,360px),1fr))', gap: 16 }}>
        {rows.map((u) => <Member key={u._id} u={u} me={me} nav={nav} designations={designations} sites={sites.filter((p) => p.engineerName === u.name)} today={reports.filter((r) => r.engineerName === u.name).length} />)}
      </div> : <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text={q ? 'No matching team members' : 'No team members yet. Click Create Login to add one.'} /></div>}
    </>
  )
}
