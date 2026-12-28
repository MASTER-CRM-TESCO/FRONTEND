// Attendance, requests from employees, reports and field staff.
import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { saved } from '../../lib/act.js'
import { formDialog, infoDialog } from '../../lib/dialog.jsx'
import { useApi } from '../../live/useLive.js'
import { ListState } from '../../components/ListPage.jsx'
import { dmy, inr, todayISO, uniq, fmtRange, clock, hhmm, timeAgo, words } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, StatCard, HCalendar, MonthSelect, matches, nameOf, avColor, initials, monthNow, mapLink, useEvery, DAY, Downloads, GroupBars, monthsOnRecord } from './kit.jsx'
import TrackMap from './TrackMap.jsx'

const all = (r) => r
const longDay = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

/* ===== ATTENDANCE MANAGEMENT ===== */
function PersonMonth({ r }) {
  const [m, setM] = useState({ month: +r.date.slice(5, 7), year: +r.date.slice(0, 4) })
  const res = useApi(`/hrms/attendance/person?employeeId=${r.employeeId}&month=${m.month}&year=${m.year}`), s = res.data?.summary, rows = res.data?.rows || []
  return (
    <div className="hrms-scope">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Emp name={r.name} sub={`${r.employeeId} · ${r.role || ''}`} />
        <Acts><MonthSelect value={m} onChange={setM} aria-label="Month" style={{ height: 34 }} /><Downloads name={`attendance-${r.employeeId}-${m.year}-${m.month}`} title={`Attendance of ${r.name}`} cols={['Date', 'Status', 'Check In', 'Check Out', 'Work Hours']} rows={[...rows].reverse().map((d) => [dmy(d.date), DAY[d.status], clock(d.checkIn, ''), clock(d.checkOut, ''), hhmm(d.workedHours)])} /></Acts>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>{[['Date', dmy(r.date)], ['Status', DAY[r.status] || '—'], ['Check In', clock(r.checkIn)], ['Check Out', clock(r.checkOut)], ['Work Hours', r.workedHours ? hhmm(r.workedHours) : '—'], ['Email', r.email || '—'], ['Department', r.department || '—']].map(([l, v]) => <div key={l} style={{ flex: '1 1 130px', background: '#f8fafc', border: '1px solid var(--h-line)', borderRadius: 10, padding: '8px 12px', minWidth: 0 }}><div className="h-emp-sub">{l}</div><div style={{ fontWeight: 700, fontSize: 13, overflowWrap: 'anywhere' }}>{v}</div></div>)}</div>
      <div className="stats-row" style={{ margin: '14px 0' }}>{[['Present', s?.present, '#16a34a'], ['Late', s?.late, '#d97706'], ['Absent', s?.absent, '#ef4444'], ['Permission', s?.permission, '#8b5cf6'], ['Hours', s && hhmm(s.workedHours), '#3b82f6']].map(([l, v, c]) => <div className="stat-card" key={l} style={{ padding: 12, gap: 4 }}><div className="stat-value" style={{ color: c }}>{v ?? '…'}</div><div className="stat-label">{l}</div></div>)}</div>
      <HTable bare size={8} res={res} rows={rows} empty="No attendance in this month." cols={['Date', 'Check In', 'Check Out', 'Hours', 'Status']} row={(d) => <tr key={d._id}><td>{dmy(d.date)}</td><td>{clock(d.checkIn)}</td><td>{clock(d.checkOut)}</td><td>{hhmm(d.workedHours)}</td><td><Pill text={DAY[d.status]} /></td></tr>} />
    </div>
  )
}
// The original HRMS lets HR set a day to Present, and nothing else.
export const markDay = (r, date) => formDialog({
  title: `Mark as Present: ${r.name}`, submitLabel: 'Mark as Present', width: 460, message: `${longDay(date)}. The day counts as Present in HRMS and ERM, also without a check-in. This cannot be changed back here.`, values: { note: r.note || '' },
  fields: [{ k: 'note', label: 'Reason', type: 'textarea', wide: true }],
  onSubmit: async (v) => { saved('Marked as Present', await api.patch('/hrms/attendance/mark', { employeeId: r.employeeId, date, status: 'present', note: v.note || '' })) },
})
const CARDS = [['present', 'Present', '#16a34a', 'checkcircle', (r) => ['present', 'late'].includes(r.status)], ['absent', 'Absent', '#ef4444', 'xcircle', (r) => r.status === 'absent'], ['permission', 'Permission', '#8b5cf6', 'clock', (r) => r.hasPermission || r.status === 'permission'], ['late', 'Late', '#eab308', 'clock', (r) => r.status === 'late']]
export function HrmsAttendance() {
  const [params, setParams] = useSearchParams()
  const day = params.get('date') || todayISO(), setDay = (d) => setParams({ date: d }, { replace: true })
  const res = useApi(`/hrms/attendance?date=${day}`, all), rows = res.data?.data || []
  const [filter, setFilter] = useState(params.get('show') || ''), [q, setQ] = useState('')
  const shown = rows.filter((r) => !filter || CARDS.find((c) => c[0] === filter)?.[4](r)).filter((r) => matches(q, r.name, r.employeeId, r.role, r.department))
  const short = new Date(`${day}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return (
    <div className="hrms-scope">
      <HHead title="Attendance Management" sub="Monitor daily logs, select calendar dates, and manage leave/permission requests.">
        <Downloads name={`attendance-${day}`} title={`Attendance, ${longDay(day)}`} cols={['Emp ID', 'Name', 'Role', 'Department', 'Check In', 'Check Out', 'Work Hours', 'Status']} rows={shown.map((r) => [r.employeeId, r.name, r.role, r.department, clock(r.checkIn, ''), clock(r.checkOut, ''), hhmm(r.workedHours), DAY[r.status]])} />
      </HHead>
      <div className="stats-row n4">{CARDS.map(([k, l, c, ic, test]) => <StatCard key={k} label={l} value={rows.filter(test).length} color={c} icon={ic} badge={short} on={filter === k} onClick={() => setFilter(filter === k ? '' : k)} />)}</div>
      <div className="h-side">
        <HCalendar past selected={day} onSelect={(d) => d <= todayISO() && setDay(d)} />
        <div className="h-table-card">
          <div className="h-toolbar" style={{ padding: '12px 14px', margin: 0, borderBottom: '1px solid var(--h-line)' }}>
            <SearchBox value={q} onChange={setQ} placeholder="Search by name, ID, role or dept…" />
            <span className="h-emp-sub">Daily Logs: {longDay(day)}{res.data?.holiday ? ' · Holiday' : ''}</span>
            {filter && <button className="hbtn sm" onClick={() => setFilter('')}><Icon name="x" size={13} /> Clear</button>}
          </div>
          <HTable bare rows={shown} res={res} empty={rows.length ? 'Nobody matches.' : 'No employees to show for this day.'} cols={['Emp ID', 'Name', 'Role', 'Department', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Action']} row={(r) => (
            <tr key={r.employeeId} className="h-row" onClick={() => infoDialog({ title: 'Employee Detail', width: 720, body: <PersonMonth r={r} /> })}>
              <td style={{ fontWeight: 700 }}>{r.employeeId}</td><td><Emp name={r.name} /></td><td>{r.role || '—'}</td><td>{r.department || '—'}</td>
              <td style={{ color: r.checkIn ? '#15803d' : 'var(--h-light)', fontWeight: 600 }}>{clock(r.checkIn)}</td><td style={{ color: r.checkOut ? '#15803d' : 'var(--h-light)', fontWeight: 600 }}>{clock(r.checkOut)}</td>
              <td style={{ fontWeight: 600 }}>{r.workedHours ? hhmm(r.workedHours) : '—'}</td>
              <td><Pill text={DAY[r.status]} />{r.hrOverride && <div className="h-emp-sub">Set by HR</div>}</td>
              <td onClick={(e) => e.stopPropagation()}>{day <= todayISO() && !['present', 'late', 'holiday'].includes(r.status) ? <Btn onClick={() => markDay(r, day)}>Mark Present</Btn> : '—'}</td>
            </tr>
          )} />
        </div>
      </div>
    </div>
  )
}

/* ===== requests: leave, permission, attendance corrections ===== */
const KINDS = { leave: ['Leave', '#f59e0b', '#fffbeb', 'sun'], permission: ['Permission', '#8b5cf6', '#f5f3ff', 'clock'], attendance: ['Attendance', '#3b82f6', '#eff6ff', 'calcheck'] }
const lengthOf = (r) => (r.requestType === 'permission' ? `${r.durationHours} hrs` : `${r.daysCount} ${r.daysCount === 1 || r.daysCount === 0.5 ? 'day' : 'days'}`)
const Filed = ({ r }) => (r.createdAt ? <div className="h-emp-sub">Requested: {dmy(r.createdAt)}</div> : null)
const rangeOf = (r) => (r.requestType === 'permission' ? `${dmy(r.date)}, ${r.startTime}–${r.endTime}` : fmtRange(r))
const managerCell = (r) => r.managerStatus || (r.managerName ? 'Awaiting Manager' : 'No manager')
const ManagerCell = ({ r }) => <><Pill text={managerCell(r)} />{r.managerStatusBy ? <div className="h-emp-sub">{r.managerStatusBy}</div> : r.managerName && <div className="h-emp-sub">{r.managerName}</div>}{(r.managerComment || r.amountComment) && <div className="h-emp-sub">“{r.managerComment || r.amountComment}”</div>}</>

// HR's decision, with an optional comment. A claim also takes the amount to pay.
function decide(path, r, decision, extra = {}) {
  const ok = decision === 'Approved'
  formDialog({
    title: `${ok ? 'Approve' : 'Reject'} Request: ${r.employeeName}`, submitLabel: ok ? 'Confirm Approved' : 'Confirm Rejected', danger: !ok, width: 480, message: extra.message || 'Write a message to the employee explaining your decision.', values: extra.values,
    fields: [...(ok ? extra.fields || [] : []), { k: 'comment', label: 'Comment for the employee', type: 'textarea', wide: true, placeholder: ok ? 'e.g., Approved for the requested period.' : 'e.g., Please choose another date.' }],
    onSubmit: async (v) => { await api.post(`/hrms/${path}/${r._id}/decision`, { decision, comment: v.comment || '', ...(ok ? extra.body?.(v) : {}) }); saved(ok ? 'Request approved' : 'Request rejected') },
  })
}
const setManager = (r) => formDialog({
  title: `Manager's answer: ${r.employeeName}`, submitLabel: 'Save', width: 480, message: r.managerName ? `${r.managerName} has not answered in ERM yet. Record their answer only if they have given it to you.` : 'This employee has no manager on record. Record the answer of whoever is responsible for them; HR decides after that.', values: { decision: 'Approved' },
  fields: [{ k: 'decision', label: 'Decision', type: 'select', required: true, wide: true, options: ['Approved', 'Rejected'] }],
  onSubmit: async (v) => { await api.post(`/hrms/leave-requests/${r._id}/manager-status`, v); saved('Manager status saved') },
})
function Decide({ r, path, extra, onManager }) {
  if (r.status !== 'pending') return <span className="h-emp-sub">{r.reviewedBy ? `Finalised by ${r.reviewedBy}` : 'Finalised'}</span>
  if (r.managerStatus !== 'Approved') return onManager && !r.managerStatus ? <Btn onClick={() => onManager(r)}>Set manager status</Btn> : <span className="h-emp-sub">{r.managerStatus === 'Rejected' ? 'Rejected by the manager' : 'Waiting for the manager'}</span>
  return <Acts><Btn green onClick={() => decide(path, r, 'Approved', extra)}>Approve</Btn><Btn red onClick={() => decide(path, r, 'Rejected')}>Reject</Btn></Acts>
}

