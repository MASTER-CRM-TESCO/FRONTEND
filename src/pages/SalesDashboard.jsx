import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { Dropdown } from '../lib/ui.jsx'
import { getSalesRole } from '../lib/role.js'
import { inr, short, todayISO } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'

// Pastel tint palette — mirrors the real Sales portals' stat-card tints
const C = {
  slate: '#64748b', amber: '#f59e0b', orange: '#f97316', blue: '#2563eb',
  sky: '#0ea5e9', red: '#ef4444', cyan: '#06b6d4', green: '#16a34a',
  emerald: '#10b981', violet: '#7c3aed', indigo: '#6366f1', purple: '#a855f7', gray: '#94a3b8',
}

const L = '/sales/lead-management', A = '/sales/appointments', Q = '/sales/quotations', O = '/sales/order-confirmation', P = '/sales/payment-collection', W = '/sales/sales-pipeline'

/* ───────── Coordinator cards (matches Sales Coordinator CRM) ───────── */
const coordCards = ({ leads: l, appointments: a, quotations: q, payments: p }) => ({
  leads: [
    ['Total Leads', l.total, 'All leads in system', 'users', 'slate', L],
    ['Unassigned Leads', l.unassigned, 'Not yet assigned', 'userx', 'amber', L],
    ['New Leads', l.newLeads, 'Freshly received', 'sparkles', 'blue', L],
    ['Hot Leads', l.hot, 'High conversion chance', 'flame', 'red', L],
    ['Warm Leads', l.warm, 'Nurturing in progress', 'thermo', 'amber', L],
    ['Cold Leads', l.cold, 'Need re-engagement', 'snow', 'sky', L],
    ['Appt. Fixed', l.apptFixed, 'Appointments booked', 'calcheck', 'green', L],
    ['Quotation Send', l.quotationSend, 'Quotations prepared', 'doc', 'purple', L],
    ['Order Confirmed', l.orderConfirmed, 'Confirmed orders', 'checkcircle', 'green', O],
    ['Junk', l.junk, 'Marked as junk', 'trash', 'slate', L],
    ['Overdue', l.overdue, 'Follow-up passed', 'clock', 'red', L],
  ],
  appts: [
    ['Total Appointments', a.total, 'All scheduled appointments', 'cal', 'indigo', A],
    ['Completed Appointments', a.completed, 'Successfully completed', 'checkcircle', 'green', A],
  ],
  quotes: [
    ['Requested Quotations', q.requested, 'Draft & initial requests', 'doc', 'indigo', Q],
    ['Pending Quotations', q.pending, 'Awaiting client/mgr approval', 'clock', 'amber', Q],
    ['Completed Quotations', q.completed, 'Prepared & sent to clients', 'send', 'sky', Q],
    ['Approved Quotations', q.approved, 'Accepted quotations', 'thumbup', 'green', Q],
  ],
  pays: [
    ['Total Collected', short(p.collected), 'Total Collected', 'checkcircle', 'green', P],
    ['Upcoming Dues', short(p.upcoming), 'Upcoming Dues', 'clock', 'blue', P],
    ['Pending Payments', short(p.pending), 'Pending Payments', 'alert', 'amber', P],
    ['Overdue Payments', short(p.overdue), 'Overdue Payments', 'xcircle', 'red', P],
  ],
})

