import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES, navIcons, slug } from '../data.js'
import { Avatar, Tag, Bar, Dropdown } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { SECTIONS, FORMS, NEW_FORM } from '../sections.js'
import { hasSubmit, submitForm } from '../lib/formSubmit.js'
import { crudFor, deleteRecord, patchRecord, decideRecord } from '../lib/crudApi.js'
import { exportCsv } from '../lib/exportCsv.js'

// Flatten a ListPage cell (string, or encoded object like {av}/{tag}/{link}/{two}) to plain text for CSV export.
function cellText(c) {
  if (c == null) return ''
  if (typeof c === 'string' || typeof c === 'number') return String(c)
  if (typeof c === 'object') return String(c.av ?? c.tag ?? c.link ?? c.two ?? c.name ?? c.text ?? '')
  return ''
}
import { BarChart, LineChart, Donut, HBars, Legend } from '../lib/charts.jsx'
import DesignNotifications from './DesignNotifications.jsx'
import DesignAccounts from './DesignAccounts.jsx'
import DesignTeam from './DesignTeam.jsx'
import DesignAssignedTasks from './DesignAssignedTasks.jsx'
import AccountPage from './AccountPage.jsx'
import ExecutionWorkSchedule from './ExecutionWorkSchedule.jsx'
import ExecutionProjects from './ExecutionProjects.jsx'
import ExecutionTeamDashboard from './ExecutionTeamDashboard.jsx'
import ExecutionSubmitUpdate from './ExecutionSubmitUpdate.jsx'
import ExecutionMyUpdates from './ExecutionMyUpdates.jsx'
import ExecutionAlerts from './ExecutionAlerts.jsx'
import { ErmAttendance, ErmLeave, ErmAllowance, ErmPayslip, ErmNotifications, ErmComplaint, ErmManagerAccess, ErmProfile } from './ErmPages.jsx'
import { HrmsEmployees, HrmsDepartment, HrmsDesignation, HrmsAllowance, HrmsPayroll, HrmsAttendance, HrmsLeave, HrmsApprovals, HrmsAssets, HrmsAnnouncements, HrmsComplaint, HrmsReports, HrmsSettings, HrmsNewEmployee, HrmsLiveTracking, HrmsDailyRoutes } from './HrmsPages.jsx'
import { ProcVendors, ProcFabricators, ProcProjects, ProcPurchaseOrders, ProcMaterialRequests, ProcSalesHandovers, ProcDeliveryChallan, ProcPaymentProgress } from './ProcurementPages.jsx'
import SalesAppointments from './SalesAppointments.jsx'
import SalesNotifications from './SalesNotifications.jsx'
import SalesSettings from './SalesSettings.jsx'
import SalesApprovals from './SalesApprovals.jsx'

/* ---- cell renderer: interprets the compact encodings in sections.js ---- */
function Cell({ v }) {
  if (v == null) return <span className="mut">—</span>
  if (typeof v === 'string') return v
  if (v.av) return <Avatar name={v.av} sub={v.sub} />
  if (v.two) return <span className="u-txt"><span className="u-nm">{v.two}</span><span className="cell-sub">{v.sub}</span></span>
  if (v.tag) return <Tag text={v.tag} kind={v.k} />
  if (v.bar != null) return <Bar pct={v.bar} color={v.c} />
  if (v.link) return <span className="link">{v.link}</span>
  return String(v)
}