/* ===== LEAVE & PERMISSION DIRECTORY ===== */
export function HrmsLeave() {
  const [tab, setTab] = useState('leave'), [day, setDay] = useState(todayISO()), [q, setQ] = useState('')
  const res = useApi('/hrms/leave-requests'), live = (res.data || []).filter((r) => ['pending', 'approved'].includes(r.status))
  const covers = (r) => (r.requestType === 'permission' ? r.date === day : r.startDate <= day && r.endDate >= day)
  const of = (k) => live.filter((r) => (r.requestType || 'leave') === k), rows = of(tab).filter(covers).filter((r) => matches(q, r.employeeName, r.employeeId, r.designation, r.reason))
  const marked = new Set(of(tab).flatMap((r) => { if (r.requestType === 'permission') return [r.date]; const out = []; for (let d = new Date(`${r.startDate}T00:00:00`); todayISO(d) <= r.endDate && out.length < 366; d.setDate(d.getDate() + 1)) out.push(todayISO(d)); return out }))
  return (
    <div className="hrms-scope">
      <HHead title="Leave & Permission Directory" sub="View list of employees currently on leave or out on permissions, and manage requests.">
        <Downloads name={`${tab}-${day}`} title={`Employees on ${tab}, ${longDay(day)}`} cols={['Employee', 'Emp ID', 'Type', 'Duration', 'Date Range', 'Reason', 'Manager Status', 'Status']} rows={rows.map((r) => [r.employeeName, r.employeeId, r.leaveType || r.permissionType, lengthOf(r), rangeOf(r), r.reason, managerCell(r), words(r.status)])} />
      </HHead>
      <div className="stats-row n2">{[['leave', 'On Leave'], ['permission', 'On Permission']].map(([k, l]) => <StatCard key={k} label={l} value={of(k).filter((r) => covers(r) && r.status === 'approved').length} color={KINDS[k][1]} icon={KINDS[k][3]} badge={dmy(day).slice(0, 5)} on={tab === k} onClick={() => setTab(k)} />)}</div>
      <div className="h-side">
        <HCalendar selected={day} onSelect={setDay} marked={marked} />
        <div className="h-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">{tab === 'leave' ? 'Employees on Leave' : 'Employees on Permission'}: {longDay(day)}</div><div className="card-subtitle">Showing active records matching selected calendar date.</div><div className="h-toolbar" style={{ margin: '10px 0 0' }}><SearchBox value={q} onChange={setQ} placeholder="Search name, role or reason…" /></div></div>
          <HTable bare rows={rows} res={res} empty={`Nobody is on ${tab} on this day.`} cols={['Employee', 'Type', 'Duration', 'Date Range', 'Reason', 'Manager Status', 'Status', 'Action']} row={(r) => (
            <tr key={r._id}>
              <td><Emp name={r.employeeName} sub={[r.designation, r.department].filter(Boolean).join(' • ') || r.employeeId} /></td>
              <td><Pill text={r.leaveType || r.permissionType} kind={tab === 'leave' ? 'amber' : 'violet'} /></td><td style={{ fontWeight: 600 }}>{lengthOf(r)}</td><td>{rangeOf(r)}<Filed r={r} /></td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td>
              <td><ManagerCell r={r} /></td><td><Pill text={r.status === 'pending' ? 'Requested' : tab === 'leave' ? 'On Leave' : 'Permission'} /></td>
              <td><Decide r={r} path="leave-requests" onManager={setManager} /></td>
            </tr>
          )} />
        </div>
      </div>
    </div>
  )
}

