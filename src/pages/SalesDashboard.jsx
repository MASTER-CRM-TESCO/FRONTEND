import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { Dropdown } from '../lib/ui.jsx'
import { getSalesRole, COORDINATORS, MANAGERS } from '../lib/role.js'
import { api } from '../lib/api.js'

// Fetch live dashboard KPIs from the backend (null until/unless reachable).
function useLiveDash() {
  const [live, setLive] = useState(null)
  useEffect(() => {
    let active = true
    api.get('/sales/dashboard').then((r) => { if (active && r && r.success) setLive(r) }).catch(() => {})
    return () => { active = false }
  }, [])
  return live
}
const money = (v) => '₹' + Number(v || 0).toLocaleString('en-IN')
// Replace a stat row's value (index 1) when a live number exists for its label.
const overlay = (arr, m) => arr.map((row) => (row[0] in m && m[row[0]] != null ? [row[0], String(m[row[0]]), ...row.slice(2)] : row))

// Pastel tint palette — mirrors the real Sales portals' stat-card tints
const C = {
  slate: '#64748b', amber: '#f59e0b', orange: '#f97316', blue: '#2563eb',
  sky: '#0ea5e9', red: '#ef4444', cyan: '#06b6d4', green: '#16a34a',
  emerald: '#10b981', violet: '#7c3aed', indigo: '#6366f1', purple: '#a855f7', gray: '#94a3b8',
}

/* ───────── Coordinator dashboard data (matches Sales Coordinator CRM) ───────── */
const LEADS = [
  ['Total Leads', '105', 'All leads in system', 'users', 'slate'],
  ['Unassigned Leads', '68', 'Not yet assigned', 'userx', 'amber'],
  ['New Leads', '96', 'Freshly received', 'sparkles', 'blue'],
  ['Hot Leads', '2', 'High conversion chance', 'flame', 'red'],
  ['Warm Leads', '6', 'Nurturing in progress', 'thermo', 'amber'],
  ['Cold Leads', '0', 'Need re-engagement', 'snow', 'sky'],
  ['Appt. Fixed', '0', 'Appointments booked', 'calcheck', 'green'],
  ['Quotation Send', '6', 'Quotations prepared', 'doc', 'purple'],
  ['Order Confirmed', '1', 'Confirmed orders', 'checkcircle', 'green'],
  ['Junk', '0', 'Marked as junk', 'trash', 'slate'],
  ['Overdue', '71', 'Follow-up passed', 'clock', 'red'],
]
const APPTS = [
  ['Total Appointments', '0', 'All scheduled appointments', 'cal', 'indigo'],
  ['Completed Appointments', '0', 'Successfully completed', 'checkcircle', 'green'],
]
const QUOTES = [
  ['Requested Quotations', '0', 'Draft & initial requests', 'doc', 'indigo'],
  ['Pending Quotations', '4', 'Awaiting client/mgr approval', 'clock', 'amber'],
  ['Completed Quotations', '6', 'Prepared & sent to clients', 'send', 'sky'],
  ['Approved Quotations', '2', 'Accepted quotations', 'thumbup', 'green'],
]
const PAYS = [
  ['Total Collected', '₹1.28 Lakhs', 'Total Collected', 'checkcircle', 'green'],
  ['Upcoming Dues', '₹0', 'Upcoming Dues', 'clock', 'blue'],
  ['Pending Payments', '₹0', 'Pending Payments', 'alert', 'amber'],
  ['Overdue Payments', '₹0', 'Overdue Payments', 'xcircle', 'red'],
]

/* ───────── Manager dashboard data (matches SALES MANAGER WEB) ───────── */
const MGR_LEADS = [
  ['Total Leads', '23', 'All leads in system', 'users', 'violet'],
  ['Unassigned Leads', '68', 'Not yet assigned', 'userx', 'amber'],
  ['New Leads', '20', 'Freshly received', 'users', 'blue'],
  ['Hot Leads', '4', 'High conversion chance', 'flame', 'red'],
  ['Warm Leads', '6', 'Nurturing in progress', 'thermo', 'orange'],
  ['Cold Leads', '3', 'Need re-engagement', 'snow', 'sky'],
  ['Overdue', '7', 'Follow-up passed', 'clock', 'red'],
  ['Junk', '0', 'Unqualified leads', 'trash', 'slate'],
]
const MGR_APPTS = [
  ['Total Appointments', '2', 'Scheduled this month', 'cal', 'blue'],
  ['Total Visit Planned', '1', 'Planned site visits', 'activity', 'violet'],
  ['Appointment Complete', '1', '+0 Completed Today', 'users', 'green'],
  ['Total Visit Completed', '0', 'Done this week', 'checkcircle', 'amber'],
  ['Rescheduled Appointment', '0', 'Needs follow-up', 'clock', 'slate'],
]
const MGR_QUOTES = [
  ['Requested Quotation', '5', 'New requests this week', 'doc', 'blue'],
  ['Pending Quotation', '3', 'Awaiting approval', 'clock', 'orange'],
  ['Approved Quotation', '2', 'Signed this month', 'checkcircle', 'green'],
]
const MGR_ORDER = [
  ['Order Confirmation', '1', 'Documents & filing', 'folder', 'amber'],
]
const MGR_PIPE = [
  ['Sales Pipeline Value', '₹11.4 Cr', 'Active opportunities', 'doc', 'orange'],
  ['Order Closed', '1', '+0 Closed Today', 'flame', 'amber'],
  ['Order Confirmed', '1', 'Successfully closed', 'checkcircle', 'green'],
]
const MGR_PAY = [
  ['Total Collected', '₹0', 'Amount received', 'checkcircle', 'green'],
  ['Upcoming Dues', '₹0', 'Due this month', 'clock', 'blue'],
  ['Pending Payments', '₹0', 'Awaiting clearance', 'alert', 'orange'],
  ['Overdue Payments', '₹0', 'Past due date', 'xcircle', 'red'],
]