/* reusable option groups (label -> tag colour) for inline editable status cells */
const G = {
  login: [['Active', 'green'], ['Inactive', 'gray']],
  emp: [['Active', 'green'], ['Inactive', 'gray'], ['On Notice', 'amber'], ['Terminated', 'red']],
  att: [['Present', 'green'], ['Late', 'red'], ['Half Day', 'amber'], ['Absent', 'gray'], ['On Leave', 'blue']],
  approval: [['Pending', 'amber'], ['Pending Approval', 'amber'], ['Awaiting Manager', 'amber'], ['Approved', 'green'], ['Rejected', 'red']],
  priority: [['Critical', 'red'], ['Urgent', 'red'], ['High', 'amber'], ['Medium', 'gray'], ['Low', 'blue']],
  project: [['Not Started', 'gray'], ['Ongoing', 'green'], ['Work In Progress', 'blue'], ['On Hold', 'amber'], ['Delayed', 'red'], ['Completed', 'green']],
  pay: [['Pending', 'amber'], ['Processing', 'blue'], ['Partial', 'amber'], ['Paid', 'green'], ['Overdue', 'red']],
  appt: [['Upcoming', 'blue'], ['Completed', 'green'], ['Cancelled', 'red'], ['Rescheduled', 'amber']],
  stage: [['Qualified', 'blue'], ['Proposal', 'violet'], ['Negotiation', 'amber'], ['Won', 'green'], ['Lost', 'red']],
  lead: [['NEW LEAD', 'teal'], ['HOT', 'red'], ['WARM', 'amber'], ['COLD', 'blue'], ['QUOTATION SEND', 'violet'], ['ORDER CONFIRMED', 'green'], ['JUNK', 'gray'], ['LOST', 'red']],
  yesno: [['Yes', 'green'], ['No', 'gray']],
  quote: [['In Preparation', 'amber'], ['Prepared', 'green'], ['Sent', 'blue'], ['Revision', 'red']],
  asset: [['Assigned', 'green'], ['Returned', 'gray'], ['In Repair', 'amber'], ['Damaged', 'red']],
  handover: [['Submitted', 'blue'], ['Accepted', 'green'], ['Pending', 'amber'], ['Received', 'green']],
  feedback: [['Pending', 'amber'], ['In Review', 'blue'], ['Revision', 'red'], ['Approved', 'green']],
  material: [['Pending Approval', 'amber'], ['Approved', 'green'], ['Rejected', 'red'], ['Ordered', 'blue'], ['Received', 'green']],
  task: [['Not Started', 'gray'], ['In Progress', 'blue'], ['Waiting Review', 'amber'], ['Completed', 'green'], ['On Hold', 'gray']],
  designreq: [['Submitted', 'amber'], ['In Progress', 'blue'], ['On Hold', 'gray'], ['Completed', 'green']],
  dstatus: [['Pending Assign', 'amber'], ['In Progress', 'blue'], ['Waiting Review', 'amber'], ['Revision', 'red'], ['Completed', 'green']],
  dc: [['Pending', 'amber'], ['In Transit', 'blue'], ['Received', 'green']],
  schedule: [['Not Started', 'gray'], ['Work In Progress', 'blue'], ['Delayed', 'red'], ['Completed', 'green']],
  condition: [['Good', 'green'], ['Fair', 'amber'], ['Damaged', 'red']],
}
/* per section::column overrides for the inline status dropdown */
const SEL_MAP = {
  'hrms/employees::status': G.emp, 'hrms/payroll::status': G.pay, 'hrms/allowance::status': G.approval,
  'hrms/attendance::status': G.att, 'hrms/assets::status': G.asset, 'erm/attendance::status': G.att,
  'sales/lead-management::status': G.lead, 'sales/sales-pipeline::stage': G.stage, 'sales/appointments::status': G.appt,
  'sales/quotations::approval status': G.approval, 'sales/quotations::quotations status': G.quote,
  'procurement/vendors::status': G.project, 'procurement/fabricators::status': G.project, 'procurement/projects::status': G.project,
  'procurement/material-requests::status': G.material, 'procurement/sales-handovers::status': G.handover,
  'procurement/delivery-challan::status': G.dc, 'procurement/payment-progress::status': G.pay,
  'execution/projects-sites::status': G.project, 'execution/projects::status': G.project, 'execution/material-requests::status': G.material,
  'execution/handovers::status': G.handover, 'execution/work-schedule::status': G.schedule,
  'execution/design-requests::status': G.designreq, 'design/assigned-tasks::status': G.task,
  'design/design-requests::status': G.dstatus, 'design/team-accounts::status': G.login,
  'erm/manager-access::status': G.login,
  'sales/team-logins::status': G.login, 'design/team-logins::status': G.login,
  'procurement/team-logins::status': G.login, 'erm/team-logins::status': G.login, 'execution/team-logins::status': G.login,
}
/* column-header fallbacks that apply in any section */
const HEADER_SEL = { 'design req': G.yesno, 'priority': G.priority, 'stage': G.stage, 'condition': G.condition }
/* sections whose status column stays a plain tag (no inline dropdown) */
const NO_INLINE = new Set(['design/head-feedback::status', 'execution/handovers::status'])
function optsForCell(key, col) {
  const c = (col || '').toLowerCase()
  if (NO_INLINE.has(`${key}::${c}`)) return null
  return SEL_MAP[`${key}::${c}`] || HEADER_SEL[c] || (c === 'status' ? G.project : null)
}
function TagSelect({ value, options, onChange }) {
  const cur = options.find(o => o[0] === value) || [value, 'gray']
  const stop = e => e.stopPropagation()
  return (
    <select className={`tag-sel t-${cur[1]}`} value={value} onClick={stop} onMouseDown={stop}
      onChange={e => { e.stopPropagation(); onChange(e.target.value) }}>
      {options.map(([l]) => <option key={l} value={l}>{l}</option>)}
    </select>
  )
}

