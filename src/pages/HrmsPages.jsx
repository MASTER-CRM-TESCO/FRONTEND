import { useState, useMemo } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import '../styles/hrms.css'
import { useLiveRows } from '../live/useLive.js'
import { employeeRows, departmentRows, designationRows, attendanceRows, announcementRows } from '../live/hrms.js'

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
  const rows = useLiveRows('/hrms/employees', employeeRows, EMPLOYEES.map(e => ({ name: e[0], id: e[1], dept: e[2], role: e[3], manager: e[4], status: e[5], email: e[6] })))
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
  const rows = useLiveRows('/hrms/departments', departmentRows, DEPTS.map(d => ({ name: d[0], manager: d[1], count: d[2], status: d[3] })))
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
  const rows = useLiveRows('/hrms/designations', designationRows, DESIGS.map(d => ({ title: d[0], dept: d[1], count: d[2] })))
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

/* ===== PAYROLL MANAGEMENT ===== */
const PAYROLL = [
  ['Suriya M', 'TES046', 'Software Development', 55000, 54200, 'Paid'],
  ['Pragatheeswaran M', 'TES026', 'Software Development', 38000, 37100, 'Paid'],
  ['Suganya S', 'TES032', 'Software Development', 36000, 35400, 'Processing'],
  ['Sudarshanram KK', 'TES044', 'UI UX Design', 34000, 33200, 'Paid'],
  ['Monica R', 'TES047', 'Software Development', 32000, 31300, 'Pending'],
  ['Thariq Ahamed', 'TES012', 'Sales', 30000, 31800, 'Paid'],
  ['Jemini Kannan S', 'TES050', 'Execution', 28000, 27600, 'Processing'],
]
const PAYSLIP_REQ = [
  ['Monica R', 'TES047', 'November 2026', '02-12-2026'],
  ['Ranganayagi S', 'TES023', 'November 2026', '01-12-2026'],
]
export function HrmsPayroll() {
  const inr = n => '₹' + Number(n).toLocaleString('en-IN')
  const rows = PAYROLL.map(r => ({ name: r[0], id: r[1], dept: r[2], sal: r[3], pay: r[4], status: r[5] }))
  const [q, setQ, shown] = useSearch(rows, ['name', 'id', 'dept'])
  const PK = { Paid: 'green', Processing: 'blue', Pending: 'amber' }
  return (
    <div className="hrms-scope">
      <HHead title="Payroll Management" sub="Manage Indian salaries, PF, TDS, and financial distribution.">
        <button className="hbtn" onClick={() => toast('Export payroll')}><Icon name="download" size={14} /> Export</button>
        <button className="hbtn pri" onClick={() => toast('Run Payroll')}><Icon name="wallet" size={15} color="#fff" /> Run Payroll</button>
      </HHead>
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)' }}>
          <div className="card-title">Pending Payslip Requests <span className="h-badge amber" style={{ marginLeft: 6 }}>{PAYSLIP_REQ.length}</span></div>
          <div className="card-subtitle">Filed by employees on ERM Mobile / ERM Web for December 2026.</div>
        </div>
        <div className="h-table-wrap">
          <table className="h-table">
            <thead><tr><th>Employee</th><th>Emp ID</th><th>Requested for</th><th>Requested at</th><th>Action</th></tr></thead>
            <tbody>
              {PAYSLIP_REQ.map((r, i) => (
                <tr key={i}>
                  <td><Emp name={r[0]} /></td><td>{r[1]}</td><td>{r[2]}</td><td style={{ color: 'var(--h-mut)' }}>{r[3]}</td>
                  <td><button className="hbtn sm pri" onClick={() => toast('Generated payslip')}>Generate</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="h-toolbar"><div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search payroll records…" /></div></div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Employee</th><th>Pay Period</th><th>Monthly Salary</th><th>Payable Amount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td><Emp name={r.name} sub={`${r.id} · ${r.dept}`} /></td>
                <td>December 2026</td>
                <td style={{ fontWeight: 600 }}>{inr(r.sal)}</td>
                <td style={{ fontWeight: 700, color: '#166534' }}>{inr(r.pay)}</td>
                <td><Pill text={r.status} kind={PK[r.status]} /></td>
                <td><div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" onClick={() => toast('View payslip')}>Payslip</button><button className="hbtn sm" onClick={() => toast('Edit')}>Edit</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div><Pager n={shown.length} /></div>
    </div>
  )
}

/* ===== shared mini-calendar (Dec 2026) ===== */
function HCalendar({ selected, onSelect }) {
  const y = 2026, m = 11
  const first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate()
  const grid = []
  for (let i = 0; i < first; i++) grid.push(null)
  for (let d = 1; d <= dim; d++) grid.push(d)
  const navBtn = { width: 28, height: 28, borderRadius: 8, border: '1px solid var(--h-mid)', background: '#fff', color: 'var(--h-ink)', cursor: 'pointer', fontWeight: 800 }
  return (
    <div className="card" style={{ padding: 20, alignSelf: 'start' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button style={navBtn}>‹</button>
          <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>December 2026</h3>
          <button style={navBtn}>›</button>
        </div>
        <span style={{ fontSize: 11, color: 'var(--h-light)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5 }}>Calendar View</span>
      </div>
      <div className="mini-calendar"><div className="cal-grid" style={{ gap: 6 }}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="cal-dow">{d}</div>)}
        {grid.map((d, i) => <div key={i} className={`cal-day ${!d ? 'empty' : ''} ${d === selected ? 'today' : ''}`} onClick={() => d && onSelect(d)}>{d || ''}</div>)}
      </div></div>
    </div>
  )
}

/* ===== ATTENDANCE MANAGEMENT ===== */
const ATT_LOGS = [
  ['Pragatheeswaran M', 'TES026', 'Web Developer', 'Software Development', '09:48 AM', '06:55 PM', '09:07', 'Present'],
  ['Suganya S', 'TES032', 'Web Developer', 'Software Development', '09:52 AM', '06:59 PM', '09:07', 'Present'],
  ['Sudarshanram KK', 'TES044', 'UI UX Designer', 'UI UX Design', '10:18 AM', '07:02 PM', '08:44', 'Late'],
  ['Suriya M', 'TES046', 'Team Lead', 'Software Development', '09:40 AM', '—', '—', 'Present'],
  ['Monica R', 'TES047', 'Web Developer', 'Software Development', '09:50 AM', '—', '—', 'Present'],
  ['Thariq Ahamed', 'TES012', 'BD Executive', 'Sales', '—', '—', '—', 'Absent'],
  ['Jemini Kannan S', 'TES050', 'Site Engineer', 'Execution', '10:05 AM', '01:30 PM', '03:25', 'Permission'],
]
export function HrmsAttendance() {
  const rows = useLiveRows('/hrms/attendance', attendanceRows, ATT_LOGS.map(r => ({ name: r[0], id: r[1], role: r[2], dept: r[3], in: r[4], out: r[5], hrs: r[6], status: r[7] })))
  const [filter, setFilter] = useState('all')
  const [day, setDay] = useState(22)
  const [q, setQ] = useState('')
  const stats = { Present: rows.filter(r => r.status === 'Present').length, Absent: rows.filter(r => r.status === 'Absent').length, Permission: rows.filter(r => r.status === 'Permission').length, Late: rows.filter(r => r.status === 'Late').length }
  const CARDS = [['Present', stats.Present, '#16a34a', 'checkcircle'], ['Absent', stats.Absent, '#ef4444', 'xcircle'], ['Permission', stats.Permission, '#8b5cf6', 'clock'], ['Late', stats.Late, '#eab308', 'clock']]
  const AK = { Present: 'green', Absent: 'red', Permission: 'violet', Late: 'amber' }
  let shown = rows
  if (filter !== 'all') shown = rows.filter(r => r.status === filter)
  if (q.trim()) shown = shown.filter(r => `${r.name} ${r.id} ${r.role} ${r.dept}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="hrms-scope">
      <HHead title="Attendance Management" sub="Monitor daily logs, select calendar dates, and manage leave/permission requests.">
        <button className="hbtn"><Icon name="download" size={14} /> Download PDF</button>
        <button className="hbtn"><Icon name="download" size={14} /> Download Excel</button>
      </HHead>
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {CARDS.map(([l, v, c, ic]) => (
          <div key={l} className="stat-card clk" onClick={() => setFilter(filter === l ? 'all' : l)} style={{ outline: filter === l ? `2px solid ${c}` : 'none' }}>
            <div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: c + '18' }}><Icon name={ic} size={18} color={c} /></div><div className="stat-trend-badge up" style={{ background: c + '18', color: c }}>Dec 22</div></div>
            <div><div className="stat-value">{v}</div><div className="stat-label">{l}</div></div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '320px minmax(0,1fr)', gap: 20, alignItems: 'start' }} className="h-att">
        <HCalendar selected={day} onSelect={setDay} />
        <div className="h-table-card">
          <div className="h-toolbar" style={{ padding: '12px 14px', margin: 0, borderBottom: '1px solid var(--h-line)' }}>
            <div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, ID, role or dept…" /></div>
            {filter !== 'all' && <button className="hbtn sm" onClick={() => setFilter('all')}><Icon name="x" size={13} /> Clear</button>}
          </div>
          <div className="h-table-wrap">
            <table className="h-table">
              <thead><tr><th>Emp ID</th><th>Name</th><th>Role</th><th>Department</th><th>Check In</th><th>Check Out</th><th>Work Hours</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{r.id}</td>
                    <td><Emp name={r.name} /></td>
                    <td>{r.role}</td><td>{r.dept}</td>
                    <td style={{ color: r.in === '—' ? 'var(--h-light)' : '#15803d', fontWeight: 600 }}>{r.in}</td>
                    <td style={{ color: r.out === '—' ? 'var(--h-light)' : '#15803d', fontWeight: 600 }}>{r.out}</td>
                    <td style={{ fontWeight: 600 }}>{r.hrs}</td>
                    <td><Pill text={r.status} kind={AK[r.status]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== LEAVE & PERMISSION DIRECTORY ===== */
const LEAVE_DIR = {
  leave: [
    ['Jemini Kannan S', 'Site Engineer', 'Execution', 'Casual Leave', '1 day', '12-12-2026', 'Personal work', 'Approved', 'On Leave'],
    ['Suganya S', 'Web Developer', 'Software Development', 'Sick Leave', '2 days', '04-12 → 05-12', 'Fever, need rest', 'Approved', 'On Leave'],
    ['Balasundharam', 'Supervisor', 'Execution', 'Earned Leave', '3 days', '20-12 → 22-12', 'Family function', 'Pending', 'Requested'],
  ],
  permission: [
    ['Ranganayagi S', 'Detailer', 'Design', 'Permission', '2 hrs', '08-12-2026', 'Bank work (10–12)', 'Approved', 'On Permission'],
    ['Monica R', 'Web Developer', 'Software Development', 'Permission', '2 hrs', '22-12-2026', 'Doctor visit (3–5)', 'Pending', 'Requested'],
  ],
}
export function HrmsLeave() {
  const [tab, setTab] = useState('leave')
  const [day, setDay] = useState(22)
  const rows = LEAVE_DIR[tab]
  return (
    <div className="hrms-scope">
      <HHead title="Leave & Permission Directory" sub="View employees currently on leave or out on permission, and manage requests." />
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', maxWidth: 560 }}>
        {[['leave', 'On Leave', LEAVE_DIR.leave.length, '#f59e0b', 'sun'], ['permission', 'On Permission', LEAVE_DIR.permission.length, '#8b5cf6', 'clock']].map(([k, l, n, c, ic]) => (
          <div key={k} className="stat-card clk" onClick={() => setTab(k)} style={{ outline: tab === k ? `2px solid ${c}` : 'none' }}>
            <div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: c + '18' }}><Icon name={ic} size={18} color={c} /></div></div>
            <div><div className="stat-value">{n}</div><div className="stat-label">{l}</div></div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '320px minmax(0,1fr)', gap: 20, alignItems: 'start' }} className="h-att">
        <HCalendar selected={day} onSelect={setDay} />
        <div className="h-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}>
            <div className="card-title">{tab === 'leave' ? 'Employees on Leave' : 'Employees on Permission'}: December 22, 2026</div>
          </div>
          <div className="h-table-wrap">
            <table className="h-table">
              <thead><tr><th>Employee</th><th>Type</th><th>Duration</th><th>Date Range</th><th>Reason</th><th>Manager</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td><Emp name={r[0]} sub={`${r[1]} • ${r[2]}`} /></td>
                    <td><Pill text={r[3]} kind={tab === 'leave' ? 'amber' : 'violet'} /></td>
                    <td style={{ fontWeight: 600 }}>{r[4]}</td>
                    <td>{r[5]}</td>
                    <td style={{ color: 'var(--h-mut)' }}>{r[6]}</td>
                    <td><Pill text={r[7]} kind={STATUS_KIND[r[7]] || 'gray'} /></td>
                    <td><Pill text={r[8]} kind={r[8] === 'Requested' ? 'amber' : tab === 'leave' ? 'amber' : 'violet'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== LEAVE & PERMISSION REQUESTS (APPROVALS) ===== */
const APPROVE = {
  leave: [
    ['Jemini Kannan S', 'Site Engineer', 'Casual Leave', '1 day', '12-12-2026', 'Personal work', 'Approved', 'Pending'],
    ['Suganya S', 'Web Developer', 'Sick Leave', '2 days', '04-12 → 05-12', 'Fever, need rest', 'Approved', 'Pending'],
    ['Balasundharam', 'Supervisor', 'Earned Leave', '3 days', '20-12 → 22-12', 'Family function', 'Pending', 'Pending'],
  ],
  permission: [
    ['Ranganayagi S', 'Detailer', 'Permission', '2 hrs', '08-12-2026', 'Bank work (10–12)', 'Approved', 'Pending'],
    ['Monica R', 'Web Developer', 'Permission', '2 hrs', '22-12-2026', 'Doctor visit (3–5)', 'Pending', 'Pending'],
  ],
}
export function HrmsApprovals() {
  const [tab, setTab] = useState('leave')
  const rows = APPROVE[tab]
  return (
    <div className="hrms-scope">
      <HHead title="Leave & Permission Requests" sub="Manage and track employee leave and permission requests." />
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', maxWidth: 560 }}>
        {[['leave', 'Leave Requests', APPROVE.leave.length, '#f59e0b', '#fffbeb', 'sun'], ['permission', 'Permission Requests', APPROVE.permission.length, '#8b5cf6', '#f5f3ff', 'clock']].map(([k, l, n, c, bg, ic]) => (
          <div key={k} className="stat-card clk" onClick={() => setTab(k)} style={{ outline: tab === k ? `2px solid ${c}` : 'none' }}>
            <div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: bg }}><Icon name={ic} size={20} color={c} /></div></div>
            <div><div className="stat-value">{n}</div><div className="stat-label">{l}</div><div className="stat-sub">pending review</div></div>
          </div>
        ))}
      </div>
      <div className="h-table-card">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)' }}>
          <div className="card-title">{tab === 'permission' ? 'Pending Permission Requests' : 'Pending Leave Requests'}</div>
        </div>
        <div className="h-table-wrap">
          <table className="h-table">
            <thead><tr><th>Employee</th><th>Type</th><th>Duration</th><th>Date Range</th><th>Reason</th><th>Manager</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td><Emp name={r[0]} sub={r[1]} /></td>
                  <td><Pill text={r[2]} kind={tab === 'leave' ? 'amber' : 'violet'} /></td>
                  <td style={{ fontWeight: 600 }}>{r[3]}</td>
                  <td>{r[4]}</td>
                  <td style={{ color: 'var(--h-mut)' }}>{r[5]}</td>
                  <td><Pill text={r[6]} kind={STATUS_KIND[r[6]] || 'gray'} /></td>
                  <td><Pill text={r[7]} kind={STATUS_KIND[r[7]] || 'gray'} /></td>
                  <td><div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" style={{ color: '#15803d' }} onClick={() => toast('Approved')}>Approve</button><button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Rejected', 'info')}>Reject</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ===== COMPANY ASSETS ===== */
const ASSETS = [
  ['MacBook Pro M2 14"', 'MBP-2024-001', 'Laptop', 'C02X１23ABCD', 'Suriya M', 'Assigned'],
  ['ID Card', 'ID-021', 'ID Card', 'ID021', 'Monica R', 'Assigned'],
  ['Dell UltraSharp 27"', 'MON-2024-014', 'Monitor', 'CN-0J1K2L', 'Suganya S', 'Assigned'],
  ['Mobile with SIM', 'SIM-2024-008', 'Mobile with SIM', '8938xxxxxx', 'Thariq Ahamed', 'Assigned'],
  ['HP ProBook 450', 'HPB-2023-030', 'Laptop', '5CD1234XYZ', '—', 'Available'],
  ['ID Card', 'ID-044', 'ID Card', 'ID044', 'Sudarshanram KK', 'Assigned'],
]
const ASSET_ICON = { Laptop: ['build', '#4299e1', '#ebf4fd'], 'ID Card': ['id', '#4caa17', '#f1f9ee'], Monitor: ['grid', '#6366f1', '#eef2ff'], 'Mobile with SIM': ['receipt', '#c2410c', '#fff7ed'], 'SIM Card': ['receipt', '#c2410c', '#fff7ed'] }
export function HrmsAssets() {
  const rows = ASSETS.map(a => ({ name: a[0], id: a[1], type: a[2], serial: a[3], emp: a[4], status: a[5] }))
  const [q, setQ, shown] = useSearch(rows, ['name', 'id', 'serial', 'emp'])
  const total = rows.length, assigned = rows.filter(r => r.status === 'Assigned').length
  const TILE = [['Total Assets', total, '#1d4ed8', '#eff6ff', 'cube'], ['Assigned', assigned, '#15803d', '#f0fdf4', 'checkcircle'], ['Available', total - assigned, '#d97706', '#fffbeb', 'box']]
  return (
    <div className="hrms-scope">
      <HHead title="Company Assets" sub="Track IT equipment and ID cards assigned to employees.">
        <button className="hbtn pri" onClick={() => toast('Add Asset')}><Icon name="plus" size={15} color="#fff" /> Add Asset</button>
      </HHead>
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(3,1fr)', maxWidth: 680 }}>
        {TILE.map(([l, v, c, bg, ic]) => (
          <div key={l} className="stat-card"><div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: bg }}><Icon name={ic} size={20} color={c} /></div></div><div><div className="stat-value">{v}</div><div className="stat-label">{l}</div></div></div>
        ))}
      </div>
      <div className="h-toolbar"><div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, asset ID, employee ID, serial no…" /></div></div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Asset</th><th>Type</th><th>Serial No</th><th>Assigned To</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {shown.map((r, i) => {
              const ic = ASSET_ICON[r.type] || ['cube', '#64748b', '#f1f5f9']
              return (
                <tr key={i}>
                  <td><div className="h-emp"><span className="h-av" style={{ background: ic[2], color: ic[1], borderRadius: 10 }}><Icon name={ic[0]} size={16} color={ic[1]} /></span><div><div className="h-emp-nm">{r.name}</div><div className="h-emp-sub">{r.id}</div></div></div></td>
                  <td>{r.type}</td><td style={{ color: 'var(--h-mut)' }}>{r.serial}</td>
                  <td>{r.emp === '—' ? <span className="h-emp-sub">Unassigned</span> : r.emp}</td>
                  <td><Pill text={r.status} kind={r.status === 'Assigned' ? 'green' : 'amber'} /></td>
                  <td><div style={{ display: 'flex', gap: 6 }}><button className="hbtn sm" onClick={() => toast('Edit')}>Edit</button><button className="hbtn sm" style={{ color: '#dc2626' }} onClick={() => toast('Delete', 'info')}>Delete</button></div></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div></div>
    </div>
  )
}

/* ===== ANNOUNCEMENTS ===== */
const ANN = [
  ['Upcoming Holiday Schedule', 'General', 'Low', 'The office will remain closed on 25th Dec for Christmas and 1st Jan for New Year. Plan your work accordingly.', 'Vimal R', '20-12-2026'],
  ['Payroll Processed — December', 'HR', 'Medium', 'December salaries have been processed and will reflect in your accounts by 31st Dec. Payslips are available in the ERM portal.', 'Balasundharam', '18-12-2026'],
  ['Annual Day Celebration', 'Event', 'High', 'Join us for the Tesco Structures Annual Day on 15th Jan at the Chennai Trade Centre. RSVP via the HR team.', 'Monica R', '15-12-2026'],
]
const PRI_KIND = { Low: 'green', Medium: 'amber', High: 'red', Critical: 'red' }
export function HrmsAnnouncements() {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const rows = useLiveRows('/hrms/announcements', announcementRows, ANN)
  const cats = ['All', ...Array.from(new Set(rows.map(a => a[1])))]
  let shown = cat === 'All' ? rows : rows.filter(a => a[1] === cat)
  if (q.trim()) shown = shown.filter(a => (a[0] + a[3]).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="hrms-scope">
      <HHead title="Company Announcements" sub="Stay updated with the latest news and updates across the organization.">
        <button className="hbtn pri" onClick={() => toast('New Announcement')}><Icon name="plus" size={15} color="#fff" /> New Announcement</button>
      </HHead>
      <div className="h-toolbar">
        <div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search announcements…" /></div>
        <div className="h-tabs">{cats.map(c => <button key={c} className={`h-tab ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {shown.map((a, i) => (
          <div key={i} className="card" style={{ borderLeft: `4px solid ${a[2] === 'High' ? '#ef4444' : a[2] === 'Medium' ? '#f59e0b' : '#43a047'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Pill text={a[1]} kind="blue" /><Pill text={a[2]} kind={PRI_KIND[a[2]]} />
              </div>
              <span className="h-emp-sub">{a[5]}</span>
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{a[0]}</div>
            <p style={{ fontSize: 13.5, color: 'var(--h-mut)', lineHeight: 1.6, marginBottom: 12 }}>{a[3]}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid var(--h-line)', paddingTop: 10 }}>
              <span className="h-av" style={{ width: 28, height: 28, fontSize: 11, background: avColor(a[4]) }}>{initials(a[4])}</span>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>{a[4]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ===== COMPLAINT REGISTER ===== */
const COMPLAINTS = [
  ['TES032', 'Suganya S', 'Broken AC on Floor 3', 'High', '20-12-2026', 'Open'],
  ['TES026', 'Pragatheeswaran M', 'Slow office Wi-Fi', 'Medium', '18-12-2026', 'In Progress'],
  ['TES050', 'Jemini Kannan S', 'Request for ergonomic chair', 'Low', '15-12-2026', 'Resolved'],
  ['TES012', 'Thariq Ahamed', 'Parking allocation issue', 'Medium', '12-12-2026', 'Open'],
]
export function HrmsComplaint() {
  const rows = COMPLAINTS.map(c => ({ id: c[0], name: c[1], subject: c[2], pri: c[3], date: c[4], status: c[5] }))
  const [pri, setPri] = useState('')
  const [q, setQ] = useState('')
  let shown = rows
  if (pri) shown = shown.filter(r => r.pri === pri)
  if (q.trim()) shown = shown.filter(r => (r.name + r.subject).toLowerCase().includes(q.toLowerCase()))
  const SK = { Open: 'red', 'In Progress': 'amber', Resolved: 'green' }
  return (
    <div className="hrms-scope">
      <HHead title="Employee Feedback & Complaints" sub="Review and manage issues raised by the team." />
      <div className="h-toolbar">
        <div className="h-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search feedback…" /></div>
        <select className="h-select" value={pri} onChange={e => setPri(e.target.value)}><option value="">All Priorities</option><option>Low</option><option>Medium</option><option>High</option></select>
      </div>
      <div className="h-table-card"><div className="h-table-wrap">
        <table className="h-table">
          <thead><tr><th>Emp ID</th><th>Employee</th><th>Subject</th><th>Priority</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 700 }}>{r.id}</td>
                <td><Emp name={r.name} /></td>
                <td>{r.subject}</td>
                <td><Pill text={r.pri} kind={PRI_KIND[r.pri]} /></td>
                <td style={{ color: 'var(--h-mut)' }}>{r.date}</td>
                <td><Pill text={r.status} kind={SK[r.status]} /></td>
                <td><button className="hbtn sm" onClick={() => toast('View complaint')}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div></div>
    </div>
  )
}

/* ===== REPORTS CENTER ===== */
const REPORT_TYPES = [
  ['employee', 'Employee Master', 'Full workforce headcount, department distribution and status overview.', 'id', '#4299e1'],
  ['attendance', 'Attendance Report', 'Late arrivals, leaves, permissions and daily attendance patterns.', 'clock', '#43a047'],
]
export function HrmsReports() {
  const [rid, setRid] = useState('attendance')
  const active = REPORT_TYPES.find(r => r[0] === rid)
  const SUMMARY = [['Total Present', 101, '#16a34a', '#f0fdf4', 'checkcircle'], ['Late Arrivals', 6, '#eab308', '#fffbeb', 'clock'], ['Permission', 3, '#8b5cf6', '#f5f3ff', 'clock'], ['Absent Days', 27, '#ef4444', '#fef2f2', 'xcircle'], ['Total Employees', 128, '#3b82f6', '#eff6ff', 'users']]
  return (
    <div className="hrms-scope">
      <HHead title="Reports Center" sub="Generate full calendar date-based HR reports.">
        <button className="hbtn pri" onClick={() => toast('Generating PDF…')}><Icon name="download" size={14} color="#fff" /> Export PDF</button>
      </HHead>
      <div style={{ display: 'grid', gridTemplateColumns: '240px minmax(0,1fr)', gap: 24, alignItems: 'start' }} className="h-reports">
        <div className="card" style={{ padding: 8, alignSelf: 'start' }}>
          <div style={{ padding: '12px 14px 8px', borderBottom: '1px solid var(--h-line)', marginBottom: 6 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--h-light)', textTransform: 'uppercase', letterSpacing: .8 }}>Report Type</div>
          </div>
          {REPORT_TYPES.map(([id, l, d, ic, c]) => {
            const on = rid === id
            return (
              <div key={id} onClick={() => setRid(id)} style={{ display: 'flex', gap: 10, padding: 11, borderRadius: 10, cursor: 'pointer', background: on ? 'var(--h-primary-light)' : 'transparent', marginBottom: 2 }}>
                <span style={{ width: 32, height: 32, borderRadius: 9, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? c + '20' : '#f1f5f9' }}><Icon name={ic} size={16} color={on ? c : '#64748b'} /></span>
                <div><div style={{ fontSize: 13, fontWeight: on ? 700 : 600, color: on ? c : 'var(--h-ink)' }}>{l}</div><div style={{ fontSize: 10, color: 'var(--h-light)', marginTop: 1 }}>Date Range report</div></div>
              </div>
            )
          })}
          <div style={{ padding: '14px 10px 6px', borderTop: '1px solid var(--h-line)', marginTop: 8 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--h-light)', textTransform: 'uppercase', letterSpacing: .8, marginBottom: 10 }}>Date Range</div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--h-light)', marginBottom: 4 }}>From Date</label>
            <input type="date" className="h-input" defaultValue="2026-12-01" style={{ marginBottom: 12 }} />
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--h-light)', marginBottom: 4 }}>To Date</label>
            <input type="date" className="h-input" defaultValue="2026-12-22" />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="stats-row">
            {SUMMARY.map(([l, v, c, bg, ic]) => (
              <div key={l} className="stat-card"><div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: bg }}><Icon name={ic} size={20} color={c} /></div></div><div><div className="stat-value">{v}</div><div className="stat-label">{l}</div></div></div>
            ))}
          </div>
          <div className="h-table-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Detailed {active[1]} Data · Dec 2026</div></div>
            <div className="h-table-wrap"><table className="h-table">
              <thead><tr><th>Emp ID</th><th>Name</th><th>Department</th><th>Present</th><th>Late</th><th>Absent</th><th>Work Hrs</th></tr></thead>
              <tbody>
                {[['TES026', 'Pragatheeswaran M', 'Software Development', 20, 1, 1, '181:20'], ['TES032', 'Suganya S', 'Software Development', 21, 0, 1, '189:05'], ['TES044', 'Sudarshanram KK', 'UI UX Design', 19, 3, 0, '170:40'], ['TES050', 'Jemini Kannan S', 'Execution', 18, 2, 2, '162:15']].map((r, i) => (
                  <tr key={i}><td style={{ fontWeight: 700 }}>{r[0]}</td><td><Emp name={r[1]} /></td><td>{r[2]}</td><td style={{ color: '#15803d', fontWeight: 600 }}>{r[3]}</td><td style={{ color: '#b45309' }}>{r[4]}</td><td style={{ color: '#dc2626' }}>{r[5]}</td><td style={{ fontWeight: 600 }}>{r[6]}</td></tr>
                ))}
              </tbody>
            </table></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== GLOBAL SETTINGS ===== */
export function HrmsSettings() {
  const [sec, setSec] = useState('notifications')
  const [notif, setNotif] = useState({ email: true, inApp: true, announcement: true, sms: false })
  const NAV = [['notifications', 'Notifications', 'bell'], ['security', 'Security & Privacy', 'shield']]
  const NOTIF = [['email', 'Email Notifications', 'Daily digests and priority alerts via email.'], ['inApp', 'In-App Notifications', 'Notification bell in the top bar.'], ['announcement', 'Announcement Notifications', 'Alert me when HR posts a new announcement.'], ['sms', 'SMS Alerts', 'Critical alerts sent to your phone.']]
  return (
    <div className="hrms-scope">
      <HHead title="Global Settings" sub="Configure your personal preferences and system-wide configurations." />
      <div style={{ display: 'grid', gridTemplateColumns: '280px minmax(0,1fr)', gap: 24, alignItems: 'start' }} className="h-settings">
        <div className="card" style={{ padding: 12, alignSelf: 'start' }}>
          {NAV.map(([id, l, ic]) => (
            <div key={id} onClick={() => setSec(id)} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '12px 12px', borderRadius: 10, cursor: 'pointer', background: sec === id ? 'var(--h-primary-light)' : 'transparent' }}>
              <Icon name={ic} size={18} color={sec === id ? 'var(--h-primary-dark)' : 'var(--h-mut)'} />
              <span style={{ fontWeight: sec === id ? 700 : 500, color: sec === id ? 'var(--h-primary-dark)' : 'var(--h-ink)', fontSize: 14 }}>{l}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: 30 }}>
          {sec === 'notifications' && <>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Notification Preferences</h2>
            {NOTIF.map(([k, t, d]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--h-line)' }}>
                <div><div style={{ fontWeight: 700, fontSize: 14 }}>{t}</div><div className="h-emp-sub" style={{ marginTop: 3 }}>{d}</div></div>
                <span onClick={() => setNotif(n => ({ ...n, [k]: !n[k] }))} style={{ width: 44, height: 24, borderRadius: 999, background: notif[k] ? 'var(--h-primary)' : '#cbd5e1', position: 'relative', cursor: 'pointer', flex: 'none' }}>
                  <span style={{ position: 'absolute', top: 3, left: notif[k] ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'all .2s' }} />
                </span>
              </div>
            ))}
            <button className="hbtn pri" style={{ marginTop: 22 }} onClick={() => toast('Settings saved')}><Icon name="check" size={14} color="#fff" /> Save Changes</button>
          </>}
          {sec === 'security' && <>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Security Settings</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 440 }}>
              <div className="h-field"><label>Current Password</label><input type="password" placeholder="••••••••" /></div>
              <div className="h-field"><label>New Password</label><input type="password" placeholder="At least 6 characters" /></div>
              <div className="h-field"><label>Confirm New Password</label><input type="password" placeholder="Re-enter new password" /></div>
            </div>
            <button className="hbtn pri" style={{ marginTop: 22 }} onClick={() => toast('Password updated')}><Icon name="lock" size={14} color="#fff" /> Update Password</button>
          </>}
        </div>
      </div>
    </div>
  )
}

/* ===== NEW EMPLOYEE (stepper) ===== */
const STEPS = [['User Information', 'id'], ['Employment Information', 'wallet'], ['Education Information', 'doc'], ['Submit', 'check']]
export function HrmsNewEmployee() {
  const [step, setStep] = useState(0)
  const F = ({ label, req, type = 'text', ph, span, opts }) => (
    <div className={`h-field ${span === 2 ? 'wide' : ''}`}>
      <label>{req && <span className="req">*</span>}{label}</label>
      {opts ? <select>{opts.map(o => <option key={o}>{o}</option>)}</select> : <input type={type} placeholder={ph} />}
    </div>
  )
  return (
    <div className="hrms-scope">
      <HHead title="Add New Employee" sub="Register a new team member in the HRMS directory." />
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20, alignItems: 'start' }} className="h-newemp">
        <div className="h-form-card" style={{ padding: 16 }}>
          {STEPS.map(([l, ic], i) => (
            <div key={i} onClick={() => setStep(i)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 10px', borderRadius: 10, cursor: 'pointer', background: step === i ? 'var(--h-primary-light)' : 'transparent' }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: i < step ? 'var(--h-primary)' : step === i ? 'var(--h-primary)' : '#e2e8f0', color: i <= step ? '#fff' : '#64748b', flex: 'none' }}>
                {i < step ? <Icon name="check" size={15} color="#fff" /> : <Icon name={ic} size={15} color={step === i ? '#fff' : '#64748b'} />}
              </span>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: step === i ? 'var(--h-primary-dark)' : 'var(--h-ink)' }}>{l}</span>
            </div>
          ))}
        </div>
        <div className="h-form-card">
          <div className="h-form-sec">{STEPS[step][0]}</div>
          {step === 0 && <div className="h-grid">
            <F label="First Name" req ph="Enter first name" /><F label="Last Name" req ph="Enter last name" />
            <F label="Username" req ph="Enter username" /><F label="Password" req type="password" ph="Enter password" />
            <F label="Email" req type="email" ph="Enter email address" /><F label="Phone" req ph="Enter phone number" />
            <F label="Date of Birth" type="date" /><F label="Gender" opts={['Select', 'Male', 'Female', 'Other']} />
            <F label="Blood Group" opts={['Select', 'A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-', 'AB-']} /><F label="Street" ph="Enter street address" />
            <F label="City" ph="Enter city" /><F label="State" ph="Enter state" />
          </div>}
          {step === 1 && <div className="h-grid">
            <F label="Employee ID" req ph="e.g. TES-051" /><F label="Department" req opts={['Select', 'Software Development', 'Execution', 'Sales', 'Design', 'Finance']} />
            <F label="Designation" req opts={['Select', 'Web Developer', 'Site Engineer', 'BD Executive', 'Detailer']} /><F label="Manager" opts={['Select', 'Suriya M', 'Vimal R', 'Praveenraja P']} />
            <F label="Joining Date" type="date" req /><F label="Monthly Salary" req ph="Enter salary" />
            <F label="Employment Type" opts={['Full Time', 'Part Time', 'Contract', 'Intern']} /><F label="Work Location" opts={['Head Office', 'Chennai', 'On Site']} />
          </div>}
          {step === 2 && <div className="h-grid">
            <F label="University" ph="Enter university name" /><F label="Field of Study" ph="e.g. Computer Science" />
            <F label="Degree" opts={['Select', 'B.E', 'B.Tech', 'B.Sc', 'M.E', 'MBA', 'Diploma']} /><F label="Year of Passing" ph="e.g. 2022" />
            <F label="PF Account Number" ph="e.g. KA/BNG/0000000" /><F label="UAN" ph="12-digit UAN" />
          </div>}
          {step === 3 && <div className="h-empty" style={{ padding: '30px 0' }}>
            <Icon name="checkcircle" size={34} color="#16a34a" />
            <p>Ready to submit</p><div className="sub">Review the details on previous steps, then create the employee record.</div>
          </div>}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
            <button className="hbtn" disabled={step === 0} onClick={() => setStep(s => s - 1)}>Back</button>
            {step < 3
              ? <button className="hbtn pri" onClick={() => setStep(s => s + 1)}>Next <Icon name="chev" size={14} color="#fff" /></button>
              : <button className="hbtn pri" onClick={() => toast('Employee created')}><Icon name="check" size={14} color="#fff" /> Create Employee</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== LIVE TRACKING ===== */
const FIELD = [
  ['Jemini Kannan S', 'Site Engineer', 'OMR Tech Park', 'Active', '2 min ago', '28%', '34%', '#16a34a'],
  ['Thariq Ahamed', 'BD Executive', 'Hosur Industrial Area', 'Active', '5 min ago', '58%', '52%', '#16a34a'],
  ['Madhan Kumar', 'BD Executive', 'Coimbatore', 'Idle', '22 min ago', '72%', '40%', '#f59e0b'],
  ['Balasundharam', 'Supervisor', 'Ashok Nagar Villa', 'Active', '1 min ago', '42%', '70%', '#16a34a'],
  ['Ranganayagi S', 'Detailer', 'Location off', 'Offline', '1 hr ago', '80%', '22%', '#94a3b8'],
]
export function HrmsLiveTracking() {
  return (
    <div className="hrms-scope">
      <HHead title="Live Tracking" sub="Real-time location of field staff · auto-refreshes every 30s">
        <button className="hbtn" onClick={() => toast('Refreshed', 'info')}><Icon name="refresh" size={14} /> Refresh</button>
      </HHead>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 16, alignItems: 'start' }} className="h-track">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ position: 'relative', height: 560, background: 'linear-gradient(135deg,#eef2f0,#e8f5e9,#eff6ff)' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#dbe2ea 1px,transparent 1px),linear-gradient(90deg,#dbe2ea 1px,transparent 1px)', backgroundSize: '40px 40px', opacity: .7 }} />
            {FIELD.map((f, i) => (
              <span key={i} style={{ position: 'absolute', left: f[5], top: f[6] }}>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ background: '#fff', borderRadius: 8, padding: '3px 8px', fontSize: 11, fontWeight: 700, boxShadow: '0 2px 6px rgba(0,0,0,.15)', whiteSpace: 'nowrap', marginBottom: 3 }}>{f[0].split(' ')[0]}</span>
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: f[7], border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,.3)' }} />
                </span>
              </span>
            ))}
            <div style={{ position: 'absolute', left: 16, bottom: 16, background: '#fff', borderRadius: 10, padding: '10px 14px', boxShadow: '0 2px 8px rgba(0,0,0,.12)', fontSize: 12.5, fontWeight: 700, display: 'flex', gap: 16 }}>
              <span style={{ color: '#16a34a' }}>● 3 active</span><span style={{ color: '#f59e0b' }}>● 1 idle</span><span style={{ color: '#94a3b8' }}>● 1 offline</span>
            </div>
          </div>
        </div>
        <div className="h-table-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Field Staff <span className="h-badge gray">{FIELD.length}</span></div></div>
          <div>
            {FIELD.map((f, i) => (
              <div key={i} style={{ display: 'flex', gap: 11, padding: '13px 16px', borderBottom: '1px solid var(--h-line)' }}>
                <span className="h-av" style={{ background: avColor(f[0]) }}>{initials(f[0])}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="h-emp-nm">{f[0]}</span><Pill text={f[3]} kind={f[3] === 'Active' ? 'green' : f[3] === 'Idle' ? 'amber' : 'gray'} /></div>
                  <div className="h-emp-sub">{f[1]}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 12, color: 'var(--h-mut)' }}><Icon name="pin" size={12} /> {f[2]} · {f[4]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== DAILY ROUTES ===== */
const ROUTES = [
  ['Thariq Ahamed', 'BD Executive', 5, '48 km', '08:40 AM', '06:10 PM', ['Office HQ', 'Hosur Client', 'Lunch — Hosur', 'Site Visit — PEB', 'Office HQ']],
  ['Madhan Kumar', 'BD Executive', 4, '62 km', '09:10 AM', '05:50 PM', ['Office HQ', 'Coimbatore Lead', 'Vendor Meeting', 'Office HQ']],
  ['Jemini Kannan S', 'Site Engineer', 3, '21 km', '09:00 AM', '06:30 PM', ['Office HQ', 'OMR Tech Park', 'Office HQ']],
]
export function HrmsDailyRoutes() {
  const [sel, setSel] = useState(0)
  const r = ROUTES[sel]
  return (
    <div className="hrms-scope">
      <HHead title="Daily Routes" sub="Track field staff movement and visit history by day.">
        <input type="date" className="h-select" defaultValue="2026-12-22" />
      </HHead>
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 16, alignItems: 'start' }} className="h-track">
        <div className="h-table-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Staff on field</div></div>
          {ROUTES.map((rr, i) => (
            <div key={i} onClick={() => setSel(i)} style={{ display: 'flex', gap: 11, padding: '13px 16px', borderBottom: '1px solid var(--h-line)', cursor: 'pointer', background: sel === i ? 'var(--h-primary-light)' : 'transparent' }}>
              <span className="h-av" style={{ background: avColor(rr[0]) }}>{initials(rr[0])}</span>
              <div style={{ flex: 1 }}><div className="h-emp-nm">{rr[0]}</div><div className="h-emp-sub">{rr[1]}</div>
                <div style={{ marginTop: 4, fontSize: 12, color: 'var(--h-mut)' }}>{rr[2]} stops · {rr[3]}</div></div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-header"><div><div className="card-title">{r[0]} — Route</div><div className="card-subtitle">{r[4]} → {r[5]} · {r[2]} stops · {r[3]}</div></div></div>
          <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: 'var(--h-mid)' }} />
            {r[6].map((stop, i) => (
              <div key={i} style={{ position: 'relative', paddingBottom: 22 }}>
                <span style={{ position: 'absolute', left: -24, top: 2, width: 16, height: 16, borderRadius: '50%', background: i === 0 || i === r[6].length - 1 ? 'var(--h-primary)' : '#fff', border: `2px solid var(--h-primary)` }} />
                <div style={{ fontWeight: 700, fontSize: 14 }}>{stop}</div>
                <div className="h-emp-sub">{['08:40 AM', '10:15 AM', '01:00 PM', '03:30 PM', '06:10 PM'][i] || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
