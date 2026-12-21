import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Dropdown } from '../lib/ui.jsx'
import { getSalesRole, getView, setView, getEmp, setEmp, COORDINATORS, MANAGERS } from '../lib/role.js'

const C = { slate: '#64748b', amber: '#f59e0b', blue: '#2563eb', red: '#ef4444', cyan: '#06b6d4', green: '#16a34a', violet: '#7c3aed', gray: '#94a3b8' }

const LEADS = [
  ['Total Leads', '105', 'All leads in system', 'users', 'slate'],
  ['Unassigned Leads', '68', 'Not yet assigned', 'userx', 'amber'],
  ['New Leads', '96', 'Freshly received', 'sparkles', 'blue'],
  ['Hot Leads', '2', 'High conversion chance', 'flame', 'red'],
  ['Warm Leads', '6', 'Nurturing in progress', 'thermo', 'amber'],
  ['Cold Leads', '0', 'Need re-engagement', 'snow', 'cyan'],
  ['Appt. Fixed', '0', 'Appointments booked', 'calcheck', 'green'],
  ['Quotation Send', '6', 'Quotations prepared', 'doc', 'violet'],
  ['Order Confirmed', '1', 'Confirmed orders', 'checkcircle', 'green'],
  ['Junk', '0', 'Marked as junk', 'trash', 'gray'],
  ['Overdue', '71', 'Follow-up passed', 'clock', 'red'],
]
const APPTS = [
  ['Total Appointments', '0', 'All scheduled appointments', 'cal', 'blue'],
  ['Completed Appointments', '0', 'Successfully completed', 'checkcircle', 'green'],
]
const QUOTES = [
  ['Requested Quotations', '0', 'Draft & initial requests', 'doc', 'blue'],
  ['Pending Quotations', '4', 'Awaiting client/mgr approval', 'clock', 'amber'],
  ['Completed Quotations', '6', 'Prepared & sent to clients', 'send', 'blue'],
  ['Approved Quotations', '2', 'Accepted quotations', 'thumbup', 'green'],
]
const PAYS = [
  ['Total Collected', '₹1.28 Lakhs', 'Total Collected', 'checkcircle', 'green'],
  ['Upcoming Dues', '₹0', 'Upcoming Dues', 'clock', 'blue'],
  ['Pending Payments', '₹0', 'Pending Payments', 'alert', 'amber'],
  ['Overdue Payments', '₹0', 'Overdue Payments', 'xcircle', 'red'],
]

// Managers Overview (Sales Head view)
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
  const c = C[tint]
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24' }}>
      <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
      <div className="statc-v">{val}</div>
      <div className="statc-s">{sub}</div>
    </div>
  )
}
function Section({ title, items, cols }) {
  return (
    <>
      <h2 className="sd-h">{title}</h2>
      <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {items.map((d, i) => <Stat d={d} key={i} />)}
      </div>
    </>
  )
}
function CoordinatorSections() {
  return (
    <>
      <Section title="Leads Overview" items={LEADS} cols={5} />
      <Section title="Appointments" items={APPTS} cols={2} />
      <Section title="Quotations" items={QUOTES} cols={4} />
      <Section title="Payments" items={PAYS} cols={4} />
    </>
  )
}

/* Simple coordinator/manager dashboard (own login, no switcher) */
function PlainDashboard() {
  const [mgr, setMgr] = useState('All Managers')
  return (
    <div className="sd">
      <div className="sd-bar">
        <DateRange />
        <Dropdown className="sel" options={MANAGERS} value={mgr} onChange={setMgr} />
      </div>
      <CoordinatorSections />
    </div>
  )
}

/* Sales Head dashboard — with view switching */
export default function SalesDashboard() {
  const role = getSalesRole()
  const [view, setV] = useState(getView())
  const [emp, setE] = useState(getEmp())

  if (role !== 'Sales Head') return <PlainDashboard />

  const empList = view === 'Sales Coordinator' ? COORDINATORS : MANAGERS
  const curEmp = emp && empList.includes(emp) ? emp : empList[0]
  const scope = SCOPE[curEmp] || '105'
  const changeView = v => { setView(v); setV(v); const el = v === 'Sales Coordinator' ? COORDINATORS : MANAGERS; setEmp(el[0]); setE(el[0]) }
  const changeEmp = e => { setEmp(e); setE(e) }

  return (
    <div className="sd">
      <div className="view-toggle">
        {[['Sales Head', 'Sales Head View'], ['Sales Coordinator', 'Coordinator View'], ['Sales Manager', 'Manager View']].map(([v, l]) => (
          <button key={v} className={'vt' + (view === v ? ' on' : '')} onClick={() => changeView(v)}>{l}</button>
        ))}
      </div>

      <div className="sd-bar">
        <DateRange />
        <Dropdown className="sel" options={empList} value={curEmp} onChange={changeEmp} />
      </div>

      <div className="welcome-banner">
        <h2>Welcome Back, Saleem Khan <span style={{ fontFamily: 'Inter' }}>👋</span></h2>
        <p>Showing {curEmp} · {scope} leads in scope</p>
      </div>

      {view === 'Sales Head' && <>
        <h2 className="sd-h"><span className="sd-h-bar" />Managers Overview</h2>
        <div className="panel">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr>{['Manager', 'Total Leads', 'Hot', 'Appt Fixed', 'Quotations', 'Order Confirmed', 'Overdue', 'Pipeline Value', 'Collected'].map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
              <tbody>
                {MGR_ROWS.map((r, i) => (
                  <tr key={i}>{r.map((c, j) => <td key={j} style={j === 0 ? { fontWeight: 600 } : j >= 7 ? { color: '#16a34a', fontWeight: 600 } : undefined}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>}

      {view !== 'Sales Head' && <CoordinatorSections />}
    </div>
  )
}