/* ---- inline date cells (editable) ---- */
const DATE_COLS = new Set(['due date', 'next due', 'payment date', 'invoice date'])
function toISO(s) {
  if (!s || typeof s !== 'string') return ''
  let m = /^(\d{2})[-/.](\d{2})[-/.](\d{4})$/.exec(s); if (m) return `${m[3]}-${m[2]}-${m[1]}`
  m = /^(\d{4})[-/.](\d{2})[-/.](\d{2})$/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`
  return ''
}
function fromISO(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : (iso || '') }
function DateCell({ value, onChange }) {
  const stop = e => e.stopPropagation()
  return (
    <span className="date-cell" onClick={stop}>
      <Icon name="cal" size={13} />
      <input type="date" className="date-cell-inp" value={toISO(value)} onMouseDown={stop}
        onClick={e => { stop(e); e.currentTarget.showPicker?.() }}
        onChange={e => { e.stopPropagation(); onChange(fromISO(e.target.value)) }} />
    </span>
  )
}

/* ---- inline file / upload cell ---- */
function FileCell({ cell, onUpload }) {
  const stop = e => e.stopPropagation()
  if (cell.upload) return <button className="btn sm" onClick={e => { stop(e); onUpload() }}><Icon name="upload" size={13} /> Upload</button>
  return <span className="file-cell" onClick={stop} title={cell.file}><Icon name="doc" size={14} /><span className="file-cell-nm">{cell.file}</span></span>
}

/* ---- inline action icon buttons ---- */
const ACT_ICON = { view: 'eye', edit: 'pencil', download: 'download', delete: 'trash' }
const ACT_TITLE = { view: 'View', edit: 'Edit', download: 'Download', delete: 'Delete' }
function ActionIcons({ acts, onAct }) {
  return (
    <span className="act-icons" onClick={e => e.stopPropagation()}>
      {acts.map(a => (
        <button key={a} className={'act-ic' + (a === 'delete' ? ' danger' : '')} title={ACT_TITLE[a]}
          onClick={e => { e.stopPropagation(); onAct(a) }}><Icon name={ACT_ICON[a]} size={15} /></button>
      ))}
    </span>
  )
}

/* options for list-page filter dropdowns */
const FOPTS = {
  'All Departments': ['All Departments', 'Design', 'Digital Marketing', 'Digital Sales', 'Execution', 'Finance', 'HRM', 'Management', 'Purchase', 'Sales', 'Software Dev', 'UI UX'],
  'All Designations': ['All Designations', 'BDE', 'BD Manager', 'Sales Head', 'PEB Detailer', 'Engineer', 'Labour', 'HR'],
  'All Sources': ['All Sources', 'Website', 'Referral', 'Meta Leads', 'Google Ads', 'Walk-in'],
  'All Status': ['All Status', 'New', 'Hot', 'Quotation Send', 'Won', 'Lost'],
  'Assign To': ['Assign To', 'Saravanan', 'Praveenraja P', 'Thariq', 'Madhan', 'Agsal'],
  'Filter by Stage': ['Filter by Stage', 'Qualified', 'Proposal', 'Negotiation', 'Won'],
  'Sales Executive': ['Sales Executive', 'Thariq', 'Madhan', 'Agsal', 'Megana B'],
  'Service': ['Service', 'PEB', 'Tensile', 'G+4', 'Facade'],
  'Filter by Status': ['Filter by Status', 'Paid', 'Partial', 'Pending', 'Overdue'],
  'All Priorities': ['All Priorities', 'Critical', 'High', 'Medium', 'Low'],
  'All Types': ['All Types', 'Laptop', 'SIM Card', 'ID Card'],
  'Category': ['Category', 'Steel', 'Cement', 'Fittings', 'Logistics'],
  'All employees': ['All employees', 'Saravanan', 'Megana B', 'Balasundharam', 'Sadir Alam'],
  'All engineers': ['All engineers', 'Sathish', 'Mugesh', 'Suresh', 'Vimal'],
  'All sites': ['All sites', 'PEB', 'Tensile', 'Ashok Nagar', 'OMR Park'],
  'All statuses': ['All statuses', 'Work In Progress', 'Delayed', 'Completed', 'On Hold'],
  'All': ['All', 'Active', 'In Office', 'Offline'],
  'All Managers': ['All Managers', 'Praveenraja P', 'Saravanan', 'Thariq', 'Madhan'],
  'Filter by Sales Executive': ['Filter by Sales Executive', 'Thariq', 'Madhan', 'Agsal', 'Megana B'],
  'Filter by Service': ['Filter by Service', 'PEB', 'Tensile', 'Other roofing', 'G+4'],
  'Approval Status': ['Approval Status', 'Pending', 'Approved', 'Rejected'],
  'Date range': ['Date range', 'Today', 'This Week', 'This Month', 'This Quarter'],
  'November 2026': ['November 2026', 'October 2026', 'September 2026', 'August 2026'],
  'December 2026': ['December 2026', 'November 2026', 'October 2026', 'September 2026'],
  '2026-12-19': ['2026-12-19', '2026-12-18', '2026-12-17', '2026-12-16'],
}
function optsFor(label) {
  if (FOPTS[label]) return FOPTS[label]
  if (/^\d{4}-\d{2}-\d{2}$/.test(label)) return [label]
  return [label, 'All']
}

/* colour + icon for a list-page tile, by its label */
const TILE_PAL = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#7c3aed', '#0ea5a5', '#64748b']
const CKEY = { indigo: '#4f46e5', blue: '#2563eb', green: '#16a34a', amber: '#f59e0b', red: '#ef4444', cyan: '#0ea5a5', violet: '#7c3aed', slate: '#64748b' }
function tileStyle(label, i) {
  const l = (label || '').toLowerCase()
  if (/unassigned/.test(l)) return { c: '#f59e0b', icon: 'userx' }
  if (/overdue/.test(l)) return { c: '#ef4444', icon: 'xcircle' }
  if (/follow-?up|due|pending|awaiting|to approve/.test(l)) return { c: '#f59e0b', icon: 'clock' }
  if (/\bnew\b/.test(l)) return { c: '#2563eb', icon: 'sparkles' }
  if (/hot/.test(l)) return { c: '#ef4444', icon: 'flame' }
  if (/warm/.test(l)) return { c: '#f59e0b', icon: 'thermo' }
  if (/cold/.test(l)) return { c: '#0ea5a5', icon: 'snow' }
  if (/rejected|blocked|lost/.test(l)) return { c: '#ef4444', icon: 'xcircle' }
  if (/approved|completed|active|received|paid|collected|present|on track|accepted|preferred/.test(l)) return { c: '#16a34a', icon: 'checkcircle' }
  if (/quotation|prepared|requested/.test(l)) return { c: '#7c3aed', icon: 'doc' }
  if (/payment|outstanding|dues|budget|value|order/.test(l)) return { c: '#16a34a', icon: 'wallet' }
  if (/vendor|manager|team|members|logins|present|staff|users/.test(l)) return { c: '#2563eb', icon: 'people' }
  if (/total|projects|po|assets|laptop|sim|id card/.test(l)) return { c: '#64748b', icon: 'grid' }
  return { c: TILE_PAL[i % TILE_PAL.length], icon: 'grid' }
}

function PageHead({ title, sub, newLabel, onNew, showExport = true, onExport }) {
  return (
    <div className="page-head">
      <div>
        <div className="page-title">{title}</div>
        <div className="page-sub">{sub}</div>
      </div>
      <div className="ph-actions">
        {showExport && <button className="btn" onClick={onExport || (() => toast('Nothing to export', 'info'))}><Icon name="download" size={14} /> Export</button>}
        {newLabel && <button className="btn pri" onClick={onNew}><Icon name="plus" size={15} color="#fff" /> {newLabel}</button>}
      </div>
    </div>
  )
}

/* ---------------- RECORD DRAWER ---------------- */
function plain(v) {
  if (v == null) return '—'
  if (typeof v === 'string') return v
  if (v.av) return v.av + (v.sub ? ' ' + v.sub : '')
  if (v.two) return v.two + (v.sub ? ' ' + v.sub : '')
  if (v.tag) return v.tag
  if (v.bar != null) return v.bar + '%'
  if (v.file) return v.file
  if (v.upload) return 'No file uploaded'
  if (v.acts) return v.acts.map(a => ACT_TITLE[a]).join(' · ')
  if (v.link) return v.link
  return String(v)
}
function RecordDrawer({ cols, row, title, canEdit, onClose, onEdit, onApprove, onReject, onDelete }) {
  const head = row.find(c => c?.av) || row.find(c => typeof c === 'string')
  const statusIdx = row.findIndex(c => c?.tag)
  const pending = statusIdx >= 0 && /pending|submitted|awaiting|requested|revision/i.test(row[statusIdx].tag)
  return (
    <>
      <div className="drawer-back" onClick={onClose} />
      <aside className="drawer">
        <div className="drawer-head">
          <div className="drawer-ttl">
            <div className="drawer-eyebrow">{title}</div>
            <h3>{head ? plain(head) : 'Record'}</h3>
            {statusIdx >= 0 && <Tag text={row[statusIdx].tag} kind={row[statusIdx].k} />}
          </div>
          <button className="icon-btn" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer-body">
          {cols.map((c, i) => (
            <div className="drawer-row" key={i}>
              <span className="dr-k">{c}</span>
              <span className="dr-v"><Cell v={row[i]} /></span>
            </div>
          ))}
        </div>
        <div className="drawer-foot">
          {pending && <>
            <button className="btn danger-btn" onClick={onReject}>Reject</button>
            <button className="btn ok-btn" onClick={onApprove}>Approve</button>
          </>}
          <button className="btn danger-btn" onClick={onDelete}><Icon name="x" size={14} /> Delete</button>
          {canEdit && <button className="btn pri" onClick={onEdit}><Icon name="doc" size={14} color="#fff" /> Edit record</button>}
        </div>
      </aside>
    </>
  )
}

const PAGE = 8
function rowText(r) { return r.map(plain).join(' ').toLowerCase() }

/* pull comparable date keys (yyyymmdd ints) out of a row's cells */
function rowDateKeys(r) {
  const txt = r.map(plain).join(' ')
  const keys = []
  let m
  const re1 = /\b(\d{2})[-/.](\d{2})[-/.](\d{4})\b/g   // dd-mm-yyyy
  while ((m = re1.exec(txt))) keys.push(+(m[3] + m[2] + m[1]))
  const re2 = /\b(\d{4})[-/.](\d{2})[-/.](\d{2})\b/g   // yyyy-mm-dd
  while ((m = re2.exec(txt))) keys.push(+(m[1] + m[2] + m[3]))
  return keys
}
const dkey = iso => (iso ? +iso.replace(/-/g, '') : null)  // date input value -> yyyymmdd
/* dropdown values that are placeholders / relative ranges -> don't text-filter on them */
const SKIP_FILTER = /^(all\b|.*\(all\)|filter by|select|assign to|sales executive$|service$|category$|date range$|approval status$|today$|yesterday$|this |last |next |\d{4}-\d{2}-\d{2}$|[a-z]+ \d{4}$)/i

/* ---------------- LIST ---------------- */
function ListPage({ def, moduleId, section }) {
  const nav = useNavigate()
  const [sel, setSel] = useState(null)   // {row, idx}
  const [tab, setTab] = useState(0)
  const [fvals, setFvals] = useState({})
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState(def.rows)
  // Overlay live backend data when reachable; otherwise keep the static sample rows.
  useEffect(() => {
    let active = true
    setRows(def.rows)
    import('../lib/liveData.js')
      .then(({ fetchLiveRows }) => fetchLiveRows(moduleId, section))
      .then((live) => { if (active && live && live.length) setRows(live) })
      .catch(() => {})
    return () => { active = false }
  }, [moduleId, section, def])
  const target = NEW_FORM[`${moduleId}/${section}`]
  const onNew = target ? () => nav(`/${moduleId}/${target}`) : undefined
  const editTarget = target && !/create-login|create-account/.test(target)

  // tab filter (All = index 0 shows everything; else match the tab label against row content)
  const tabLabel = def.tabs && tab > 0 ? def.tabs[tab][0].toLowerCase() : null
  const filtered = useMemo(() => {
    let out = rows
    if (tabLabel && !/^all/.test(tabLabel)) out = out.filter(r => rowText(r).includes(tabLabel.split(' ')[0]))
    if (q.trim()) out = out.filter(r => rowText(r).includes(q.trim().toLowerCase()))
    // calendar From/To range
    const from = dkey(fvals.From), to = dkey(fvals.To)
    if (from || to) out = out.filter(r => {
      const ks = rowDateKeys(r)
      if (!ks.length) return false
      return ks.some(k => (!from || k >= from) && (!to || k <= to))
    })
    // dropdown value filters (skip placeholders / relative ranges)
    Object.entries(fvals).forEach(([f, v]) => {
      if (f === 'From' || f === 'To' || !v || v === f || SKIP_FILTER.test(v)) return
      out = out.filter(r => rowText(r).includes(String(v).toLowerCase()))
    })
    return out
  }, [rows, tabLabel, q, fvals])
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(page, pages - 1)
  const shown = filtered.slice(cur * PAGE, cur * PAGE + PAGE)

  const crud = crudFor(moduleId, section)
  function patchRow(origRow, patch) { setRows(rs => rs.map(r => r === origRow ? patch : r)) }
  function setCell(origRow, j, label, opts) {
    const k = (opts.find(o => o[0] === label) || [])[1] || 'gray'
    setRows(rs => rs.map(r => r === origRow ? r.map((c, ci) => ci === j ? { tag: label, k } : c) : r))
    // Persist an inline status/stage change to the backend when this section is wired.
    if (crud && crud.statusField && origRow._id) {
      patchRecord(moduleId, section, origRow._id, { [crud.statusField]: label })
        .then(res => { if (!res.ok && res.error !== 'not-wired') toast(`Could not update: ${res.error}`, 'error') })
    }
  }
  function patchCell(origRow, j, value) { setRows(rs => rs.map(r => r === origRow ? r.map((c, ci) => ci === j ? value : c) : r)) }
  async function rowAction(a, origRow) {
    if (a === 'view') setSel(origRow)
    else if (a === 'edit') { if (editTarget) nav(`/${moduleId}/${target}`); else toast('Edit record', 'info') }
    else if (a === 'download') toast('Download started — file will download')
    else if (a === 'delete') await doDelete(origRow)
  }
  function removeRow(origRow) { setRows(rs => rs.filter(r => r !== origRow)); }
  // Delete through the backend when wired (with its real id); otherwise local-only fallback.
  async function doDelete(origRow) {
    if (crud && origRow._id) {
      const res = await deleteRecord(moduleId, section, origRow._id)
      if (!res.ok) { toast(`Could not delete: ${res.error}`, 'error'); return false }
    }
    removeRow(origRow); toast('Deleted', 'info'); return true
  }
  async function approve() {
    const r = sel; const si = r.findIndex(c => c?.tag)
    if (crud && (crud.approveField || crud.decisionPath) && r._id) {
      const res = await decideRecord(moduleId, section, r._id, 'Approved')
      if (!res.ok && res.error !== 'not-wired') { toast(`Could not approve: ${res.error}`, 'error'); return }
    }
    if (si >= 0) patchRow(r, r.map((c, i) => i === si ? { tag: 'Approved', k: 'green' } : c))
    toast('Approved successfully'); setSel(null)
  }
  async function reject() {
    const r = sel; const si = r.findIndex(c => c?.tag)
    if (crud && (crud.approveField || crud.decisionPath) && r._id) {
      const res = await decideRecord(moduleId, section, r._id, 'Rejected')
      if (!res.ok && res.error !== 'not-wired') { toast(`Could not reject: ${res.error}`, 'error'); return }
    }
    if (si >= 0) patchRow(r, r.map((c, i) => i === si ? { tag: 'Rejected', k: 'red' } : c))
    toast('Request rejected', 'info'); setSel(null)
  }
  async function del() { if (await doDelete(sel)) setSel(null) }

  return (
    <>
      <PageHead title={def.title} sub={def.sub} newLabel={def.newLabel} onNew={onNew}
        onExport={() => exportCsv(slug(def.title || 'export'), def.cols, rows.map(r => (Array.isArray(r) ? r : r.cells || []).map(cellText)))} />

      {def.tiles && (
        <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${def.tiles.length}, 1fr)`, marginBottom: 18 }}>
          {def.tiles.map((t, i) => {
            const [l, v, sub, ck, ic] = t
            const base = tileStyle(l, i)
            const c = (ck && CKEY[ck]) || base.c
            const icon = ic || base.icon
            return (
              <div className="statc" key={i} style={{ background: c + '12', borderColor: c + '24' }}>
                <div className="statc-top"><span className="statc-l">{l}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
                <div className="statc-v">{v}</div>
                {sub && <div className="statc-s">{sub}</div>}
              </div>
            )
          })}
        </div>
      )}

      {def.tabs && (
        <div className="tabrow">
          {def.tabs.map(([l, n], i) => (
            <button className={'tab' + (i === tab ? ' on' : '')} key={i} onClick={() => { setTab(i); setPage(0) }}>{l}{n ? <span className="tab-n">{n}</span> : null}</button>
          ))}
        </div>
      )}

      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={e => { setQ(e.target.value); setPage(0) }} placeholder={`Search ${def.title.toLowerCase()}…`} /></div>
          {(def.filters || []).map((f, i) => (f === 'From' || f === 'To')
            ? <label className="sd-date mini date-pick" key={i}>
                <span className="sd-date-l">{f}</span>
                <span className="sd-date-v"><Icon name="cal" size={13} />
                  <input type="date" className="sd-date-inp" value={fvals[f] || ''} onClick={e => e.currentTarget.showPicker?.()} onChange={e => { setFvals(s => ({ ...s, [f]: e.target.value })); setPage(0) }} />
                </span>
              </label>
            : <Dropdown key={i} options={optsFor(f)} value={fvals[f] ?? f} onChange={v => { setFvals(s => ({ ...s, [f]: v })); setPage(0) }} />
          )}
          {(fvals.From || fvals.To || Object.keys(fvals).some(k => fvals[k] && fvals[k] !== k && !SKIP_FILTER.test(fvals[k]))) &&
            <button className="btn sm" onClick={() => { setFvals({}); setPage(0) }}><Icon name="x" size={13} /> Clear</button>}
        </div>

        {shown.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr>{def.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={i} className="row-click" onClick={() => setSel(r)}>{r.map((c, j) => {
                    const col = def.cols[j]
                    const opts = c && c.tag != null && optsForCell(`${moduleId}/${section}`, col)
                    let inner
                    if (opts) inner = <TagSelect value={c.tag} options={opts} onChange={nv => setCell(r, j, nv, opts)} />
                    else if (c && c.acts) inner = <ActionIcons acts={c.acts} onAct={a => rowAction(a, r)} />
                    else if (c && (c.file || c.upload)) inner = <FileCell cell={c} onUpload={() => patchCell(r, j, { file: 'Uploaded_Quotation.pdf' })} />
                    else if (typeof c === 'string' && DATE_COLS.has((col || '').toLowerCase()) && toISO(c)) inner = <DateCell value={c} onChange={v => patchCell(r, j, v)} />
                    else inner = <Cell v={c} />
                    return <td key={j}>{inner}</td>
                  })}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty"><Icon name="inbox" size={30} /><p>{q ? 'No matches for your search.' : (def.empty || 'Nothing here yet.')}</p></div>
        )}

        {filtered.length > 0 && (
          <div className="pager">
            <span>Showing {cur * PAGE + 1}–{Math.min(cur * PAGE + PAGE, filtered.length)} of {filtered.length}</span>
            <div className="pg-btns">
              <button className="pg" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Prev</button>
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} className={'pg' + (i === cur ? ' on' : '')} onClick={() => setPage(i)}>{i + 1}</button>
              ))}
              <button className="pg" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {sel && <RecordDrawer cols={def.cols} row={sel} title={def.title} canEdit={!!editTarget}
        onClose={() => setSel(null)}
        onEdit={() => { setSel(null); nav(`/${moduleId}/${target}`) }}
        onApprove={approve} onReject={reject} onDelete={del} />}
    </>
  )
}

