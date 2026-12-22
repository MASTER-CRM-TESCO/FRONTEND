import { useState, useMemo } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import '../styles/hrms.css'

/* ===== shared helpers ===== */
const COLORS = ['#43a047', '#3b82f6', '#8b5cf6', '#f59e0b', '#14b8a6', '#ef4444', '#0ea5e9', '#ec4899']
const avColor = s => COLORS[(s || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

export function HHead({ title, sub, children }) {
  return (
    <div className="h-head">
      <div><div className="h-title">{title}</div>{sub && <div className="h-sub">{sub}</div>}</div>
      {children && <div className="h-head-actions">{children}</div>}
    </div>
  )
}
export function Pill({ text, kind }) { return <span className={`h-badge ${kind}`}>{text}</span> }
const STATUS_KIND = { Active: 'green', Present: 'green', Approved: 'green', Resigned: 'red', Terminated: 'red', Rejected: 'red', Inactive: 'gray', Pending: 'amber', 'On Leave': 'blue', Late: 'amber' }
function Emp({ name, sub }) {
  return <div className="h-emp"><span className="h-av" style={{ background: avColor(name) }}>{initials(name)}</span>
    <div><div className="h-emp-nm">{name}</div>{sub && <div className="h-emp-sub">{sub}</div>}</div></div>
}
function Pager({ n }) {
  return (
    <div className="h-pager">
      <span>Showing 1–{Math.min(8, n)} of {n}</span>
      <div className="h-pg-btns">
        <button className="h-pg" disabled>Prev</button>
        <button className="h-pg on">1</button>
        {n > 8 && <button className="h-pg">2</button>}
        <button className="h-pg" disabled={n <= 8}>Next</button>
      </div>
    </div>
  )
}
function useSearch(rows, keys) {
  const [q, setQ] = useState('')
  const out = useMemo(() => !q.trim() ? rows : rows.filter(r => keys.map(k => r[k]).join(' ').toLowerCase().includes(q.toLowerCase())), [rows, q, keys])
  return [q, setQ, out]
}

/* ===== EMPLOYEE DIRECTORY ===== */
const EMPLOYEES = [
  ['Pragatheeswaran M', 'TES026', 'Software Development', 'Web Developer', 'Suriya M', 'Active', 'pragatheeswaranm30@gmail.com'],
  ['Suganya S', 'TES032', 'Software Development', 'Web Developer', 'Suriya M', 'Active', 'suganthangam31@gmail.com'],
  ['Sudarshanram KK', 'TES044', 'UI UX Design', 'UI UX Designer', 'Vimal R', 'Active', 'sudarshankrishnan2000@gmail.com'],
  ['Suriya M', 'TES046', 'Software Development', 'Team Lead', 'Vimal R', 'Active', 'suriyasuriya1221@gmail.com'],
  ['Monica R', 'TES047', 'Software Development', 'Web Developer', 'Suriya M', 'Active', 'monica.tescodigitals@gmail.com'],
  ['Thariq Ahamed', 'TES012', 'Sales', 'BD Executive', 'Praveenraja P', 'Active', 'thariq@tescostructures.in'],
  ['Madhan Kumar', 'TES013', 'Sales', 'BD Executive', 'Praveenraja P', 'Active', 'madhan@tescostructures.in'],
  ['Ranganayagi S', 'TES023', 'Design', 'Detailer', 'Vimal R', 'Active', 'ranganayagi@tescostructures.in'],
  ['Jemini Kannan S', 'TES050', 'Execution', 'Site Engineer', 'Vimal R', 'Active', 'jemini@tescostructures.in'],
  ['Balasundharam', 'TES008', 'Execution', 'Supervisor', 'Vimal R', 'Resigned', 'bala@tescostructures.in'],
]
export function HrmsEmployees() {
  const rows = EMPLOYEES.map(e => ({ name: e[0], id: e[1], dept: e[2], role: e[3], manager: e[4], status: e[5], email: e[6] }))
  const [tab, setTab] = useState('All')
  const counts = { All: rows.length, Active: rows.filter(r => r.status === 'Active').length, Resigned: rows.filter(r => ['Resigned', 'Terminated', 'Inactive'].includes(r.status)).length }
  const byTab = tab === 'All' ? rows : tab === 'Active' ? rows.filter(r => r.status === 'Active') : rows.filter(r => ['Resigned', 'Terminated', 'Inactive'].includes(r.status))
  const [q, setQ, shown] = useSearch(byTab, ['name', 'email', 'id'])
  const TABS = [['All', 'All Employees'], ['Active', 'Active'], ['Resigned', 'Resigned']]
  return (
    <div className="hrms-scope">
      <HHead title="Employee Directory" sub="Manage and view all registered team members.">
        <button className="hbtn" onClick={() => toast('Exporting PDF…')}><Icon name="download" size={14} /> PDF</button>
        <button className="hbtn" onClick={() => toast('Exporting Excel…')}><Icon name="download" size={14} /> Excel</button>
        <button className="hbtn pri" onClick={() => toast('Open New Employee')}><Icon name="plus" size={15} color="#fff" /> Add Employee</button>
      </HHead>
      <div className="h-tabs">
        {TABS.map(([k, l]) => <button key={k} className={`h-tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}<span className="h-tab-n">{counts[k]}</span></button>)}
      </div>
      <div className="h-toolbar">
        <div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email or ID…" /></div>
      </div>
      <div className="h-sub" style={{ margin: '-4px 0 0' }}>Found <strong>{shown.length}</strong> employees</div>
      <div className="h-table-card">
        <div className="h-table-wrap">
          <table className="h-table">
            <thead><tr><th>Employee</th><th>Dept &amp; Role</th><th>Manager</th><th>Status</th><th>Email</th><th>Action</th></tr></thead>
            <tbody>
              {shown.slice(0, 8).map((r, i) => (
                <tr key={i}>
                  <td><Emp name={r.name} sub={r.id} /></td>
                  <td><div style={{ fontWeight: 600 }}>{r.dept}</div><div className="h-emp-sub">{r.role}</div></td>
                  <td>{r.manager}</td>
                  <td><Pill text={r.status} kind={STATUS_KIND[r.status] || 'gray'} /></td>
                  <td style={{ color: 'var(--h-mut)' }}>{r.email}</td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="hbtn sm" onClick={() => toast('Details')}>Details</button>
                    <button className="hbtn sm" onClick={() => toast('Edit')}>Edit</button>
                    <button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Delete', 'info')}>Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager n={shown.length} />
      </div>
    </div>
  )
}

/* ===== DEPARTMENT DIRECTORY ===== */
const DEPTS = [
  ['Software Development', 'Suriya M', 34, 'Active'], ['Execution', 'Vimal R', 42, 'Active'],
  ['Sales', 'Praveenraja P', 26, 'Active'], ['Design', 'Vimal R', 14, 'Active'],
  ['UI UX Design', 'Vimal R', 6, 'Active'], ['Digital Marketing', 'Saravanan', 8, 'Active'],
  ['Finance', 'Balasundharam', 4, 'Active'], ['Management', 'Vimal R', 3, 'Active'],
]
export function HrmsDepartment() {
  const rows = DEPTS.map(d => ({ name: d[0], manager: d[1], count: d[2], status: d[3] }))
  const [q, setQ, shown] = useSearch(rows, ['name', 'manager'])
  return (
    <div className="hrms-scope">
      <HHead title="Department Directory" sub="Manage and view all organizational departments.">
        <button className="hbtn pri" onClick={() => toast('Add Department')}><Icon name="plus" size={15} color="#fff" /> Add Dept</button>
      </HHead>
      <div className="h-toolbar"><div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search departments…" /></div></div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Department</th><th>Dept. Manager</th><th>Headcount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td><div className="h-emp"><span className="h-av" style={{ background: avColor(r.name), borderRadius: 11 }}><Icon name="org" size={16} color="#fff" /></span><span className="h-emp-nm">{r.name}</span></div></td>
                <td>{r.manager}</td>
                <td><Pill text={`${r.count} employees`} kind="blue" /></td>
                <td><Pill text={r.status} kind="green" /></td>
                <td><div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" onClick={() => toast('Edit')}>Edit</button><button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Delete', 'info')}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>
    </div>
  )
}

/* ===== JOB DESIGNATIONS ===== */
const DESIGS = [
  ['Web Developer', 'Software Development', 18], ['Team Lead', 'Software Development', 4],
  ['UI UX Designer', 'UI UX Design', 6], ['Site Engineer', 'Execution', 22],
  ['Supervisor', 'Execution', 12], ['BD Executive', 'Sales', 15],
  ['BD Manager', 'Sales', 3], ['Detailer', 'Design', 9], ['HR Executive', 'Management', 2],
]
export function HrmsDesignation() {
  const rows = DESIGS.map(d => ({ title: d[0], dept: d[1], count: d[2] }))
  const [q, setQ, shown] = useSearch(rows, ['title', 'dept'])
  return (
    <div className="hrms-scope">
      <HHead title="Job Designations" sub="Manage roles and job titles across departments.">
        <button className="hbtn pri" onClick={() => toast('Add Designation')}><Icon name="plus" size={15} color="#fff" /> Add Designation</button>
      </HHead>
      <div className="h-toolbar"><div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search designations…" /></div></div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Job Title</th><th>Department</th><th>Employees</th><th>Action</th></tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 700 }}>{r.title}</td>
                <td>{r.dept}</td>
                <td><Pill text={`${r.count}`} kind="blue" /></td>
                <td><div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" onClick={() => toast('Edit')}>Edit</button><button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Delete', 'info')}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>
    </div>
  )
}

/* ===== ALLOWANCE APPROVALS ===== */
const ALLOW = {
  petrol: [
    ['PA-2041', 'Jemini Kannan S', 'Office HQ → OMR Site', '18 km', 450, 'Approved', 'Approved', 450, 0],
    ['PA-2038', 'Suriya M', 'Office HQ → Velachery', '12 km', 300, 'Pending', 'Approved', 0, 0],
    ['PA-2035', 'Balasundharam', 'Office HQ → Ashok Nagar', '9 km', 220, 'Rejected', 'Rejected', 0, 220],
  ],
  travel: [
    ['TA-1120', 'Thariq Ahamed', 'Chennai → Hosur', '320 km', 4800, 'Approved', 'Approved', 4800, 0],
    ['TA-1118', 'Madhan Kumar', 'Chennai → Coimbatore', '510 km', 6200, 'Pending', 'Approved', 0, 0],
    ['TA-1115', 'Ranganayagi S', 'Chennai → Bengaluru', '350 km', 5200, 'Pending', 'Pending', 0, 0],
  ],
}
export function HrmsAllowance() {
  const [type, setType] = useState('petrol')
  const rows = ALLOW[type]
  const inr = n => '₹' + Number(n).toLocaleString('en-IN')
  const tot = rows.reduce((s, r) => s + r[4], 0)
  const appr = rows.reduce((s, r) => s + (r[5] === 'Approved' ? r[7] : 0), 0)
  const rej = rows.reduce((s, r) => s + (r[5] === 'Rejected' ? r[4] : 0), 0)
  const pend = rows.reduce((s, r) => s + (r[5] === 'Pending' ? r[4] : 0), 0)
  const TILE = [['Total Amount', tot, '#0f172a', '#f8fafc'], ['Approved Amount', appr, '#15803d', '#f0fdf4'], ['Rejected Amount', rej, '#b91c1c', '#fef2f2'], ['Pending Amount', pend, '#d97706', '#fffbeb']]
  return (
    <div className="hrms-scope">
      <HHead title="Allowance Approvals" sub="Manage and approve Petrol and Travel allowance requests.">
        <div style={{ display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 30, border: '1px solid #e2e8f0' }}>
          <button onClick={() => setType('petrol')} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 20px', borderRadius: 25, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, background: type === 'petrol' ? '#fff' : 'transparent', color: type === 'petrol' ? '#43a047' : '#64748b' }}><Icon name="receipt" size={15} /> Petrol</button>
          <button onClick={() => setType('travel')} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 20px', borderRadius: 25, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, background: type === 'travel' ? '#fff' : 'transparent', color: type === 'travel' ? '#3b82f6' : '#64748b' }}><Icon name="truck" size={15} /> Travel</button>
        </div>
      </HHead>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {TILE.map(([l, v, c, bg]) => (
          <div key={l} style={{ flex: '1 1 160px', background: bg, border: '1px solid var(--h-line)', borderRadius: 12, padding: '14px 18px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--h-mut)', textTransform: 'uppercase', letterSpacing: .4 }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: c, marginTop: 6 }}>{inr(v)}</div>
          </div>
        ))}
      </div>
      <div className="h-toolbar" style={{ justifyContent: 'space-between' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--h-mut)' }}>
          Filter employee: <select className="h-select" style={{ height: 36 }}><option>All employees</option></select>
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="hbtn sm" onClick={() => toast('Download PDF')}>Download PDF</button>
          <button className="hbtn sm" onClick={() => toast('Download Excel')}>Download Excel</button>
        </div>
      </div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Request ID</th><th>Employee</th><th>Route (From → To)</th><th>Distance</th><th>Claim</th><th>Approved ₹</th><th>Rejected ₹</th><th>Manager</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 700 }}>{r[0]}</td>
                <td><Emp name={r[1]} /></td>
                <td style={{ color: 'var(--h-mut)' }}>{r[2]}</td>
                <td>{r[3]}</td>
                <td style={{ fontWeight: 700 }}>{inr(r[4])}</td>
                <td style={{ color: '#15803d', fontWeight: 600 }}>{r[7] ? inr(r[7]) : '—'}</td>
                <td style={{ color: '#b91c1c', fontWeight: 600 }}>{r[8] ? inr(r[8]) : '—'}</td>
                <td><Pill text={r[6]} kind={STATUS_KIND[r[6]] || 'gray'} /></td>
                <td><Pill text={r[5]} kind={STATUS_KIND[r[5]] || 'gray'} /></td>
                <td>{r[5] === 'Pending'
                  ? <div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" style={{ color: '#15803d' }} onClick={() => toast('Approved')}>Approve</button><button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Rejected', 'info')}>Reject</button></div>
                  : <span className="h-emp-sub">Finalised</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>
    </div>
  )
}