/* ===== APPROVALS ===== */
const STATUSES = ['pending', 'approved', 'rejected']
export const HrmsAttendanceRequests = () => <HrmsApprovals only="attendance" />
export function HrmsApprovals({ only }) {
  const [params, setParams] = useSearchParams(), tab = only || (KINDS[params.get('tab')] ? params.get('tab') : 'leave'), [status, setStatus] = useState('pending'), [q, setQ] = useState('')
  const leaves = useApi('/hrms/leave-requests'), fixes = useApi('/hrms/attendance-requests')
  const of = (k) => (k === 'attendance' ? fixes.data || [] : (leaves.data || []).filter((r) => (r.requestType || 'leave') === k))
  const rows = of(tab).filter((r) => (!status || r.status === status) && matches(q, r.employeeName, r.employeeId, r.reason)), att = tab === 'attendance'
  const first = (r) => <td><Emp name={r.employeeName} sub={att ? `${r.employeeId} · ${r.department || '—'}` : r.designation || r.employeeId} /></td>
  return (
    <div className="hrms-scope">
      <HHead title={only ? 'Attendance Requests' : 'Leave & Permission Requests'} sub={only ? 'Regularisation requests from ERM employees.' : 'Manage and track employee leave and permission requests.'} />
      {!only && <div className="stats-row n3">{Object.entries(KINDS).map(([k, [l, c, bg, ic]]) => <StatCard key={k} label={`${l} Requests`} value={of(k).filter((r) => r.status === 'pending').length} sub="pending review" color={c} bg={bg} icon={ic} on={tab === k} onClick={() => setParams({ tab: k }, { replace: true })} />)}</div>}
      <div className="h-table-card">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="card-title">{status ? words(status) : 'All'} {KINDS[tab][0]} Requests</div>
          <SearchBox value={q} onChange={setQ} placeholder="Search name / id / reason…" />
          <div className="h-tabs">{[...STATUSES, ''].map((s) => <button key={s} className={`h-tab ${status === s ? 'on' : ''}`} style={{ height: 32, padding: '0 12px' }} onClick={() => setStatus(s)}>{s ? words(s) : 'All'}</button>)}</div>
        </div>
        <HTable bare rows={rows} res={att ? fixes : leaves} empty={`No ${status} ${KINDS[tab][0].toLowerCase()} requests.`} cols={att ? ['Employee', 'Date', 'Filed', 'Reason', 'Manager Status', 'HR Status', 'HR Action'] : ['Employee', 'Type', 'Duration', 'Date Range', 'Reason', 'Manager Status', 'Status', 'Action']} row={(r) => (att ? (
          <tr key={r._id}>{first(r)}<td>{dmy(r.date)}</td><td>{dmy(r.createdAt)}</td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td><td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td>
            <td>{r.status === 'approved' ? <Btn onClick={() => markDay({ name: r.employeeName, employeeId: r.employeeId, note: r.reason }, r.date)}>Mark the day</Btn> : <Decide r={r} path="attendance-requests" extra={{ message: 'Approving records your decision. Use “Mark the day” afterwards if the day should count as Present.' }} />}</td></tr>
        ) : (
          <tr key={r._id}>{first(r)}<td><Pill text={r.leaveType || r.permissionType} kind={tab === 'leave' ? 'amber' : 'violet'} /></td><td style={{ fontWeight: 600 }}>{lengthOf(r)}</td><td>{rangeOf(r)}<Filed r={r} /></td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td><td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td><td><Decide r={r} path="leave-requests" onManager={setManager} /></td></tr>
        ))} />
      </div>
    </div>
  )
}