/* ───────── Sales Head — Managers Overview table ───────── */
const MGR_ROWS = [
  ['Agsal A', '18', '2', '1', '3', '1', '5', '₹8.6 Cr', '₹1.2 L'],
  ['Akash', '14', '1', '0', '2', '0', '4', '₹5.3 Cr', '₹0'],
  ['Indhumathi', '21', '3', '2', '4', '1', '6', '₹9.1 Cr', '₹1.28 L'],
  ['Madhan', '11', '0', '0', '1', '0', '3', '₹3.2 Cr', '₹0'],
  ['Megana', '9', '1', '0', '2', '0', '2', '₹2.1 Cr', '₹0'],
  ['Mohamed Thariq', '16', '2', '1', '3', '0', '4', '₹6.4 Cr', '₹0'],
  ['Praveenraja P', '23', '4', '2', '5', '1', '7', '₹11.4 Cr', '₹0'],
  ['Saravanan', '37', '5', '3', '6', '1', '8', '₹14.2 Cr', '₹1.28 L'],
]
const SCOPE = { 'All Managers': '105', 'All Coordinators': '105', Saravanan: '37', 'Praveenraja P': '23', Indhumathi: '21', 'Agsal A': '18', Akash: '14', Madhan: '11', 'Megana B': '9', Megana: '9', 'Mohamed Thariq': '16', 'Ilam parithi': '12' }

/* working From/To date range picker */
function DateRange() {
  const [from, setFrom] = useState('2026-11-21')
  const [to, setTo] = useState('2026-12-21')
  return (
    <>
      <label className="sd-date date-pick">
        <span className="sd-date-l">From</span>
        <span className="sd-date-v"><Icon name="cal" size={14} />
          <input type="date" className="sd-date-inp lg" value={from} max={to} onClick={e => e.currentTarget.showPicker?.()} onChange={e => setFrom(e.target.value)} />
        </span>
      </label>
      <label className="sd-date date-pick">
        <span className="sd-date-l">To</span>
        <span className="sd-date-v"><Icon name="cal" size={14} />
          <input type="date" className="sd-date-inp lg" value={to} min={from} onClick={e => e.currentTarget.showPicker?.()} onChange={e => setTo(e.target.value)} />
        </span>
      </label>
    </>
  )
}

function Stat({ d }) {
  const [label, val, sub, icon, tint] = d
  const c = C[tint] || C.slate
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24' }}>
      <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
      <div className="statc-v">{val}</div>
      <div className="statc-s">{sub}</div>
    </div>
  )
}
function Section({ title, items, cols, bar }) {
  return (
    <>
      <h2 className="sd-h">{bar && <span className="sd-h-bar" />}{title}</h2>
      <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {items.map((d, i) => <Stat d={d} key={i} />)}
      </div>
    </>
  )
}

/* Coordinator layout — Leads Overview / Appointments / Quotations / Payments (plain titles) */
function CoordinatorSections({ live }) {
  let leads = LEADS, appts = APPTS, quotes = QUOTES, pays = PAYS
  if (live) {
    leads = overlay(LEADS, { 'Total Leads': live.leads.total, 'Unassigned Leads': live.leads.unassigned, 'New Leads': live.leads.newLeads, 'Hot Leads': live.leads.hot, 'Warm Leads': live.leads.warm, 'Cold Leads': live.leads.cold, 'Junk': live.leads.junk, 'Order Confirmed': live.leads.orderConfirmed, 'Quotation Send': live.leads.quotationSend })
    appts = overlay(APPTS, { 'Total Appointments': live.appointments.total, 'Completed Appointments': live.appointments.completed })
    quotes = overlay(QUOTES, { 'Requested Quotations': live.quotations.requested, 'Pending Quotations': live.quotations.pending, 'Completed Quotations': live.quotations.completed, 'Approved Quotations': live.quotations.approved })
    pays = overlay(PAYS, { 'Total Collected': money(live.payments.collected), 'Upcoming Dues': money(live.payments.upcoming), 'Pending Payments': money(live.payments.pending), 'Overdue Payments': money(live.payments.overdue) })
  }
  return (
    <>
      <Section title="Leads Overview" items={leads} cols={5} />
      <Section title="Appointments" items={appts} cols={2} />
      <Section title="Quotations" items={quotes} cols={4} />
      <Section title="Payments" items={pays} cols={4} />
    </>
  )
}

