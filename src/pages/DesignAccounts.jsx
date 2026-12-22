import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag, Dropdown } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'

const SEED = [
  { name: 'Yasar Arafath A', desig: 'Design Engineer', emp: 'TES007', login: 'Yasar Arafath A', role: 'Design Team', status: 'Active' },
  { name: 'Karthick M', desig: 'Senior Structural Engineer', emp: 'TES054', login: 'Karthick M', role: 'Design Head', status: 'Active' },
  { name: 'Parthiban A', desig: 'Structural Design Engineer', emp: 'TES014', login: 'Parthiban A', role: 'Design Team', status: 'Active' },
  { name: 'SATHYA V', desig: 'PEB Detailer', emp: 'TES069', login: 'SATHYA', role: 'Design Team', status: 'Active' },
  { name: 'VIMAL', desig: 'Senior Structural Engineer', emp: 'TES001', login: 'tescostructures@gmail.com', role: 'Design Head', status: 'Active' },
  { name: 'Design Team', desig: 'Design Engineer', emp: 'TES012', login: 'Design', role: 'Design Team', status: 'Active' },
]
const DESIGS = ['— Select —', 'PEB Detailer', 'Structural Engineer', 'Structural Design Engineer', 'Design Engineer', '3D Designer', 'Draughtsman']

export default function DesignAccounts() {
  const [rows, setRows] = useState(SEED)
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ role: 'Design Team', status: 'Active', desig: '— Select —' })
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))

  function create() {
    if (!f.name || !f.password) { toast('Please fill all required fields', 'error'); return }
    if (f.password !== f.confirm) { toast('Passwords do not match', 'error'); return }
    setRows(r => [...r, { name: f.name, desig: f.desig === '— Select —' ? 'Design Team' : f.desig, emp: f.emp || '—', login: f.username || f.email || f.name, role: f.role, status: f.status }])
    setOpen(false); setF({ role: 'Design Team', status: 'Active', desig: '— Select —' }); toast('Team account created')
  }
  const toggle = i => { setRows(r => r.map((x, k) => k === i ? { ...x, status: x.status === 'Active' ? 'Inactive' : 'Active' } : x)); toast('Account updated', 'info') }
  const del = i => { setRows(r => r.filter((_, k) => k !== i)); toast('Account deleted', 'info') }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Team Accounts</div>
          <div className="page-sub">Create and manage Design Team login credentials.</div>
        </div>
        <div className="ph-actions">
          <button className="btn pri" onClick={() => setOpen(true)}><Icon name="userx" size={15} color="#fff" /> Create Account</button>
        </div>
      </div>

      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Employee</th><th>Employee ID</th><th>Login</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td><span className="u-txt"><span className="u-nm">{r.name}</span><span className="cell-sub">{r.desig}</span></span></td>
                  <td>{r.emp}</td>
                  <td>{r.login}</td>
                  <td>{r.role}</td>
                  <td><Tag text={r.status} kind={r.status === 'Active' ? 'green' : 'gray'} /></td>
                  <td>
                    <div className="acct-acts">
                      <button onClick={() => toast('Edit account')}><Icon name="pencil" size={13} /> Edit</button>
                      <button onClick={() => toast('Password reset link sent', 'info')}><Icon name="lock" size={13} /> Reset</button>
                      <button onClick={() => toggle(i)}><Icon name="logout" size={13} /> {r.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                      <button onClick={() => toast('Opening workload', 'info')}><Icon name="eye" size={13} /> Work</button>
                      <button className="danger" onClick={() => del(i)}><Icon name="trash" size={13} /> Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <>
          <div className="dlg-back" onClick={() => setOpen(false)} />
          <div className="dlg">
            <div className="dlg-head"><h3>Create Team Account</h3><button className="icon-btn" onClick={() => setOpen(false)}><Icon name="x" size={18} /></button></div>
            <div className="dlg-grid">
              <div className="field"><label>Employee Name<span className="req">*</span></label><input value={f.name || ''} onChange={e => set('name', e.target.value)} /></div>
              <div className="field"><label>Employee ID</label><input value={f.emp || ''} onChange={e => set('emp', e.target.value)} placeholder="TES…" /></div>
              <div className="field"><label>Username</label><input value={f.username || ''} onChange={e => set('username', e.target.value)} placeholder="login username" /></div>
              <div className="field"><label>Email</label><input value={f.email || ''} onChange={e => set('email', e.target.value)} placeholder="name@tesco.com" /></div>
              <div className="field"><label>Password<span className="req">*</span></label><input type="password" value={f.password || ''} onChange={e => set('password', e.target.value)} /></div>
              <div className="field"><label>Confirm Password<span className="req">*</span></label><input type="password" value={f.confirm || ''} onChange={e => set('confirm', e.target.value)} /></div>
              <div className="field"><label>Designation</label><Dropdown className="sel full" options={DESIGS} value={f.desig} onChange={v => set('desig', v)} /></div>
              <div className="field"><label>Access Role</label><Dropdown className="sel full" options={['Design Team', 'Design Head']} value={f.role} onChange={v => set('role', v)} /></div>
              <div className="field"><label>Account Status</label><Dropdown className="sel full" options={['Active', 'Inactive']} value={f.status} onChange={v => set('status', v)} /></div>
            </div>
            <div className="dlg-foot">
              <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn pri" onClick={create}>Create Account</button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