/* ---------------- FORM ---------------- */
const isOptional = l => /notes|remark|alternate|optional|photos|description|assumptions/i.test(l)
const NONINPUT = new Set(['select', 'chips', 'toggle', 'check', 'file', 'readonly', 'sign', 'milestone'])
function fieldRequired(f) {
  const [label, type, , , req] = f
  if (req === 1) return true
  if (req === 0) return false
  if (NONINPUT.has(type)) return false
  return !isOptional(label)
}
function Field({ f, val, onChange, invalid }) {
  const [label, type, opts] = f
  const span = f[3]
  const required = fieldRequired(f)
  const options = (opts || '').split(',').filter(x => x !== '')
  let control
  if (type === 'textarea') control = <textarea rows={3} placeholder={label} value={val || ''} onChange={e => onChange(e.target.value)} />
  else if (type === 'select') control = <Dropdown className="sel full" options={options} value={val || options[0]} onChange={onChange} />
  else if (type === 'readonly') control = <input disabled value={opts || ''} />
  else if (type === 'file') control = <label className="file-ctrl"><span className="file-btn">Choose File</span><span className="file-nm">{val || 'No file chosen'}</span></label>
  else if (type === 'sign') control = <input className="sign-input" placeholder="Sign here…" value={val || ''} onChange={e => onChange(e.target.value)} />
  else if (type === 'chips') control = (
    <div className="chip-row">{options.map(o => <button type="button" key={o} className={'chip-opt' + ((val || options[0]) === o ? ' on' : '')} onClick={() => onChange(o)}>{o}</button>)}</div>
  )
  else if (type === 'toggle') control = (
    <div className="seg">{options.map(o => <button type="button" key={o} className={'seg-b' + ((val || options[0]) === o ? ' on' : '')} onClick={() => onChange(o)}>{o}</button>)}</div>
  )
  else if (type === 'check') control = (
    <label className="chk"><input type="checkbox" checked={!!val} onChange={e => onChange(e.target.checked)} /> <span>{opts || label}</span></label>
  )
  else if (type === 'milestone') control = <button type="button" className="btn" onClick={() => toast('Milestone added')}><Icon name="plus" size={14} /> Add Milestone</button>
  else control = <input type={type === 'password' ? 'password' : 'text'} placeholder={type === 'date' ? 'dd / mm / yyyy' : type === 'datetime' ? 'dd-mm-yyyy  --:--' : type === 'time' ? '--:--' : label} value={val || ''} onChange={e => onChange(e.target.value)} />

  if (type === 'check') return <div className={'field' + (span === 2 ? ' wide' : '')} style={{ gridColumn: span === 2 ? 'span 2' : undefined }}>{control}</div>
  return (
    <div className={'field' + (span === 2 ? ' wide' : '') + (invalid ? ' invalid' : '')}>
      <label>{label}{required && <span className="req">*</span>}</label>
      {control}
    </div>
  )
}
function FormPage({ def, moduleId, section }) {
  const nav = useNavigate()
  const stepped = !!def.stepGroups
  const [step, setStep] = useState(0)
  const [vals, setVals] = useState({})
  const [bad, setBad] = useState([])
  const [saving, setSaving] = useState(false)
  const total = stepped ? def.stepGroups.length : 1
  const last = step === total - 1
  const groups = stepped ? def.stepGroups[step] : def.groups
  const set = (label, v) => setVals(s => ({ ...s, [label]: v }))

  function validate() {
    const missing = []
    groups.forEach(g => (g.fields || []).forEach(f => {
      const [label, type, opts, , req] = f
      if (type === 'select') {
        if (req === 1) { const eff = vals[label] || (opts || '').split(',')[0] || ''; if (/^select /i.test(eff) || !eff) missing.push(label) }
        return
      }
      if (fieldRequired(f) && !(vals[label] && String(vals[label]).trim())) missing.push(label)
    }))
    setBad(missing)
    return missing.length === 0
  }
  async function next() {
    if (!validate()) { toast('Please fill all required fields', 'error'); return }
    if (!last) { setStep(s => s + 1); setBad([]); return }
    // Last step: if this form is wired to the backend, actually persist it.
    if (hasSubmit(moduleId, section)) {
      setSaving(true)
      const res = await submitForm(moduleId, section, vals)
      setSaving(false)
      if (!res.ok) { toast(res.error === 'not-wired' ? 'This form is not connected yet' : `Could not save: ${res.error}`, 'error'); return }
      toast(def.submitLabel ? `${def.submitLabel}ted` : 'Saved successfully')
      nav(`/${moduleId}`)
      return
    }
    toast(def.steps ? (def.submitLabel ? def.submitLabel + 'ted' : 'Record created successfully') : 'Saved successfully'); nav(`/${moduleId}`)
  }
  function back() { if (step === 0) nav(-1); else { setStep(s => s - 1); setBad([]) } }

  return (
    <>
      <PageHead title={def.title} sub={def.sub} showExport={false} />
      {def.steps && (
        <div className="steps">
          {def.steps.map((s, i) => (
            <button className={'step' + (i === step ? ' on' : '') + (i < step ? ' done' : '')} key={i} onClick={() => i <= step && setStep(i)}>
              <span className="step-n">{i < step ? <Icon name="check" size={13} color="#fff" /> : i + 1}</span>{s}
            </button>
          ))}
        </div>
      )}
      <div className="form-wrap">
        {groups.map((g, gi) => (
          <section className="form-card" key={gi}>
            <div className="form-sec-title"><span className="fs-ic"><Icon name={g.icon} size={15} /></span>{g.title}</div>
            {g.review && <div className="review-note"><Icon name="check" size={16} color="#16a34a" /> Please review the details, then submit to create the record.</div>}
            {g.fields.length > 0 && <div className="form-grid">
              {g.fields.map((f, i) => <Field key={i} f={f} val={vals[f[0]]} invalid={bad.includes(f[0])} onChange={v => set(f[0], v)} />)}
            </div>}
          </section>
        ))}
        <div className="form-foot">
          <button className="btn" onClick={() => nav(-1)}>Cancel</button>
          {def.steps && <button className="btn" onClick={() => toast('Saved to draft', 'info')}>Save Draft</button>}
          <div style={{ flex: 1 }} />
          {step > 0 && <button className="btn" onClick={back}><Icon name="chev" size={14} /> Back</button>}
          <button className="btn pri" onClick={next} disabled={saving}>
            {last ? (saving ? 'Saving…' : (def.submitLabel || 'Submit')) : 'Next'}{!last && <Icon name="chev" size={15} color="#fff" />}
          </button>
        </div>
      </div>
    </>
  )
}