/* ===== ALLOWANCE APPROVALS ===== */
export function HrmsAllowance() {
  const [type, setType] = useState('petrol'), [who, setWho] = useState('')
  const res = useApi('/hrms/allowances'), ofType = (res.data || []).filter((r) => r.type === type), rows = ofType.filter((r) => !who || r.employeeId === who)
  const sum = (f) => rows.reduce((s, r) => s + (f(r) || 0), 0)
  const TILE = [['Total Amount', sum((r) => r.amount), '#0f172a', '#f8fafc'], ['Approved Amount', sum((r) => r.status === 'approved' && r.approvedAmount), '#15803d', '#f0fdf4'], ['Rejected Amount', sum((r) => r.status !== 'pending' && r.rejectedAmount), '#b91c1c', '#fef2f2'], ['Pending Amount', sum((r) => r.status === 'pending' && r.amount), '#d97706', '#fffbeb']]
  const people = uniq(ofType.map((r) => r.employeeId)).map((id) => ofType.find((r) => r.employeeId === id))
  const COLS = ['Request ID', 'Employee', 'Route (From → To)', 'Date', 'Distance', 'Claim Amount', 'Approved ₹', 'Rejected ₹', 'Manager Status', 'Status']
  const FILE = ['Request ID', 'Employee', 'Date', 'From', 'To', 'Distance (km)', 'Claim (Rs)', 'Approved (Rs)', 'Rejected (Rs)', 'Status', 'Manager Status', 'Note']
  const reqId = (r) => `${r.type === 'petrol' ? 'PA' : 'TA'}-${String(r._id).slice(-6).toUpperCase()}`
  const cells = (r) => [reqId(r), r.employeeName, dmy(r.date), r.fromLocation, r.toLocation, r.distance || 0, r.amount, r.approvedAmount || 0, r.rejectedAmount || 0, words(r.status), managerCell(r), r.amountComment || r.notes]
  const extra = (r) => ({
    message: `${r.employeeName} claimed ${inr(r.amount)}.${r.approvedAmount ? ` The manager approved ${inr(r.approvedAmount)}.` : ''}`, values: { amount: String(r.approvedAmount || r.amount) },
    fields: [{ k: 'amount', label: 'Approved amount (₹)', type: 'amount', required: true, wide: true, check: (v) => (Number(v) > r.amount ? `At most ${inr(r.amount)}` : '') }], body: (v) => ({ approvedAmount: Number(v.amount) }),
  })
  const tabBtn = (k, l, ic, c) => <button onClick={() => setType(k)} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 20px', borderRadius: 25, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, background: type === k ? '#fff' : 'transparent', color: type === k ? c : '#64748b' }}><Icon name={ic} size={15} /> {l}</button>
  return (
    <div className="hrms-scope">
      <HHead title="Allowance Approvals" sub="Manage and approve Petrol and Travel allowance requests.">
        <div style={{ display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 30, border: '1px solid #e2e8f0' }}>{tabBtn('petrol', 'Petrol', 'receipt', '#43a047')}{tabBtn('travel', 'Travel', 'truck', '#3b82f6')}</div>
      </HHead>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {TILE.map(([l, v, c, bg]) => <div key={l} style={{ flex: '1 1 160px', background: bg, border: '1px solid var(--h-line)', borderRadius: 12, padding: '14px 18px' }}><div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--h-mut)', textTransform: 'uppercase', letterSpacing: .4 }}>{l}</div><div style={{ fontSize: 22, fontWeight: 800, color: c, marginTop: 6 }}>{inr(v)}</div></div>)}
      </div>
      <div className="h-toolbar" style={{ justifyContent: 'space-between' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--h-mut)' }}>Filter employee: <select className="h-select" style={{ height: 36 }} value={who} onChange={(e) => setWho(e.target.value)}><option value="">All employees</option>{people.map((r) => <option key={r.employeeId} value={r.employeeId}>{r.employeeName}</option>)}</select></label>
        <Acts><Downloads name={`allowances-${type}`} title={`${words(type)} Allowance Requests`} cols={FILE} rows={rows.map(cells)} /></Acts>
      </div>
      <HTable cols={[...COLS, 'Action']} rows={rows} res={res} empty="No requests found." row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{reqId(r)}</td><td><Emp name={r.employeeName} sub={r.employeeId} /></td>
          <td style={{ color: 'var(--h-mut)' }}>{r.fromLocation} → {r.toLocation}{r.notes && <div className="h-emp-sub">{r.notes}</div>}</td>
          <td>{dmy(r.date)}</td><td>{r.distance ? `${r.distance} km` : '—'}{r.distanceSource === 'gps' && <div className="h-emp-sub">Recorded</div>}</td><td style={{ fontWeight: 700 }}>{inr(r.amount)}</td>
          <td style={{ color: '#15803d', fontWeight: 600 }}>{r.approvedAmount || r.status === 'approved' ? inr(r.approvedAmount) : '—'}</td><td style={{ color: '#b91c1c', fontWeight: 600 }}>{r.rejectedAmount ? inr(r.rejectedAmount) : '—'}</td>
          <td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td><td><Decide r={r} path="allowances" extra={extra(r)} /></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== REPORTS CENTER ===== */
const REPORT_TYPES = [['employee', 'Employee Master', 'Full workforce headcount, department distribution and status overview.', 'id', '#4299e1'], ['attendance', 'Attendance Report', 'Late arrivals, leaves, permissions and daily attendance patterns.', 'clock', '#43a047']]
const monthEnds = ({ month, year }) => { const p = `${year}-${String(month).padStart(2, '0')}`, last = `${p}-${new Date(year, month, 0).getDate()}`; return [`${p}-01`, last > todayISO() ? todayISO() : last] }
export function HrmsReports() {
  const [rid, setRid] = useState('attendance'), [m, setM] = useState(monthNow()), [[from, to], setRange] = useState(monthEnds(monthNow())), [q, setQ] = useState('')
  const att = useApi(rid === 'attendance' && from && to && from <= to ? `/hrms/reports/attendance?from=${from}&to=${to}` : null), emps = useApi(rid === 'employee' ? '/hrms/employees' : null)
  const active = REPORT_TYPES.find((r) => r[0] === rid), isAtt = rid === 'attendance', res = isAtt ? att : emps, data = res.data || []
  const sum = (k) => data.reduce((s, r) => s + (r[k] || 0), 0), gone = data.filter((r) => ['Terminated', 'Inactive'].includes(r.status)).length
  const SUMMARY = isAtt
    ? [['Total Present', sum('present'), '#16a34a', '#f0fdf4', 'checkcircle'], ['Late Arrivals', sum('late'), '#eab308', '#fffbeb', 'clock'], ['Permission', sum('permission'), '#8b5cf6', '#f5f3ff', 'clock'], ['Absent Days', sum('absent'), '#ef4444', '#fef2f2', 'xcircle'], ['Total Employees', data.length, '#3b82f6', '#eff6ff', 'users']]
    : [['Total Employees', data.length, '#3b82f6', '#eff6ff', 'users'], ['Active', data.length - gone, '#16a34a', '#f0fdf4', 'checkcircle'], ['Resigned', gone, '#ef4444', '#fef2f2', 'xcircle']]
  const COLS = isAtt ? ['Employee', 'Emp ID', 'Department', 'Designation', 'Present', 'Late', 'Permission', 'Absent', 'Half Day', 'LOP', '1/2 LOP', 'Manager', 'Status'] : ['Employee', 'Emp ID', 'Department', 'Designation', 'Manager', 'Status']
  const cells = (r) => (isAtt ? [r.name, r.employeeId, r.department, r.designation, r.present, r.late, r.permission, r.absent, r.halfday, r.lop, r.halfLop || 0, r.manager, r.status || 'Active'] : [nameOf(r), r.employeeId, r.departmentName, r.designationTitle, r.assignedTo, r.status])
  const rows = data.filter((r) => matches(q, ...cells(r).slice(0, 5)))
  const TINT = { 4: '#15803d', 5: '#b45309', 7: '#dc2626', 9: '#dc2626', 10: '#ea580c' }
  const gone1 = (r) => (['Terminated', 'Inactive'].includes(r.status) ? 1 : 0), dept = (r) => r.department || r.departmentName || 'Unknown'
  // Bars never count a day twice: Present is on-time attendance only, late days have their own bar.
  const SERIES = isAtt ? [['present', 'Present', '#4CAA17'], ['late', 'Late', '#ECC94B'], ['permission', 'Permission', '#9F7AEA'], ['absent', 'Absent', '#FC8181']] : [['active', 'Active', '#4CAA17'], ['resigned', 'Resigned', '#FC8181']]
  const chart = uniq(data.map(dept)).sort().map((name) => { const of = data.filter((r) => dept(r) === name), t = (f) => of.reduce((n, r) => n + (f(r) || 0), 0); return { name, present: t((r) => r.onTime), late: t((r) => r.late), permission: t((r) => r.permission), absent: t((r) => r.absent), active: t((r) => 1 - gone1(r)), resigned: t(gone1) } })
  const title = isAtt ? `${active[1]} · ${dmy(from)} to ${dmy(to)}` : active[1]
  return (
    <div className="hrms-scope">
      <HHead title="Reports Center" sub="Generate full calendar date-based HR reports.">
        <Downloads name={isAtt ? `attendance-report-${from}-to-${to}` : 'employee-master'} title={title} cols={COLS} rows={rows.map(cells)} />
      </HHead>
      <div className="h-side" style={{ '--side': '240px' }}>
        <div className="card" style={{ padding: 8, alignSelf: 'start' }}>
          <div style={{ padding: '12px 14px 8px', borderBottom: '1px solid var(--h-line)', marginBottom: 6 }}><div style={{ fontSize: 10, fontWeight: 800, color: 'var(--h-light)', textTransform: 'uppercase', letterSpacing: .8 }}>Report Type</div></div>
          {REPORT_TYPES.map(([id, l, d, ic, c]) => {
            const on = rid === id
            return (
              <div key={id} role="button" onClick={() => setRid(id)} style={{ display: 'flex', gap: 10, padding: 11, borderRadius: 10, cursor: 'pointer', background: on ? 'var(--h-primary-light)' : 'transparent', marginBottom: 2 }}>
                <span style={{ width: 32, height: 32, borderRadius: 9, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? c + '20' : '#f1f5f9' }}><Icon name={ic} size={16} color={on ? c : '#64748b'} /></span>
                <div><div style={{ fontSize: 13, fontWeight: on ? 700 : 600, color: on ? c : 'var(--h-ink)' }}>{l}</div><div style={{ fontSize: 10, color: 'var(--h-light)', marginTop: 1 }}>{d}</div></div>
              </div>
            )
          })}
          {isAtt && <div style={{ padding: '14px 10px 6px', borderTop: '1px solid var(--h-line)', marginTop: 8 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--h-light)', textTransform: 'uppercase', letterSpacing: .8, marginBottom: 10 }}>Date Range</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--h-light)', marginBottom: 4 }}>Quick Select</div>
            <MonthSelect value={m} count={monthsOnRecord()} onChange={(x) => { setM(x); setRange(monthEnds(x)) }} aria-label="Month" style={{ width: '100%', marginBottom: 12 }} />
            {[['From Date', from, (v) => setRange([v, to])], ['To Date', to, (v) => setRange([from, v])]].map(([l, v, set]) => <label key={l} style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--h-light)', marginBottom: 12 }}>{l}<input type="date" className="h-input" max={todayISO()} value={v} onChange={(e) => set(e.target.value)} style={{ marginTop: 4 }} /></label>)}
            {from > to ? <span className="h-bad">From Date must be before To Date.</span> : <span className="h-emp-sub">HRMS counts whole months.</span>}
          </div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <div className={`stats-row ${isAtt ? '' : 'n3'}`}>{SUMMARY.map(([l, v, c, bg, ic]) => <StatCard key={l} label={l} value={v} color={c} bg={bg} icon={ic} />)}</div>
          {data.length > 0 && <div className="card"><div className="card-title" style={{ marginBottom: 12 }}>{title}</div><GroupBars data={chart} series={SERIES} /></div>}
          <div className="h-table-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}><div><div className="card-title">Detailed {active[1]} Data</div><div className="card-subtitle">{active[2]} Showing {rows.length} records.</div></div><SearchBox value={q} onChange={setQ} placeholder="Search…" /></div>
            <HTable bare cols={COLS} rows={rows} res={res} empty="Nothing to report for this choice." row={(r) => <tr key={r.employeeId || r._id}>{cells(r).map((c, i) => <td key={i} style={i === 1 ? { fontWeight: 700 } : isAtt && TINT[i] && c ? { color: TINT[i], fontWeight: 600 } : undefined}>{i === 0 ? <Emp name={c} /> : i === COLS.length - 1 ? <Pill text={c || 'Active'} /> : c === '' || c == null ? '—' : c}</td>)}</tr>} />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== routes ===== */
// The recorded points, thinned to at most a dozen stops with the first and last kept.
function stops(pts) {
  const step = Math.max(1, Math.ceil(pts.length / 12))
  return pts.filter((_, i) => i % step === 0 || i === pts.length - 1)
}
export const routeLink = (pts) => `https://www.google.com/maps/dir/${pts.slice(0, 1).concat(pts.length > 1 ? stops(pts).slice(1) : []).map((p) => `${p.lat},${p.lng}`).join('/')}`
const placeName = (p) => (!p ? '—' : p.office ? 'Office' : `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`)
const Place = ({ p }) => (p ? <a href={mapLink(p)} target="_blank" rel="noreferrer" className="link">{placeName(p)}</a> : '—')
function RouteBody({ employeeId, date }) {
  const res = useApi(`/hrms/daily-routes/${encodeURIComponent(employeeId)}?date=${date}`), points = res.data || [], list = stops(points)
  if (!list.length) return <ListState loading={res.loading} error={res.error} onRetry={res.reload} text="No location was shared on this day." />
  return (
    <div className="hrms-scope">
      <div style={{ borderRadius: 12, overflow: 'hidden' }}><TrackMap route={points} height={300} /></div>
      {list.length > 1 && <a className="hbtn sm" style={{ alignSelf: 'flex-start' }} href={routeLink(points)} target="_blank" rel="noreferrer"><Icon name="route" size={13} /> Open the route in Google Maps</a>}
      <div style={{ position: 'relative', paddingLeft: 24 }}>
        <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: 'var(--h-mid)' }} />
        {list.map((p, i) => (
          <div key={i} style={{ position: 'relative', paddingBottom: 18 }}>
            <span style={{ position: 'absolute', left: -24, top: 2, width: 16, height: 16, borderRadius: '50%', background: i === 0 || i === list.length - 1 ? 'var(--h-primary)' : '#fff', border: '2px solid var(--h-primary)' }} />
            <a href={mapLink(p)} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 14, color: 'inherit' }}>{p.office ? 'Office' : `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}</a>
            <div className="h-emp-sub">{p.at ? clock(p.at) : ''}{i === 0 ? ' Start' : i === list.length - 1 ? ' End' : ''}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
const viewRoute = (employeeId, name, date) => infoDialog({ title: `Route of ${name}, ${dmy(date)}`, width: 560, body: <RouteBody employeeId={employeeId} date={date} /> })

/* ===== LIVE TRACKING ===== */
const GROUPS = [['', 'All'], ['active', 'Active'], ['office', 'In Office'], ['offline', 'Offline']]
const GROUP_PILL = { active: ['Active', 'green'], office: ['In Office', 'blue'], offline: ['Offline', 'gray'] }
const last31 = (from) => { const d = new Date(`${from}T00:00:00`); d.setDate(d.getDate() + 30); return todayISO(d) }

// One person's days between two dates, once other dates than today are chosen.
function TravelReport({ who, from, to }) {
  const wrong = from > to ? 'From must be before To.' : to > last31(from) ? 'Choose at most 31 days.' : ''
  const res = useApi(wrong ? null : `/hrms/travel-report?employeeId=${encodeURIComponent(who.employeeId)}&from=${from}&to=${to}`), rows = res.data || []
  const details = (d) => (!d.from && !d.to ? 'No route' : !d.to ? placeName(d.from) : `${placeName(d.from)} → ${placeName(d.to)}`)
  const km = rows.reduce((t, d) => t + d.km, 0), title = `Travel Report — ${who.name} (${who.employeeId})`
  const COLS = ['Date', 'Employee Name', 'Checked-In Place', 'Travel Details', 'Distance Travelled (km)'], cells = rows.map((d) => [dmy(d.date), `${who.name} (${who.employeeId})`, placeName(d.from), details(d), d.km.toFixed(2)])
  return (
    <div className="h-table-card">
      <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div><div className="card-title">{title}</div><div className="card-subtitle">{dmy(from)} → {dmy(to)} · {rows.length} days, {rows.filter((d) => d.hasRoute).length} with a GPS route, {km.toFixed(2)} km in total</div></div>
        <Acts><Downloads name={`travel-report-${who.employeeId}-${from}-to-${to}`} title={title} cols={COLS} rows={cells.length ? [...cells, ['Total', '', '', `${rows.filter((d) => d.hasRoute).length} days with GPS route`, km.toFixed(2)]] : []} /></Acts>
      </div>
      <HTable bare size={31} rows={rows} res={res} empty={wrong || 'No travel records found.'} cols={['Date', 'Employee Name', 'Checked-In Place', 'Travel Details', 'Distance Travelled', 'Route']} row={(d) => (
        <tr key={d.date}><td style={{ fontWeight: 700 }}>{dmy(d.date)}</td><td>{who.name} <span className="h-emp-sub">({who.employeeId})</span></td><td><Place p={d.from} /></td><td>{details(d)}</td><td style={{ fontWeight: 700 }}>{d.km.toFixed(2)} km</td><td><button className="hbtn sm" disabled={!d.hasRoute} title={d.hasRoute ? '' : 'No GPS path recorded for this date'} onClick={() => viewRoute(who.employeeId, who.name, d.date)}>View Route</button></td></tr>
      )} />
    </div>
  )
}
export function HrmsLiveTracking() {
  const res = useApi('/hrms/live-tracking'), staff = useApi('/hrms/employees').data || [], people = res.data?.people || []
  const [from, setFrom] = useState(todayISO()), [to, setTo] = useState(todayISO()), [who, setWho] = useState(''), [group, setGroup] = useState(''), [focus, setFocus] = useState(null), [at, setAt] = useState(Date.now())
  const live = from === todayISO() && to === todayISO(), shown = people.filter((p) => (!group || p.group === group) && (!who || p.employeeId === who)), pins = shown.filter((p) => p.lat != null)
  useEvery(30000, useCallback(() => { res.reload(); setAt(Date.now()) }, [res.reload]))
  const n = (g) => people.filter((p) => !g || p.group === g).length, chosen = staff.find((e) => e.employeeId === who)
  return (
    <div className="hrms-scope">
      <HHead title={live ? 'Live Employee Tracking' : 'Historical Tracking'} sub={live ? 'Monitoring real-time onsite staff movements and deployment status' : `Reviewing staff movements and routes from ${dmy(from)} to ${dmy(to)}`}>
        <span className="h-badge green">{n('active')} Active</span><span className="h-badge blue">{n('office')} In Office</span><span className="h-badge gray">{n('offline')} Offline</span>
      </HHead>
      <div className="h-toolbar">
        {[['From', from, setFrom], ['To', to, setTo]].map(([l, v, set]) => <label key={l} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--h-mut)' }}>{l.toUpperCase()}<input type="date" className="h-select" aria-label={l} value={v} max={todayISO()} onChange={(e) => e.target.value && set(e.target.value)} /></label>)}
        <select className="h-select" aria-label="Employee" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Search by Name or Emp ID…</option>{staff.filter((e) => !['Terminated', 'Inactive'].includes(e.status)).map((e) => <option key={e.employeeId} value={e.employeeId}>{nameOf(e)} · {e.employeeId}</option>)}</select>
        {(!live || who) && <button className="hbtn sm" onClick={() => { setFrom(todayISO()); setTo(todayISO()); setWho('') }}><Icon name="x" size={13} /> Back to live</button>}
      </div>
      {!live && (chosen ? <TravelReport key={`${who}${from}${to}`} who={{ employeeId: who, name: nameOf(chosen) }} from={from} to={to} /> : <div className="card"><ListState text="Choose an employee to see their travel report for these dates." /></div>)}
      {live && <>
        <div className="h-tabs">{GROUPS.map(([g, l]) => <button key={l} className={`h-tab ${group === g ? 'on' : ''}`} onClick={() => setGroup(g)}>{l}<span className="h-tab-n">{n(g)}</span></button>)}</div>
        <div className="h-side right">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <TrackMap points={pins} office={res.data?.office} focus={focus} note={res.error || (res.loading && !res.data ? 'Loading positions…' : !pins.length ? 'Nobody is sharing a position right now.' : '')} legend={[['active', 'Active', '#4caa17'], ['office', 'In Office', '#3b82f6'], ['offline', 'Offline', '#94a3b8']].map(([g, l, c]) => <span key={g} style={{ color: c }}>● {n(g)} {l}</span>)} />
          </div>
          <div className="h-table-card">
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><div><div className="card-title">Onsite Personnel</div><div className="card-subtitle">Updated: {clock(at)} · refreshes every 30s</div></div><button className="hbtn sm" disabled={res.loading} onClick={() => { res.reload(); setAt(Date.now()) }}><Icon name="refresh" size={13} /> {res.loading ? 'Refreshing…' : 'Force Refresh'}</button></div>
            {!shown.length && <ListState loading={res.loading} error={res.error} onRetry={res.reload} text={people.length ? 'No employees found matching filters.' : 'Nobody has checked in today.'} />}
            {shown.map((p) => (
              <div key={p.employeeId} title={p.lat != null ? 'Show on the map' : undefined} onClick={() => p.lat != null && setFocus({ id: p.employeeId })} style={{ display: 'flex', gap: 11, padding: '13px 16px', borderBottom: '1px solid var(--h-line)', cursor: p.lat != null ? 'pointer' : 'default' }}>
                <span className="h-av" style={{ background: avColor(p.name) }}>{initials(p.name)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="h-emp-nm">{p.name}</span><Pill text={GROUP_PILL[p.group][0]} kind={GROUP_PILL[p.group][1]} /></div>
                  <div className="h-emp-sub">{p.role || p.department}{!p.located && ' · Location off'}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 12, color: 'var(--h-mut)' }}><Icon name="pin" size={12} /> {p.lat != null ? <a href={mapLink(p)} target="_blank" rel="noreferrer" className="link" onClick={(e) => e.stopPropagation()}>{p.place}</a> : p.place} · {p.at ? timeAgo(p.at) : ''}</div>
                  <div className="h-emp-sub" style={{ marginTop: 2 }}>Checked in: {clock(p.checkIn)} <button type="button" className="link" style={{ fontSize: 12, marginLeft: 6 }} onClick={(e) => { e.stopPropagation(); viewRoute(p.employeeId, p.name, todayISO()) }}>View route</button></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>}
    </div>
  )
}

/* ===== DAILY ROUTES ===== */
const SOURCE = { gps: 'GPS', pins: 'straight line' }
export function HrmsDailyRoutes() {
  const [date, setDate] = useState(todayISO()), [who, setWho] = useState('')
  const res = useApi(`/hrms/daily-routes?date=${date}`), all = res.data || [], rows = all.filter((r) => !who || r.employeeId === who)
  const filed = rows.filter((x) => x.claims.length).length, km = rows.reduce((s, x) => s + x.km, 0)
  const COLS = ['Emp ID', 'Employee', 'Designation', 'Department', 'Check-In', 'Check-Out', 'Checked-in Location', 'Distance (km)', 'Filed Allowance', 'Petrol Claimed (km)', 'Travel Claimed (km)', 'Claimed (Rs)']
  return (
    <div className="hrms-scope">
      <HHead title="Daily Routes" sub="GPS-derived travel distance for every employee. Includes those who didn't file an allowance request.">
        <input type="date" className="h-select" aria-label="Date" value={date} max={todayISO()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <select className="h-select" aria-label="Employee" value={who} onChange={(e) => setWho(e.target.value)}><option value="">All active employees ({all.length})</option>{all.map((x) => <option key={x.employeeId} value={x.employeeId}>{[x.name, x.employeeId, x.department].filter(Boolean).join(' · ')}</option>)}</select>
        <Downloads name={`daily-routes-${date}`} title={`Daily Routes Report, ${dmy(date)}`} cols={COLS} rows={rows.map((x) => [x.employeeId, x.name, x.role, x.department, clock(x.checkIn, ''), clock(x.checkOut, ''), x.from ? placeName(x.from) : '', x.km.toFixed(2), x.claims.length ? 'Yes' : 'No', x.petrol ?? '', x.travel ?? '', x.claims.reduce((s, c) => s + c.amount, 0)])} />
      </HHead>
      <div className="stats-row n4">
        <StatCard label="Employees with data" value={rows.length} color="#3b82f6" icon="users" /><StatCard label="Filed allowance" value={filed} color="#16a34a" icon="receipt" />
        <StatCard label="No allowance (auto-tracked)" value={rows.length - filed} color="#d97706" icon="clock" /><StatCard label={who ? 'Total km (filtered)' : 'Total km (all employees)'} value={`${km.toFixed(1)} km`} color="#8b5cf6" icon="route" />
      </div>
      <div className="h-table-card">
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Routes for {dmy(date)}</div></div>
        <HTable bare rows={rows} res={res} empty={`No attendance records for ${dmy(date)}.`} cols={['Emp ID', 'Employee', 'Designation', 'Check-In', 'Check-Out', 'Checked-in Location', 'Distance', 'Allowance', 'Route Map']} row={(x) => (
          <tr key={x.employeeId}>
            <td style={{ fontWeight: 700 }}>{x.employeeId}</td><td><Emp name={x.name} sub={x.email} /></td><td>{x.role || '—'}<div className="h-emp-sub">{x.department}</div></td><td>{clock(x.checkIn)}</td><td>{clock(x.checkOut)}</td><td><Place p={x.from} /></td>
            <td style={{ fontWeight: 700 }}>{x.km.toFixed(2)} km{SOURCE[x.source] && <div className="h-emp-sub">{SOURCE[x.source]}</div>}</td>
            <td>{x.claims.length ? x.claims.map((c, i) => <div key={i}>{words(c.type)}{x[c.type] != null ? ` ${x[c.type]} km` : ''} <span className="h-emp-sub">{inr(c.amount)}, {words(c.status)}</span></div>) : <span className="h-emp-sub">None</span>}</td>
            <td><Btn onClick={() => viewRoute(x.employeeId, x.name, date)}>View Route</Btn></td>
          </tr>
        )} />
      </div>
    </div>
  )
}