/* Manager layout — 6 sections with accent-bar headers (matches SALES MANAGER WEB) */
function ManagerSections() {
  return (
    <>
      <Section title="Lead Management" items={MGR_LEADS} cols={4} bar />
      <Section title="Appointments" items={MGR_APPTS} cols={4} bar />
      <Section title="Quotations" items={MGR_QUOTES} cols={4} bar />
      <Section title="Order Confirmation" items={MGR_ORDER} cols={4} bar />
      <Section title="Sales Pipeline" items={MGR_PIPE} cols={4} bar />
      <Section title="Payment Collection" items={MGR_PAY} cols={4} bar />
    </>
  )
}

function WelcomeBanner({ name, sub }) {
  return (
    <div className="welcome-banner">
      <h2>Welcome Back, {name} <span style={{ fontFamily: 'Inter', fontWeight: 400 }}>👋</span></h2>
      <p>{sub}</p>
    </div>
  )
}

function ManagersOverview() {
  return (
    <>
      <h2 className="sd-h"><span className="sd-h-bar" />Managers Overview</h2>
      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['Manager', 'Total Leads', 'Hot', 'Appt Fixed', 'Quotations', 'Order Confirmed', 'Overdue', 'Pipeline Value', 'Collected'].map((c, i) => <th key={i} style={i === 0 ? undefined : { textAlign: 'center' }}>{c}</th>)}</tr></thead>
            <tbody>
              {MGR_ROWS.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j} style={j === 0 ? { fontWeight: 700 } : j === 7 ? { color: '#0f9d8f', fontWeight: 700, textAlign: 'center' } : j === 8 ? { color: '#166534', fontWeight: 700, textAlign: 'center' } : { textAlign: 'center' }}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="sd-note">Click a manager to view only their progress below. Click again to return to all managers.</p>
      </div>
    </>
  )
}

export default function SalesDashboard() {
  const role = getSalesRole()
  const live = useLiveDash()

  /* Sales Coordinator — welcome banner + filter row + coordinator sections */
  if (role === 'Sales Coordinator') {
    const [mgr, setMgr] = useState('All Managers')
    return (
      <div className="sd">
        <WelcomeBanner name="Indhumathi T" sub="Manage construction leads, appointments, quotations, and project coordination efficiently." />
        <div className="sd-bar">
          <DateRange />
          <Dropdown className="sel" options={MANAGERS} value={mgr} onChange={setMgr} />
        </div>
        <CoordinatorSections live={live} />
      </div>
    )
  }

  /* Sales Manager — centered date filter, own scoped data, 6 sections */
  if (role === 'Sales Manager') {
    return (
      <div className="sd">
        <div className="sd-bar" style={{ justifyContent: 'center' }}><DateRange /></div>
        <ManagerSections />
      </div>
    )
  }

  /* Sales Head — Manager / Coordinator view toggle */
  const [view, setView] = useState('manager')
  const [emp, setEmp] = useState('All Managers')
  const empList = view === 'coordinator' ? COORDINATORS : MANAGERS
  const curEmp = empList.includes(emp) ? emp : empList[0]
  const scope = SCOPE[curEmp] || '105'
  const changeView = v => { setView(v); setEmp((v === 'coordinator' ? COORDINATORS : MANAGERS)[0]) }

  return (
    <div className="sd">
      <div className="view-toggle">
        {[['manager', 'Manager View'], ['coordinator', 'Coordinator View']].map(([v, l]) => (
          <button key={v} className={'vt' + (view === v ? ' on' : '')} onClick={() => changeView(v)}>{l}</button>
        ))}
      </div>

      <div className="sd-bar">
        <DateRange />
        <Dropdown className="sel" options={empList} value={curEmp} onChange={setEmp} />
      </div>

      <WelcomeBanner name="Saleem Khan" sub={`Showing ${curEmp} • ${scope} leads in scope`} />

      {view === 'manager' && <><ManagersOverview /><ManagerSections /></>}
      {view === 'coordinator' && <CoordinatorSections live={live} />}
    </div>
  )
}