/* ───────── Manager cards (matches SALES MANAGER WEB) ───────── */
const managerCards = ({ leads: l, appointments: a, quotations: q, orders: o, pipeline: w, payments: p }) => ({
  leads: [
    ['Total Leads', l.total, 'All leads in system', 'users', 'violet', L],
    ['Unassigned Leads', l.unassigned, 'Not yet assigned', 'userx', 'amber', L],
    ['New Leads', l.newLeads, 'Freshly received', 'users', 'blue', L],
    ['Hot Leads', l.hot, 'High conversion chance', 'flame', 'red', L],
    ['Warm Leads', l.warm, 'Nurturing in progress', 'thermo', 'orange', L],
    ['Cold Leads', l.cold, 'Need re-engagement', 'snow', 'sky', L],
    ['Overdue', l.overdue, 'Follow-up passed', 'clock', 'red', L],
    ['Junk', l.junk, 'Unqualified leads', 'trash', 'slate', L],
  ],
  appts: [
    ['Total Appointments', a.total, 'Scheduled in this period', 'cal', 'blue', A],
    ['Total Visit Planned', a.visitsPlanned, 'Planned site visits', 'activity', 'violet', A],
    ['Appointment Complete', a.completed, `+${a.completedToday} Completed Today`, 'users', 'green', A],
    ['Total Visit Completed', a.visitsCompleted, 'Done in this period', 'checkcircle', 'amber', A],
    ['Rescheduled Appointment', a.rescheduled, 'Needs follow-up', 'clock', 'slate', A],
  ],
  quotes: [
    ['Requested Quotation', q.requested, 'Requests in this period', 'doc', 'blue', Q],
    ['Pending Quotation', q.pending, 'Awaiting approval', 'clock', 'orange', Q],
    ['Approved Quotation', q.approved, 'Signed in this period', 'checkcircle', 'green', Q],
  ],
  order: [['Order Confirmation', o.total, 'Documents & filing', 'folder', 'amber', O]],
  pipe: [
    ['Sales Pipeline Value', short(w.value), 'Active opportunities', 'doc', 'orange', W],
    ['Order Closed', o.total, `+${o.today} Closed Today`, 'flame', 'amber', O],
    ['Order Confirmed', l.orderConfirmed, 'Successfully closed', 'checkcircle', 'green', O],
  ],
  pays: [
    ['Total Collected', short(p.collected), 'Amount received', 'checkcircle', 'green', P],
    ['Upcoming Dues', short(p.upcoming), 'Due in this period', 'clock', 'blue', P],
    ['Pending Payments', short(p.pending), 'Awaiting clearance', 'alert', 'orange', P],
    ['Overdue Payments', short(p.overdue), 'Past due date', 'xcircle', 'red', P],
  ],
})

/* From/To date range picker */
function DateRange({ from, to, onFrom, onTo }) {
  return (
    <>
      {[['From', from, onFrom, { max: to }], ['To', to, onTo, { min: from }]].map(([l, v, set, lim]) => (
        <label className="sd-date date-pick" key={l}>
          <span className="sd-date-l">{l}</span>
          <span className="sd-date-v"><Icon name="cal" size={14} />
            <input type="date" className="sd-date-inp lg" value={v} {...lim} onClick={e => e.currentTarget.showPicker?.()} onChange={e => set(e.target.value)} />
          </span>
        </label>
      ))}
    </>
  )
}