/* ---------------- REPORTS ---------------- */
function ReportsPage({ mod }) {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const segs = [
    { label: 'Completed', value: 42, color: 'var(--acc)' },
    { label: 'In progress', value: 28, color: '#f59e0b' },
    { label: 'Pending', value: 18, color: '#2563eb' },
    { label: 'On hold', value: 12, color: '#16a34a' },
  ]
  return (
    <>
      <PageHead title={`${mod.short} Reports`} sub="Analytics and exportable summaries" />
      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head"><div className="panel-title">Monthly trend</div></div>
          <div className="panel-body">
            <LineChart labels={months} series={[{ data: [32, 40, 36, 52, 48, 64], color: 'var(--acc)' }]} />
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><div className="panel-title">By category</div></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <Donut segs={segs} center={['100', 'total']} />
            <Legend items={segs} />
          </div>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head"><div className="panel-title">Volume by month</div></div>
        <div className="panel-body">
          <BarChart data={months.map((m, i) => ({ label: m, value: [40, 55, 48, 62, 70, 58][i] }))} color="var(--acc)" />
        </div>
      </div>
    </>
  )
}

/* ---------------- SETTINGS / PROFILE ---------------- */
function SettingsPage({ mod, profile }) {
  const tabs = ['General', 'Notifications', 'Access', 'Integrations']
  const [tab, setTab] = useState(0)
  const [state, setState] = useState({ 'Email notifications': true, 'SMS alerts': false, 'Daily summary digest': true, 'Show in live tracking': !profile, 'Two-factor authentication': false })
  const toggle = l => setState(s => { const n = { ...s, [l]: !s[l] }; toast(`${l} ${n[l] ? 'enabled' : 'disabled'}`, 'info'); return n })
  return (
    <>
      <PageHead title={profile ? 'My Profile' : `${mod.short} Settings`} sub={profile ? 'Your account and preferences' : 'Module configuration and preferences'} />
      <div className="set-tabs">{tabs.map((t, i) => <button className={'set-tab' + (i === tab ? ' on' : '')} key={i} onClick={() => setTab(i)}>{t}</button>)}</div>
      <div className="panel" style={{ padding: 6 }}>
        {Object.entries(state).map(([l, on], i) => (
          <div className="set-row" key={i}>
            <div><div className="set-l">{l}</div><div className="set-d">Manage how this preference behaves across the workspace.</div></div>
            <span className={'sw' + (on ? ' on' : '')} onClick={() => toggle(l)}><i /></span>
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------------- SALES HEAD: ACCOUNT MANAGEMENT ---------------- */
const SEED_ACCTS = {
  Manager: [
    { name: 'Agsal A', email: 'agsal@tescostructures.in', emp: 'EMP-MGR-AGSAL', desig: 'Manager', status: 'Active' },
    { name: 'Akash', email: 'akash@tescostructures.in', emp: '—', desig: 'Business Development Executive', status: 'Active' },
  ],
  Coordinator: [
    { name: 'Indhumathi', email: 'tescosalescrm@gmail.com', emp: 'EMP-COORD', desig: 'Sales Coordinator', status: 'Active' },
  ],
}
function AccountsPage() {
  const [tab, setTab] = useState('Manager')
  const [accts, setAccts] = useState(SEED_ACCTS)
  const [form, setForm] = useState({})
  const set = (k, v) => setForm(s => ({ ...s, [k]: v }))
  const rows = accts[tab]
  const isMgr = tab === 'Manager'

  function create() {
    if (!form.name || !form.email || !form.password) { toast('Please fill all required fields', 'error'); return }
    if (form.password !== form.confirm) { toast('Passwords do not match', 'error'); return }
    const n = { name: form.name, email: form.email, emp: form.emp || '—', desig: isMgr ? (form.desig || 'Manager') : 'Sales Coordinator', status: 'Active' }
    setAccts(a => ({ ...a, [tab]: [...a[tab], n] }))
    setForm({})
    toast(`${tab} account created`)
  }
  function toggleStatus(i) {
    setAccts(a => ({ ...a, [tab]: a[tab].map((r, k) => k === i ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r) }))
    toast('Account updated', 'info')
  }

  return (
    <>
      <PageHead title="Account Management" sub="Create and manage Sales Manager and Coordinator login accounts" showExport={false} />
      <div className="tabrow">
        <button className={'tab' + (isMgr ? ' on' : '')} onClick={() => { setTab('Manager'); setForm({}) }}>Manager Accounts</button>
        <button className={'tab' + (!isMgr ? ' on' : '')} onClick={() => { setTab('Coordinator'); setForm({}) }}>Coordinator Accounts</button>
      </div>

      <section className="form-card" style={{ marginBottom: 16 }}>
        <div className="form-sec-title"><span className="fs-ic"><Icon name="people" size={15} /></span>Create New {tab} Account</div>
        <div className="acct-grid">
          <div className="field"><label>Full Name<span className="req">*</span></label><input placeholder="Enter name" value={form.name || ''} onChange={e => set('name', e.target.value)} /></div>
          <div className="field"><label>Login Email (Username)<span className="req">*</span></label><input placeholder="name@tescostructures.in" value={form.email || ''} onChange={e => set('email', e.target.value)} /></div>
          <div className="field"><label>Employee ID (Optional)</label><input placeholder="EMP-…" value={form.emp || ''} onChange={e => set('emp', e.target.value)} /></div>
          {isMgr && <div className="field"><label>Designation / Role</label><Dropdown className="sel full" options={['Manager', 'BD Manager', 'Business Development Executive']} value={form.desig || 'Manager'} onChange={v => set('desig', v)} /></div>}
          <div className="field"><label>Password<span className="req">*</span></label><input type="password" placeholder="Password" value={form.password || ''} onChange={e => set('password', e.target.value)} /></div>
          <div className="field"><label>Confirm Password<span className="req">*</span></label><input type="password" placeholder="Re-enter password" value={form.confirm || ''} onChange={e => set('confirm', e.target.value)} /></div>
          <div className="field acct-create"><button className="btn pri" onClick={create}><Icon name="plus" size={15} color="#fff" /> Create</button></div>
        </div>
      </section>

      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Login Email</th><th>Employee ID</th>{isMgr && <th>Designation</th>}<th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.emp}</td>
                  {isMgr && <td><Tag text={r.desig} kind="violet" /></td>}
                  <td><Tag text={r.status} kind={r.status === 'Active' ? 'green' : 'gray'} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn sm" onClick={() => toast('Edit account')}><Icon name="doc" size={13} /> Edit</button>
                      <button className="btn sm" onClick={() => toast('Password reset link sent', 'info')}><Icon name="lock" size={13} /> Reset Password</button>
                      <button className="btn sm danger-btn" onClick={() => toggleStatus(i)}><Icon name="lock" size={13} /> {r.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default function Section() {
  const { moduleId, section } = useParams()
  const mod = MODULES[moduleId]
  const key = `${moduleId}/${section}`

  if (moduleId === 'sales' && section === 'team-logins') return <AccountsPage key={key} />
  if (moduleId === 'sales' && section === 'appointments') return <SalesAppointments key={key} />
  if (moduleId === 'sales' && section === 'notifications') return <SalesNotifications key={key} />
  if (moduleId === 'sales' && section === 'settings') return <SalesSettings key={key} />
  if (moduleId === 'sales' && section === 'approvals') return <SalesApprovals key={key} />
  if (moduleId === 'design' && section === 'notifications') return <DesignNotifications key={key} />
  if (moduleId === 'design' && section === 'team-accounts') return <DesignAccounts key={key} />
  if (moduleId === 'design' && section === 'design-team') return <DesignTeam key={key} />
  if (moduleId === 'design' && section === 'assigned-tasks') return <DesignAssignedTasks key={key} />
  if (moduleId === 'execution' && section === 'projects') return <ExecutionProjects key={key} />
  if (moduleId === 'execution' && section === 'my-sites') return <ExecutionTeamDashboard key={key} />
  if (moduleId === 'execution' && section === 'submit-update') return <ExecutionSubmitUpdate key={key} />
  if (moduleId === 'execution' && section === 'my-updates') return <ExecutionMyUpdates key={key} />
  if (moduleId === 'execution' && section === 'alerts') return <ExecutionAlerts key={key} />
  if (moduleId === 'execution' && section === 'work-schedule') return <ExecutionWorkSchedule key={key} />
  if (moduleId === 'execution' && section === 'account') return <AccountPage key={key} name="Vimal" role="Execution Head" />
  if (moduleId === 'erm' && section === 'attendance') return <div className="erm-scope" key={key}><ErmAttendance /></div>
  if (moduleId === 'erm' && section === 'leave-management') return <div className="erm-scope" key={key}><ErmLeave /></div>
  if (moduleId === 'erm' && section === 'allowance') return <div className="erm-scope" key={key}><ErmAllowance /></div>
  if (moduleId === 'erm' && section === 'payslip') return <div className="erm-scope" key={key}><ErmPayslip /></div>
  if (moduleId === 'erm' && section === 'notifications') return <div className="erm-scope" key={key}><ErmNotifications /></div>
  if (moduleId === 'erm' && section === 'raise-complaint') return <div className="erm-scope" key={key}><ErmComplaint /></div>
  if (moduleId === 'erm' && section === 'manager-access') return <div className="erm-scope" key={key}><ErmManagerAccess /></div>
  if (moduleId === 'erm' && section === 'profile') return <div className="erm-scope" key={key}><ErmProfile /></div>
  if (moduleId === 'hrms' && section === 'employees') return <HrmsEmployees key={key} />
  if (moduleId === 'hrms' && section === 'department') return <HrmsDepartment key={key} />
  if (moduleId === 'hrms' && section === 'designation') return <HrmsDesignation key={key} />
  if (moduleId === 'hrms' && section === 'allowance') return <HrmsAllowance key={key} />
  if (moduleId === 'hrms' && section === 'payroll') return <HrmsPayroll key={key} />
  if (moduleId === 'hrms' && section === 'attendance') return <HrmsAttendance key={key} />
  if (moduleId === 'hrms' && section === 'leave-permission') return <HrmsLeave key={key} />
  if (moduleId === 'hrms' && section === 'approvals') return <HrmsApprovals key={key} />
  if (moduleId === 'hrms' && section === 'assets') return <HrmsAssets key={key} />
  if (moduleId === 'hrms' && section === 'announcements') return <HrmsAnnouncements key={key} />
  if (moduleId === 'hrms' && section === 'complaint-register') return <HrmsComplaint key={key} />
  if (moduleId === 'hrms' && section === 'reports') return <HrmsReports key={key} />
  if (moduleId === 'hrms' && section === 'settings') return <HrmsSettings key={key} />
  if (moduleId === 'hrms' && section === 'new-employee') return <HrmsNewEmployee key={key} />
  if (moduleId === 'hrms' && section === 'live-tracking') return <HrmsLiveTracking key={key} />
  if (moduleId === 'hrms' && section === 'daily-routes') return <HrmsDailyRoutes key={key} />
  if (moduleId === 'procurement' && section === 'vendors') return <ProcVendors key={key} />
  if (moduleId === 'procurement' && section === 'fabricators') return <ProcFabricators key={key} />
  if (moduleId === 'procurement' && section === 'projects') return <ProcProjects key={key} />
  if (moduleId === 'procurement' && section === 'purchase-orders') return <ProcPurchaseOrders key={key} />
  if (moduleId === 'procurement' && section === 'material-requests') return <ProcMaterialRequests key={key} />
  if (moduleId === 'procurement' && section === 'sales-handovers') return <ProcSalesHandovers key={key} />
  if (moduleId === 'procurement' && section === 'delivery-challan') return <ProcDeliveryChallan key={key} />
  if (moduleId === 'procurement' && section === 'payment-progress') return <ProcPaymentProgress key={key} />
  if (SECTIONS[key]) return <ListPage key={key} def={SECTIONS[key]} moduleId={moduleId} section={section} />
  if (FORMS[key]) return <FormPage key={key} def={FORMS[key]} moduleId={moduleId} section={section} />
  if (section === 'reports' || section === 'team-report') return <ReportsPage key={key} mod={mod} />
  if (section === 'settings') return <SettingsPage key={key} mod={mod} />
  if (section === 'profile' || section === 'my-account') return <SettingsPage key={key} mod={mod} profile />

  // graceful fallback for sections without a dedicated definition yet
  const label = mod?.nav.find(n => slug(n) === section) || 'Section'
  return (
    <>
      <PageHead title={label} sub={`${mod?.name} · ${label}`} newLabel="New" />
      <div className="panel">
        <div className="empty">
          <Icon name={navIcons[label] || 'grid'} size={30} />
          <p>No records yet for <b>{label}</b>.</p>
        </div>
      </div>
    </>
  )
}
