// Attendance, requests from employees, reports and field staff.
import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { saved } from '../../lib/act.js'
import { formDialog, infoDialog } from '../../lib/dialog.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { printPage, tableHtml, openFile } from '../../lib/files.js'
import { useApi } from '../../live/useLive.js'
import { ListState } from '../../components/ListPage.jsx'
import { dmy, inr, todayISO, uniq, fmtRange, clock, hhmm, timeAgo, words } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, StatCard, HCalendar, MonthSelect, TrackMap, matches, nameOf, avColor, initials, monthNow, stateOf, mapLink, useEvery, DAY } from './kit.jsx'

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
        <Acts><MonthSelect value={m} onChange={setM} aria-label="Month" style={{ height: 34 }} /><Btn onClick={() => exportCsv(`attendance-${r.employeeId}-${m.year}-${m.month}`, ['Date', 'Check In', 'Check Out', 'Work Hours', 'Status'], [...rows].reverse().map((d) => [dmy(d.date), clock(d.checkIn, ''), clock(d.checkOut, ''), hhmm(d.workedHours), DAY[d.status]]))}><Icon name="download" size={13} /> Export</Btn></Acts>
      </div>
      <div className="stats-row n4" style={{ margin: '14px 0' }}>{[['Present', s?.present, '#16a34a'], ['Absent', s?.absent, '#ef4444'], ['Late', s?.late, '#d97706'], ['Hours', s && hhmm(s.workedHours), '#3b82f6']].map(([l, v, c]) => <div className="stat-card" key={l} style={{ padding: 12, gap: 4 }}><div className="stat-value" style={{ color: c }}>{v ?? '…'}</div><div className="stat-label">{l}</div></div>)}</div>
      <HTable bare size={8} res={res} rows={rows} empty="No attendance in this month." cols={['Date', 'Check In', 'Check Out', 'Hours', 'Status']} row={(d) => <tr key={d._id}><td>{dmy(d.date)}</td><td>{clock(d.checkIn)}</td><td>{clock(d.checkOut)}</td><td>{hhmm(d.workedHours)}</td><td><Pill text={DAY[d.status]} /></td></tr>} />
    </div>
  )
}
export const markDay = (r, date) => formDialog({
  title: `Mark attendance: ${r.name}`, submitLabel: 'Mark', width: 460, message: `${longDay(date)}. This replaces the status worked out from check-in and check-out.`, values: { status: 'present', note: r.note || '' },
  fields: [{ k: 'status', label: 'Status', type: 'select', required: true, wide: true, options: [['present', 'Present'], ['late', 'Late'], ['halfday', 'Half Day'], ['absent', 'Absent']] }, { k: 'note', label: 'Note', type: 'textarea', wide: true }],
  onSubmit: async (v) => { await api.patch('/hrms/attendance/mark', { employeeId: r.employeeId, date, ...v }); saved('Attendance updated') },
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
        <button className="hbtn" onClick={() => exportCsv(`attendance-${day}`, ['Emp ID', 'Name', 'Role', 'Department', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Note'], shown.map((r) => [r.employeeId, r.name, r.role, r.department, clock(r.checkIn, ''), clock(r.checkOut, ''), hhmm(r.workedHours), DAY[r.status], r.hrOverrideNote]))}><Icon name="download" size={14} /> Export</button>
      </HHead>
      <div className="stats-row n4">{CARDS.map(([k, l, c, ic, test]) => <StatCard key={k} label={l} value={rows.filter(test).length} color={c} icon={ic} badge={short} on={filter === k} onClick={() => setFilter(filter === k ? '' : k)} />)}</div>
      <div className="h-side">
        <HCalendar selected={day} onSelect={setDay} />
        <div className="h-table-card">
          <div className="h-toolbar" style={{ padding: '12px 14px', margin: 0, borderBottom: '1px solid var(--h-line)' }}>
            <SearchBox value={q} onChange={setQ} placeholder="Search by name, ID, role or dept…" />
            <span className="h-emp-sub">{longDay(day)}{res.data?.holiday ? ' · Holiday' : ''}</span>
            {filter && <button className="hbtn sm" onClick={() => setFilter('')}><Icon name="x" size={13} /> Clear</button>}
          </div>
          <HTable bare rows={shown} res={res} empty={rows.length ? 'Nobody matches.' : 'No employees to show for this day.'} cols={['Emp ID', 'Name', 'Role', 'Department', 'Check In', 'Check Out', 'Work Hours', 'Status', 'Action']} row={(r) => (
            <tr key={r.employeeId} className="h-row" onClick={() => infoDialog({ title: 'Monthly Overview', width: 720, body: <PersonMonth r={r} /> })}>
              <td style={{ fontWeight: 700 }}>{r.employeeId}</td><td><Emp name={r.name} /></td><td>{r.role || '—'}</td><td>{r.department || '—'}</td>
              <td style={{ color: r.checkIn ? '#15803d' : 'var(--h-light)', fontWeight: 600 }}>{clock(r.checkIn)}</td><td style={{ color: r.checkOut ? '#15803d' : 'var(--h-light)', fontWeight: 600 }}>{clock(r.checkOut)}</td>
              <td style={{ fontWeight: 600 }}>{r.workedHours ? hhmm(r.workedHours) : '—'}</td>
              <td title={r.hrOverrideNote || undefined}><Pill text={DAY[r.status]} />{r.hrOverride && <div className="h-emp-sub">Set by HR</div>}</td>
              <td onClick={(e) => e.stopPropagation()}>{day <= todayISO() ? <Btn onClick={() => markDay({ ...r, note: r.hrOverrideNote }, day)}>Mark</Btn> : '—'}</td>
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
const rangeOf = (r) => (r.requestType === 'permission' ? `${dmy(r.date)}, ${r.startTime}–${r.endTime}` : fmtRange(r))
const managerCell = (r) => r.managerStatus || (r.managerName ? 'Awaiting Manager' : 'No manager')
const ManagerCell = ({ r }) => <><Pill text={managerCell(r)} />{r.managerStatusBy ? <div className="h-emp-sub">{r.managerStatusBy}</div> : r.managerName && <div className="h-emp-sub">{r.managerName}</div>}{(r.managerComment || r.amountComment) && <div className="h-emp-sub">“{r.managerComment || r.amountComment}”</div>}</>

// HR's decision, with an optional comment. A claim also takes the amount to pay.
function decide(path, r, decision, extra = {}) {
  const ok = decision === 'Approved'
  formDialog({
    title: `${ok ? 'Approve' : 'Reject'} request: ${r.employeeName}`, submitLabel: ok ? 'Approve' : 'Reject', danger: !ok, width: 480, message: extra.message, values: extra.values,
    fields: [...(ok ? extra.fields || [] : []), { k: 'comment', label: 'Comment for the employee', type: 'textarea', wide: true }],
    onSubmit: async (v) => { await api.post(`/hrms/${path}/${r._id}/decision`, { decision, comment: v.comment || '', ...(ok ? extra.body?.(v) : {}) }); saved(ok ? 'Request approved' : 'Request rejected') },
  })
}
const setManager = (r) => formDialog({
  title: `Manager's answer: ${r.employeeName}`, submitLabel: 'Save', width: 480, message: `${r.managerName} has not answered in ERM yet. Record their answer only if they have given it to you.`, values: { decision: 'Approved' },
  fields: [{ k: 'decision', label: 'Decision', type: 'select', required: true, wide: true, options: ['Approved', 'Rejected'] }, { k: 'comment', label: 'Comment', type: 'textarea', wide: true }],
  onSubmit: async (v) => { await api.post(`/hrms/leave-requests/${r._id}/manager-status`, v); saved('Manager status saved') },
})
function Decide({ r, path, extra, onManager }) {
  if (r.status !== 'pending') return <span className="h-emp-sub">{r.reviewedBy ? `Finalised by ${r.reviewedBy}` : 'Finalised'}</span>
  if (r.managerName && r.managerStatus !== 'Approved') return onManager ? <Btn onClick={() => onManager(r)}>Set manager status</Btn> : <span className="h-emp-sub">Waiting for the manager</span>
  return <Acts><Btn green onClick={() => decide(path, r, 'Approved', extra)}>Approve</Btn><Btn red onClick={() => decide(path, r, 'Rejected')}>Reject</Btn></Acts>
}

/* ===== LEAVE & PERMISSION DIRECTORY ===== */
export function HrmsLeave() {
  const [tab, setTab] = useState('leave'), [day, setDay] = useState(todayISO())
  const res = useApi('/hrms/leave-requests'), live = (res.data || []).filter((r) => ['pending', 'approved'].includes(r.status))
  const covers = (r) => (r.requestType === 'permission' ? r.date === day : r.startDate <= day && r.endDate >= day)
  const of = (k) => live.filter((r) => (r.requestType || 'leave') === k), rows = of(tab).filter(covers)
  const marked = new Set(of(tab).flatMap((r) => { if (r.requestType === 'permission') return [r.date]; const out = []; for (let d = new Date(`${r.startDate}T00:00:00`); todayISO(d) <= r.endDate && out.length < 366; d.setDate(d.getDate() + 1)) out.push(todayISO(d)); return out }))
  return (
    <div className="hrms-scope">
      <HHead title="Leave & Permission Directory" sub="View employees currently on leave or out on permission, and manage requests." />
      <div className="stats-row n2">{[['leave', 'On Leave'], ['permission', 'On Permission']].map(([k, l]) => <StatCard key={k} label={l} value={of(k).filter((r) => covers(r) && r.status === 'approved').length} color={KINDS[k][1]} icon={KINDS[k][3]} badge={dmy(day).slice(0, 5)} on={tab === k} onClick={() => setTab(k)} />)}</div>
      <div className="h-side">
        <HCalendar selected={day} onSelect={setDay} marked={marked} />
        <div className="h-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">{tab === 'leave' ? 'Employees on Leave' : 'Employees on Permission'}: {longDay(day)}</div></div>
          <HTable bare rows={rows} res={res} empty={`Nobody is on ${tab} on this day.`} cols={['Employee', 'Type', 'Duration', 'Date Range', 'Reason', 'Manager', 'Status', 'Action']} row={(r) => (
            <tr key={r._id}>
              <td><Emp name={r.employeeName} sub={[r.designation, r.department].filter(Boolean).join(' • ') || r.employeeId} /></td>
              <td><Pill text={r.leaveType || r.permissionType} kind={tab === 'leave' ? 'amber' : 'violet'} /></td><td style={{ fontWeight: 600 }}>{lengthOf(r)}</td><td>{rangeOf(r)}</td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td>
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
export function HrmsApprovals() {
  const [params, setParams] = useSearchParams(), tab = KINDS[params.get('tab')] ? params.get('tab') : 'leave', [status, setStatus] = useState('pending')
  const leaves = useApi('/hrms/leave-requests'), fixes = useApi('/hrms/attendance-requests')
  const of = (k) => (k === 'attendance' ? fixes.data || [] : (leaves.data || []).filter((r) => (r.requestType || 'leave') === k))
  const rows = of(tab).filter((r) => !status || r.status === status), att = tab === 'attendance'
  const first = (r) => <td><Emp name={r.employeeName} sub={r.designation || r.employeeId} /></td>
  return (
    <div className="hrms-scope">
      <HHead title="Leave & Permission Requests" sub="Manage and track employee leave and permission requests." />
      <div className="stats-row n3">{Object.entries(KINDS).map(([k, [l, c, bg, ic]]) => <StatCard key={k} label={`${l} Requests`} value={of(k).filter((r) => r.status === 'pending').length} sub="pending review" color={c} bg={bg} icon={ic} on={tab === k} onClick={() => setParams({ tab: k }, { replace: true })} />)}</div>
      <div className="h-table-card">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="card-title">{status ? words(status) : 'All'} {KINDS[tab][0]} Requests</div>
          <div className="h-tabs">{[...STATUSES, ''].map((s) => <button key={s} className={`h-tab ${status === s ? 'on' : ''}`} style={{ height: 32, padding: '0 12px' }} onClick={() => setStatus(s)}>{s ? words(s) : 'All'}</button>)}</div>
        </div>
        <HTable bare rows={rows} res={att ? fixes : leaves} empty={`No ${status} ${KINDS[tab][0].toLowerCase()} requests.`} cols={att ? ['Employee', 'Date', 'Filed', 'Reason', 'Expected Times', 'Manager', 'Status', 'Action'] : ['Employee', 'Type', 'Duration', 'Date Range', 'Reason', 'Manager', 'Status', 'Action']} row={(r) => (att ? (
          <tr key={r._id}>{first(r)}<td>{dmy(r.date)}</td><td>{dmy(r.createdAt)}</td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td><td>{[r.expectedCheckIn, r.expectedCheckOut].filter(Boolean).join(' – ') || '—'}</td><td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td>
            <td>{r.status === 'approved' ? <Btn onClick={() => markDay({ name: r.employeeName, employeeId: r.employeeId, note: r.reason }, r.date)}>Mark the day</Btn> : <Decide r={r} path="attendance-requests" extra={{ message: 'Approving records your decision. Use “Mark the day” afterwards to change the attendance itself.' }} />}</td></tr>
        ) : (
          <tr key={r._id}>{first(r)}<td><Pill text={r.leaveType || r.permissionType} kind={tab === 'leave' ? 'amber' : 'violet'} /></td><td style={{ fontWeight: 600 }}>{lengthOf(r)}</td><td>{rangeOf(r)}</td><td style={{ color: 'var(--h-mut)' }}>{r.reason}</td><td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td><td><Decide r={r} path="leave-requests" onManager={setManager} /></td></tr>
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
  const COLS = ['Request ID', 'Employee', 'Route (From → To)', 'Date', 'Distance', 'Claim', 'Approved ₹', 'Rejected ₹', 'Manager', 'Status']
  const reqId = (r) => `${r.type === 'petrol' ? 'PA' : 'TA'}-${String(r._id).slice(-6).toUpperCase()}`
  const cells = (r) => [reqId(r), r.employeeName, `${r.fromLocation} → ${r.toLocation}`, dmy(r.date), r.distance ? `${r.distance} km` : '', r.amount, r.status === 'pending' ? '' : r.approvedAmount || 0, r.status === 'pending' ? '' : r.rejectedAmount || 0, managerCell(r), words(r.status)]
  const extra = (r) => ({
    message: `${r.employeeName} claimed ${inr(r.amount)}.${r.managerStatus === 'Approved' ? ` The manager approved ${inr(r.approvedAmount)}.` : ''}`, values: { amount: String(r.managerStatus === 'Approved' ? r.approvedAmount : r.amount) },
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
        <Acts><Btn onClick={() => exportCsv(`allowances-${type}`, COLS, rows.map(cells))}>Download CSV</Btn><Btn onClick={() => printPage(`${words(type)} allowances`, tableHtml(COLS, rows.map(cells)))}>Download PDF</Btn></Acts>
      </div>
      <HTable cols={[...COLS, 'Action']} rows={rows} res={res} empty={`No ${type} claims yet.`} row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{reqId(r)}</td><td><Emp name={r.employeeName} sub={r.employeeId} /></td>
          <td style={{ color: 'var(--h-mut)' }}>{r.fromLocation} → {r.toLocation}{r.notes && <div className="h-emp-sub">{r.notes}</div>}{r.receipt?.id && <button className="link" onClick={() => openFile(r.receipt)}>View bill</button>}</td>
          <td>{dmy(r.date)}</td><td>{r.distance ? `${r.distance} km` : '—'}{r.distanceSource === 'gps' && <div className="h-emp-sub">Recorded</div>}</td><td style={{ fontWeight: 700 }}>{inr(r.amount)}</td>
          <td style={{ color: '#15803d', fontWeight: 600 }}>{r.managerStatus === 'Approved' || r.status === 'approved' ? inr(r.approvedAmount) : '—'}</td><td style={{ color: '#b91c1c', fontWeight: 600 }}>{r.rejectedAmount ? inr(r.rejectedAmount) : '—'}</td>
          <td><ManagerCell r={r} /></td><td><Pill text={words(r.status)} /></td><td><Decide r={r} path="allowances" extra={extra(r)} /></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== REPORTS CENTER ===== */
const REPORT_TYPES = [['employee', 'Employee Master', 'Everyone on the roster', 'id', '#4299e1'], ['attendance', 'Attendance Report', 'Date Range report', 'clock', '#43a047']]
const monthEnds = ({ month, year }) => { const p = `${year}-${String(month).padStart(2, '0')}`, last = `${p}-${new Date(year, month, 0).getDate()}`; return [`${p}-01`, last > todayISO() ? todayISO() : last] }
export function HrmsReports() {
  const [rid, setRid] = useState('attendance'), [m, setM] = useState(monthNow()), [[from, to], setRange] = useState(monthEnds(monthNow())), [q, setQ] = useState('')
  const att = useApi(rid === 'attendance' && from && to && from <= to ? `/hrms/reports/attendance?from=${from}&to=${to}` : null), emps = useApi(rid === 'employee' ? '/hrms/employees' : null)
  const active = REPORT_TYPES.find((r) => r[0] === rid), isAtt = rid === 'attendance', res = isAtt ? att : emps, data = res.data || []
  const sum = (k) => data.reduce((s, r) => s + (r[k] || 0), 0), gone = data.filter((r) => ['Terminated', 'Inactive'].includes(r.status)).length
  const SUMMARY = isAtt
    ? [['Total Present', sum('present'), '#16a34a', '#f0fdf4', 'checkcircle'], ['Late Arrivals', sum('late'), '#eab308', '#fffbeb', 'clock'], ['Permission', sum('permission'), '#8b5cf6', '#f5f3ff', 'clock'], ['Absent Days', sum('absent'), '#ef4444', '#fef2f2', 'xcircle'], ['Total Employees', data.length, '#3b82f6', '#eff6ff', 'users']]
    : [['Total Employees', data.length, '#3b82f6', '#eff6ff', 'users'], ['Active', data.length - gone, '#16a34a', '#f0fdf4', 'checkcircle'], ['Resigned', gone, '#ef4444', '#fef2f2', 'xcircle']]
  const COLS = isAtt ? ['Emp ID', 'Name', 'Department', 'Present', 'Late', 'Permission', 'Absent', 'Half Day', 'LOP', '½ LOP', 'Work Hrs'] : ['Emp ID', 'Name', 'Department', 'Designation', 'Manager', 'Status']
  const cells = (r) => (isAtt ? [r.employeeId, r.name, r.department, r.present, r.late, r.permission, r.absent, r.halfday, r.lop, r.halfLop, hhmm(r.workedHours)] : [r.employeeId, nameOf(r), r.departmentName, r.designationTitle, r.assignedTo, r.status])
  const rows = data.filter((r) => matches(q, ...cells(r).slice(0, 5)))
  const TINT = { 3: '#15803d', 4: '#b45309', 6: '#dc2626' }
  const title = isAtt ? `${active[1]} · ${dmy(from)} to ${dmy(to)}` : active[1]
  return (
    <div className="hrms-scope">
      <HHead title="Reports Center" sub="Generate full calendar date-based HR reports.">
        <button className="hbtn" onClick={() => printPage(title, tableHtml(COLS, rows.map(cells)))}><Icon name="doc" size={14} /> PDF</button>
        <button className="hbtn pri" onClick={() => exportCsv(isAtt ? `attendance-report-${from}-to-${to}` : 'employee-master', COLS, rows.map(cells))}><Icon name="download" size={14} color="#fff" /> Export</button>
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
            <MonthSelect value={m} onChange={(x) => { setM(x); setRange(monthEnds(x)) }} aria-label="Month" style={{ width: '100%', marginBottom: 12 }} />
            {[['From Date', from, (v) => setRange([v, to])], ['To Date', to, (v) => setRange([from, v])]].map(([l, v, set]) => <label key={l} style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--h-light)', marginBottom: 12 }}>{l}<input type="date" className="h-input" value={v} onChange={(e) => set(e.target.value)} style={{ marginTop: 4 }} /></label>)}
            {from > to && <span className="h-bad">From Date must be before To Date.</span>}
          </div>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <div className={`stats-row ${isAtt ? '' : 'n3'}`}>{SUMMARY.map(([l, v, c, bg, ic]) => <StatCard key={l} label={l} value={v} color={c} bg={bg} icon={ic} />)}</div>
          <div className="h-table-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}><div className="card-title">{title}</div><SearchBox value={q} onChange={setQ} placeholder="Search…" /></div>
            <HTable bare cols={COLS} rows={rows} res={res} empty="Nothing to report for this choice." row={(r) => <tr key={r.employeeId || r._id}>{cells(r).map((c, i) => <td key={i} style={i === 0 ? { fontWeight: 700 } : isAtt && TINT[i] ? { color: TINT[i], fontWeight: 600 } : undefined}>{i === 1 ? <Emp name={c} /> : !isAtt && i === 5 ? <Pill text={c} /> : c === '' || c == null ? '—' : c}</td>)}</tr>} />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===== LIVE TRACKING ===== */
export function HrmsLiveTracking() {
  const res = useApi('/hrms/live-tracking'), people = res.data?.people || [], pins = people.filter((p) => p.lat != null)
  useEvery(30000, useCallback(() => res.reload(), [res.reload]))
  const n = (s) => people.filter((p) => p.state === s).length
  return (
    <div className="hrms-scope">
      <HHead title="Live Tracking" sub="Location of checked-in staff · auto-refreshes every 30s">
        <button className="hbtn" onClick={() => res.reload()}><Icon name="refresh" size={14} /> Refresh</button>
      </HHead>
      <div className="h-side right">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <TrackMap points={pins} office={pins.length ? res.data?.office : null} legend={['active', 'idle', 'offline'].map((s) => <span key={s} style={{ color: stateOf(s)[1] }}>● {n(s)} {s}</span>)} />
        </div>
        <div className="h-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Field Staff <span className="h-badge gray">{people.length}</span></div></div>
          {!people.length && <ListState loading={res.loading} error={res.error} onRetry={res.reload} text="Nobody has checked in today." />}
          {people.map((p) => (
            <div key={p.employeeId} style={{ display: 'flex', gap: 11, padding: '13px 16px', borderBottom: '1px solid var(--h-line)' }}>
              <span className="h-av" style={{ background: avColor(p.name) }}>{initials(p.name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="h-emp-nm">{p.name}</span><Pill text={stateOf(p.state)[0]} /></div>
                <div className="h-emp-sub">{p.role}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 12, color: 'var(--h-mut)' }}><Icon name="pin" size={12} /> {p.lat != null ? <a href={mapLink(p)} target="_blank" rel="noreferrer" className="link">{p.place}</a> : p.place} · {p.at ? timeAgo(p.at) : `in ${clock(p.checkIn)}`}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ===== DAILY ROUTES ===== */
// The recorded points, thinned to at most a dozen stops with the first and last kept.
function stops(r) {
  const pts = r.points.length ? r.points : r.checkInAt ? [{ ...r.checkInAt, at: r.checkIn }] : []
  const step = Math.max(1, Math.ceil(pts.length / 12))
  return pts.filter((_, i) => i % step === 0 || i === pts.length - 1)
}
export const routeLink = (pts) => `https://www.google.com/maps/dir/${pts.slice(0, 1).concat(pts.length > 1 ? stops({ points: pts }).slice(1) : []).map((p) => `${p.lat},${p.lng}`).join('/')}`
export function HrmsDailyRoutes() {
  const [date, setDate] = useState(todayISO()), [who, setWho] = useState(''), [sel, setSel] = useState('')
  const res = useApi(`/hrms/daily-routes?date=${date}`), all = res.data || [], rows = all.filter((r) => !who || r.employeeId === who), r = rows.find((x) => x.employeeId === sel) || rows[0]
  const claimed = (x) => x.claims.reduce((s, c) => s + c.amount, 0), list = r ? stops(r) : []
  const COLS = ['Emp ID', 'Employee', 'Designation', 'Check-In', 'Check-Out', 'Distance (km)', 'Allowance']
  return (
    <div className="hrms-scope">
      <HHead title="Daily Routes" sub="Track field staff movement and visit history by day.">
        <select className="h-select" aria-label="Employee" value={who} onChange={(e) => setWho(e.target.value)}><option value="">All employees</option>{all.map((x) => <option key={x.employeeId} value={x.employeeId}>{x.name}</option>)}</select>
        <input type="date" className="h-select" aria-label="Date" value={date} max={todayISO()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="hbtn" onClick={() => exportCsv(`daily-routes-${date}`, COLS, rows.map((x) => [x.employeeId, x.name, x.role, clock(x.checkIn, ''), clock(x.checkOut, ''), x.km, claimed(x)]))}><Icon name="download" size={14} /> Export</button>
      </HHead>
      <div className="stats-row n4">
        <StatCard label="Employees with data" value={rows.length} color="#3b82f6" icon="users" /><StatCard label="Filed allowance" value={rows.filter((x) => x.claims.length).length} color="#16a34a" icon="receipt" />
        <StatCard label="No allowance" value={rows.filter((x) => !x.claims.length).length} color="#d97706" icon="clock" /><StatCard label="Total km" value={+rows.reduce((s, x) => s + x.km, 0).toFixed(2)} color="#8b5cf6" icon="route" />
      </div>
      <div className="h-side">
        <div className="h-table-card">
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Staff on field</div></div>
          {!rows.length && <ListState loading={res.loading} error={res.error} onRetry={res.reload} text={`Nobody checked in on ${dmy(date)}.`} />}
          {rows.map((x) => (
            <div key={x.employeeId} role="button" onClick={() => setSel(x.employeeId)} style={{ display: 'flex', gap: 11, padding: '13px 16px', borderBottom: '1px solid var(--h-line)', cursor: 'pointer', background: r === x ? 'var(--h-primary-light)' : 'transparent' }}>
              <span className="h-av" style={{ background: avColor(x.name) }}>{initials(x.name)}</span>
              <div style={{ flex: 1 }}><div className="h-emp-nm">{x.name}</div><div className="h-emp-sub">{x.role}</div><div style={{ marginTop: 4, fontSize: 12, color: 'var(--h-mut)' }}>{x.points.length} positions · {x.km} km{x.claims.length ? ` · ${inr(claimed(x))} claimed` : ''}</div></div>
            </div>
          ))}
        </div>
        {r && <div className="card">
          <div className="card-header"><div><div className="card-title">{r.name} — Route</div><div className="card-subtitle">{clock(r.checkIn)} → {clock(r.checkOut, 'still checked in')} · {r.km} km{r.source === 'pins' ? ' in a straight line' : ''}</div></div>{list.length > 1 && <a className="card-action" href={routeLink(r.points)} target="_blank" rel="noreferrer">Route map <Icon name="chev" size={13} /></a>}</div>
          {list.length ? <div style={{ position: 'relative', paddingLeft: 24 }}>
            <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: 'var(--h-mid)' }} />
            {list.map((p, i) => (
              <div key={i} style={{ position: 'relative', paddingBottom: 22 }}>
                <span style={{ position: 'absolute', left: -24, top: 2, width: 16, height: 16, borderRadius: '50%', background: i === 0 || i === list.length - 1 ? 'var(--h-primary)' : '#fff', border: '2px solid var(--h-primary)' }} />
                <a href={mapLink(p)} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 14, color: 'inherit' }}>{p.office ? 'Office' : `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}</a>
                <div className="h-emp-sub">{clock(p.at)}{i === 0 ? ' · Check-in' : i === list.length - 1 && r.checkOut ? ' · Check-out' : ''}</div>
              </div>
            ))}
          </div> : <ListState text="No location was shared on this day." />}
        </div>}
      </div>
    </div>
  )
}