function Stat({ d }) {
  const nav = useNavigate()
  const [label, val, sub, icon, tint, to] = d
  const c = C[tint] || C.slate
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24', cursor: to ? 'pointer' : undefined }} onClick={to ? () => nav(to) : undefined}>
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
function CoordinatorSections({ d }) {
  const c = coordCards(d)
  return (
    <>
      <Section title="Leads Overview" items={c.leads} cols={5} />
      <Section title="Appointments" items={c.appts} cols={2} />
      <Section title="Quotations" items={c.quotes} cols={4} />
      <Section title="Payments" items={c.pays} cols={4} />
    </>
  )
}

/* Manager layout — 6 sections with accent-bar headers (matches SALES MANAGER WEB) */
function ManagerSections({ d }) {
  const c = managerCards(d)
  return (
    <>
      <Section title="Lead Management" items={c.leads} cols={4} bar />
      <Section title="Appointments" items={c.appts} cols={4} bar />
      <Section title="Quotations" items={c.quotes} cols={4} bar />
      <Section title="Order Confirmation" items={c.order} cols={4} bar />
      <Section title="Sales Pipeline" items={c.pipe} cols={4} bar />
      <Section title="Payment Collection" items={c.pays} cols={4} bar />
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

const center = { textAlign: 'center' }
function ManagersOverview({ rows, picked, onPick }) {
  return (
    <>
      <h2 className="sd-h"><span className="sd-h-bar" />Managers Overview</h2>
      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['Manager', 'Total Leads', 'Hot', 'Appt Fixed', 'Quotations', 'Order Confirmed', 'Overdue', 'Pipeline Value', 'Collected'].map((c, i) => <th key={i} style={i === 0 ? undefined : center}>{c}</th>)}</tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.name} className="row-click" style={picked === m.name ? { background: 'var(--acc-soft)' } : undefined} onClick={() => onPick(picked === m.name ? '' : m.name)}>
                  <td style={{ fontWeight: 700 }}>{m.name}</td>
                  {[m.leads.total, m.leads.hot, m.leads.apptFixed, m.quotations.requested, m.leads.orderConfirmed, m.leads.overdue].map((v, i) => <td key={i} style={center}>{v}</td>)}
                  <td style={{ color: '#0f9d8f', fontWeight: 700, textAlign: 'center' }}>{short(m.pipeline.value)}</td>
                  <td style={{ color: '#166534', fontWeight: 700, textAlign: 'center' }}>{inr(m.payments.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <ListState text="No leads have been assigned to a manager yet." />}
        </div>
        <p className="sd-note">Click a manager to view only their progress below. Click again to return to all managers.</p>
      </div>
    </>
  )
}

const monthAgo = () => { const d = new Date(); d.setDate(d.getDate() - 30); return todayISO(d) }
const ALL = { manager: 'All Managers', coordinator: 'All Coordinators' }

export default function SalesDashboard() {
  const role = getSalesRole()
  const [from, setFrom] = useState(monthAgo)
  const [to, setTo] = useState(todayISO)
  const [view, setView] = useState('manager')
  const [who, setWho] = useState('') // '' = everyone
  const kind = role === 'Sales Coordinator' ? 'manager' : view
  const query = new URLSearchParams({ from, to, ...(who ? { [kind]: who } : {}) })
  const { data: d, error, loading, reload } = useApi(`/sales/dashboard?${query}`, (r) => r)
  const team = useApi(role === 'Sales Manager' ? null : '/team/sales/names').data || []
  const names = [...new Set([...(kind === 'manager' ? (d?.managers || []).map((m) => m.name) : []), ...team.filter((u) => u.role === (kind === 'manager' ? 'Sales Manager' : 'Sales Coordinator')).map((u) => u.name)])].sort()
  const dates = <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
  const person = <Dropdown className="sel" options={[ALL[kind], ...names]} value={who || ALL[kind]} onChange={(v) => setWho(v === ALL[kind] ? '' : v)} />
  const wait = !d && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="" /></div>

  /* Sales Coordinator — welcome banner + filter row + coordinator sections */
  if (role === 'Sales Coordinator') return (
    <div className="sd">
      <WelcomeBanner name={personIn('sales')?.name} sub="Manage construction leads, appointments, quotations, and project coordination efficiently." />
      <div className="sd-bar">{dates}{person}</div>
      {wait || <CoordinatorSections d={d} />}
    </div>
  )

  /* Sales Manager — centered date filter, own scoped data, 6 sections */
  if (role === 'Sales Manager') return (
    <div className="sd">
      <div className="sd-bar" style={{ justifyContent: 'safe center' }}>{dates}</div>
      {wait || <ManagerSections d={d} />}
    </div>
  )

  /* Sales Head — Manager / Coordinator view toggle */
  return (
    <div className="sd">
      <div className="view-toggle">
        {[['manager', 'Manager View'], ['coordinator', 'Coordinator View']].map(([v, l]) => (
          <button key={v} className={'vt' + (view === v ? ' on' : '')} onClick={() => { setView(v); setWho('') }}>{l}</button>
        ))}
      </div>
      <div className="sd-bar">{dates}{person}</div>
      <WelcomeBanner name={personIn('sales')?.name} sub={`Showing ${who || ALL[kind]} • ${d ? d.leads.total : '…'} leads in scope`} />
      {wait || (view === 'manager' ? <><ManagersOverview rows={d.managers} picked={who} onPick={setWho} /><ManagerSections d={d} /></> : <CoordinatorSections d={d} />)}
    </div>
  )
}
