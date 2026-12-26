// What an employee files: leave and permission, allowance claims, payslips and complaints.
import { useState } from 'react'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { firstName } from '../../lib/auth.js'
import { ermSession } from '../../lib/ermAuth.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { useApi } from '../../live/useLive.js'
import { printPayslip, linesOf } from '../../lib/payslip.js'
import { dmy, inr, todayISO, monthName, fmtRange, words } from '../../lib/format.js'
import { monthNow } from '../hrms/kit.jsx'
import { Empty, MonthYear, HistHead, Tag, Progress, CancelBtn, Err, CardTop } from './kit.jsx'

const inMonth = (from, to, { month, year }) => { const m = `${year}-${String(month).padStart(2, '0')}`; return from.slice(0, 7) <= m && to.slice(0, 7) >= m }
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const slotLabel = (t) => { const [h, m] = t.split(':').map(Number); return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
// Half-hour times of the office day, 10:00 to 19:00. Today starts at the next half hour, and an end time follows the start.
function slots(date, after) {
  const now = new Date(), up = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30, out = []
  for (let t = after ? mins(after) + 30 : date === todayISO() ? up : 600; t <= 1140; t += 30) out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  return out
}
const green = { backgroundColor: '#16A34A' }

/* ============================ LEAVE MANAGEMENT ============================ */
const LEAVE0 = { leaveType: 'Casual Leave', startDate: '', endDate: '', isHalfDay: false, reason: '' }, PERM0 = { permissionType: 'Personal', date: '', startTime: '', endTime: '', reason: '' }
function leaveErrors(tab, v) {
  const e = {}
  if (!v.reason.trim()) e.reason = 'Enter a reason'
  if (tab === 'leave') {
    if (!v.startDate) e.startDate = 'Choose the start date'; else if (v.startDate < todayISO()) e.startDate = 'Today or later'
    if (!v.endDate) e.endDate = 'Choose the end date'; else if (v.endDate < v.startDate) e.endDate = 'Cannot be before the start date'; else if (v.isHalfDay && v.endDate !== v.startDate) e.endDate = 'A half day is for one date'
  } else {
    if (!v.date) e.date = 'Choose the date'; else if (v.date < todayISO()) e.date = 'Today or later'
    if (!v.startTime) e.startTime = 'Choose the start time'
    if (!v.endTime) e.endTime = 'Choose the end time'; else if (v.startTime && mins(v.endTime) <= mins(v.startTime)) e.endTime = 'Must be after the start time'; else if (v.startTime && mins(v.endTime) - mins(v.startTime) > 120) e.endTime = 'At most 2 hours. Apply for a half-day leave if you need longer.'
  }
  return e
}
export function ErmLeave() {
  const [tab, setTab] = useState('leave'), [forms, setForms] = useState({ leave: LEAVE0, permission: PERM0 }), [bad, setBad] = useState({}), [busy, setBusy] = useState(false), [m, setM] = useState(monthNow())
  const res = useApi('/erm/leaves'), policy = useApi('/erm/profile').data?.policy, f = forms[tab]
  const set = (k, v) => { setForms((s) => ({ ...s, [tab]: { ...s[tab], [k]: v, ...(k === 'startDate' && (!s[tab].endDate || s[tab].endDate < v) ? { endDate: v } : {}) } })); setBad((b) => ({ ...b, [k]: '' })) }
  const bind = (k) => ({ id: k, className: 'form-control', value: f[k], onChange: (e) => set(k, e.target.value) })
  const submit = async (e) => {
    e.preventDefault()
    const b = leaveErrors(tab, f); setBad(b)
    if (Object.keys(b).length) return
    if (!(await confirmDialog({ title: `Submit ${tab} request?`, message: 'Your manager and HR will be notified once you confirm.', confirmLabel: 'Submit' }))) return
    setBusy(true)
    if (await act(() => api.post('/erm/leaves', { requestType: tab, ...f }), `${tab === 'leave' ? 'Leave' : 'Permission'} request sent`)) setForms((s) => ({ ...s, [tab]: tab === 'leave' ? LEAVE0 : PERM0 }))
    setBusy(false)
  }
  const group = (label, k, input) => <div className="form-group"><label htmlFor={k}>{label}</label>{input}<Err>{bad[k]}</Err></div>
  const select = (k, opts) => <div className="custom-select-wrapper"><select {...bind(k)} className="form-control form-select">{opts.map((o) => <option key={o}>{o}</option>)}</select></div>
  const timeSelect = (k, opts, off) => <div className="custom-select-wrapper"><select {...bind(k)} className="form-control form-select" disabled={off}><option value="">HH:MM</option>{opts.map((t) => <option key={t} value={t}>{slotLabel(t)}</option>)}</select></div>
  const rows = (res.data || []).filter((r) => (r.requestType || 'leave') === tab && inMonth(r.startDate || r.date, r.endDate || r.date, m))
  return (
    <div className="leave-dashboard"><div className="dashboard-layout">
      <div className="dashboard-left">
        <div className="tabs-container">{[['leave', 'Apply Leave'], ['permission', 'Permission']].map(([k, l]) => <button key={k} className={`tab-btn ${tab === k ? 'active' : ''}`} onClick={() => { setTab(k); setBad({}) }}>{l}</button>)}</div>
        <div className="leave-form-container">
          <form className="leave-form" noValidate onSubmit={submit}>
            {policy && <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 12px' }}>{tab === 'leave' ? `Leave left this month: ${policy.leaveBalance} of ${policy.leaveAllowed}. More than that counts as loss of pay.` : `Permissions left this month: ${policy.permissionBalance} of ${policy.permissionsAllowed}, up to 2 hours each.`}</p>}
            {tab === 'leave' ? <>
              {group('Leave Type', 'leaveType', select('leaveType', ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Unpaid Leave']))}
              <div className="form-row">{group('Start Date', 'startDate', <input type="date" min={todayISO()} {...bind('startDate')} />)}{group('End Date', 'endDate', <input type="date" min={f.startDate || todayISO()} {...bind('endDate')} />)}</div>
              <div className="form-group half-day-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><label>Applying for Half Day?</label><label className="toggle-switch"><input type="checkbox" aria-label="Half day" checked={f.isHalfDay} onChange={(e) => set('isHalfDay', e.target.checked)} /><span className="slider round" /></label></div>
            </> : <>
              {group('Permission Type', 'permissionType', select('permissionType', ['Personal', 'Medical', 'Official', 'Other']))}
              {group('Permission Date', 'date', <input type="date" min={todayISO()} {...bind('date')} />)}
              <div className="form-row">{group('Start Time', 'startTime', timeSelect('startTime', slots(f.date), !f.date))}{group('End Time', 'endTime', timeSelect('endTime', f.startTime ? slots(f.date, f.startTime) : [], !f.startTime))}</div>
            </>}
            {group(`Reason for ${tab}`, 'reason', <textarea rows={4} maxLength={500} placeholder={`Enter reason for ${tab}...`} {...bind('reason')} />)}
            <div className="form-actions"><button type="submit" className="btn-submit-green" style={green} disabled={busy}>{busy ? 'Submitting…' : `Submit ${words(tab)} Request`}</button></div>
          </form>
        </div>
      </div>
      <div className="dashboard-right">
        <HistHead title={`${words(tab)} History`}><MonthYear value={m} onChange={setM} ahead /></HistHead>
        <div className="history-cards-container">
          {rows.map((r) => (
            <div className="card" key={r._id} style={{ padding: 18 }}>
              <CardTop s={r.status}><b>{tab === 'leave' ? r.leaveType : `${r.permissionType} permission`}</b><div style={{ fontSize: 13, color: '#334155', marginTop: 3 }}>{fmtRange(r)}{tab === 'leave' ? ` · ${r.isHalfDay ? 'Half day' : `${r.daysCount} ${r.daysCount === 1 ? 'day' : 'days'}`}` : ` · ${slotLabel(r.startTime || '0:0')} to ${slotLabel(r.endTime || '0:0')}${r.durationHours ? ` · ${r.durationHours} ${r.durationHours === 1 ? 'hour' : 'hours'}` : ''}`}</div></CardTop>
              <p style={{ fontSize: 13, margin: '0 0 8px' }}>{r.reason}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-end' }}><Progress r={r} /><CancelBtn path="leaves" r={r} /></div>
            </div>
          ))}
          {!rows.length && <Empty res={res}>No {tab} requests for {monthName(m.month, m.year)}.</Empty>}
        </div>
      </div>
    </div></div>
  )
}

/* ============================ ALLOWANCE ============================ */
const PinIcon = ({ stroke }) => <svg className="al-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.5"><circle cx="12" cy="12" r="3" /><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" /></svg>
const blankClaim = () => ({ fromLocation: '', toLocation: '', date: todayISO(), amount: '', notes: '' })
export function ErmAllowance() {
  const [type, setType] = useState('travel'), [f, setF] = useState(blankClaim), [bad, setBad] = useState({}), [busy, setBusy] = useState(false), [m, setM] = useState(monthNow())
  const res = useApi('/erm/allowances'), petrol = type === 'petrol'
  const bind = (k) => ({ id: k, value: f[k], onChange: (e) => { const v = e.target.value; setF((s) => ({ ...s, [k]: v })); setBad((b) => ({ ...b, [k]: '' })) } })
  const submit = async (e) => {
    e.preventDefault()
    const b = {}
    if (!f.fromLocation.trim()) b.fromLocation = 'Enter where you started'
    if (!f.toLocation.trim()) b.toLocation = 'Enter where you went'
    if (!f.date) b.date = 'Choose the date'; else if (f.date > todayISO()) b.date = 'Today or earlier'
    if (!(Number(f.amount) > 0)) b.amount = 'Enter an amount above zero'
    setBad(b)
    if (Object.keys(b).length) return
    if (!(await confirmDialog({ title: `Submit allowance claim of ${inr(f.amount)}?`, message: 'Your manager reviews it first. HR will review the claim after that.', confirmLabel: 'Submit' }))) return
    setBusy(true)
    if (await act(() => api.post('/erm/allowances', { type: 'travel', ...f, amount: Number(f.amount) }), 'Allowance claim sent')) setF(blankClaim())
    setBusy(false)
  }
  const rows = (res.data || []).filter((r) => r.type === type && inMonth(r.date, r.date, m)), sum = (s, k) => rows.filter((r) => s.includes(r.status)).reduce((t, r) => t + (r[k] || 0), 0)
  const ok = ['Approved Amount', inr(sum(['approved'], 'approvedAmount')), '#15803d'], no = ['Rejected Amount', inr(sum(['approved', 'rejected'], 'rejectedAmount')), '#dc2626'], wait = ['Pending Amount', inr(sum(['pending'], 'amount')), '#d97706']
  const STATS = petrol ? [['Travel Distance', `${Math.round(sum(['approved', 'pending', 'rejected'], 'distance'))} km`, '#2563eb'], ok, wait, no] : [ok, no, wait]
  const typeBtn = (k, l, sub, ic) => <button type="button" className={`al-type-btn ${type === k ? 'active' : ''}`} onClick={() => { setType(k); setBad({}) }}><Icon name={ic} size={22} /><span className="al-type-name">{l}</span><span className="al-type-sub">{sub}</span></button>
  return (
    <div className="al-page"><div className="al-layout">
      <div className="al-left">
        <p className="al-type-title">Select Allowance Type</p>
        <div className="al-type-row">{typeBtn('travel', 'Travel', 'Official Meetings', 'truck')}{typeBtn('petrol', 'Petrol', 'Daily Commute', 'receipt')}</div>
        {petrol ? (
          <div style={{ margin: '8px 0 16px', padding: 18, borderRadius: 12, background: '#F8FAFC', border: '1px dashed #CBD5E1', color: '#475569', fontSize: 13, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: '#0F172A', marginBottom: 4 }}>Petrol is calculated from your Travel claims</div>
            You don't need to submit a separate petrol request. The distance and amount from your approved Travel records are reimbursed at the company's per-km rate. Review the breakdown on the right.
          </div>
        ) : <form className="al-form" noValidate onSubmit={submit}>
          <div className="al-form-group"><label htmlFor="fromLocation">From</label><div className="al-input-wrap"><PinIcon stroke="#4CAA17" /><input className="al-input" placeholder="e.g. Office HQ" {...bind('fromLocation')} /></div><Err>{bad.fromLocation}</Err></div>
          <div className="al-form-group"><label htmlFor="toLocation">To</label><div className="al-input-wrap"><PinIcon stroke="#9CA3AF" /><input className="al-input" placeholder="Enter Destination" {...bind('toLocation')} /></div><Err>{bad.toLocation}</Err></div>
          <div className="al-form-group"><label htmlFor="date">Date</label><div className="al-input-wrap"><svg className="al-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg><input type="date" className="al-input" max={todayISO()} {...bind('date')} /></div><Err>{bad.date}</Err></div>
          <div className="al-form-group"><label htmlFor="amount">Amount (₹)</label><input className="al-input no-icon" placeholder="Enter Amount" type="number" min="0" step="any" {...bind('amount')} /><Err>{bad.amount}</Err></div>
          <div className="al-form-group"><label htmlFor="notes">Notes</label><textarea className="al-input no-icon al-textarea" rows={3} maxLength={500} placeholder="Add details about the visit..." {...bind('notes')} /></div>
          <button type="submit" className="al-submit-btn" style={green} disabled={busy}>{busy ? 'Submitting…' : 'Submit'}</button>
        </form>}
      </div>
      <div className="al-right">
        <h3 className="al-hist-title">History</h3>
        <div className="al-filter-row mb-16" style={{ marginBottom: 16 }}><MonthYear value={m} onChange={setM} /></div>
        <div className="al-stats-3col" style={petrol ? { gridTemplateColumns: 'repeat(2,1fr)' } : undefined}>{STATS.map(([l, v, c]) => <div className="al-stat" key={l}><span className="al-stat-label">{l}</span><span className="al-stat-val" style={{ color: c }}>{v}</span></div>)}</div>
        {rows.map((r) => (
          <div className="al-hist-card" key={r._id} style={{ marginTop: 12 }}>
            <CardTop s={r.status}><b>{r.fromLocation} → {r.toLocation}</b><div style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>{dmy(r.date)}{r.distance ? ` · ${r.distance} km` : ''}</div></CardTop>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{inr(r.amount)}{r.status === 'approved' && r.approvedAmount !== r.amount && <span style={{ fontSize: 13, fontWeight: 600, color: '#15803d' }}> · {inr(r.approvedAmount)} approved</span>}</div>
            {r.notes && <p style={{ fontSize: 13, margin: '6px 0' }}>{r.notes}</p>}
            {r.receiptUrl && <a className="link" href={r.receiptUrl} target="_blank" rel="noreferrer">View bill</a>}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-end', marginTop: 6 }}><Progress r={r} /><CancelBtn path="allowances" r={r} /></div>
          </div>
        ))}
        {!rows.length && <Empty res={res} className="">No {type} claims for {monthName(m.month, m.year)}.</Empty>}
      </div>
    </div></div>
  )
}

/* ============================ PAYSLIP ============================ */
export function ErmPayslip() {
  const res = useApi('/erm/payslips', (r) => r), [m, setM] = useState(monthNow()), [busy, setBusy] = useState(false)
  const joined = res.data?.employee?.joiningDate || '', floor = joined.slice(0, 7) > '2025-04' ? joined.slice(0, 7) : '2025-04'
  const all = res.data?.data || [], slips = all.filter((s) => s.year === m.year).sort((a, b) => b.month - a.month), cur = all.find((s) => s.month === m.month && s.year === m.year), ready = cur?.status === 'processed' ? cur : null
  const label = monthName(m.month, m.year), early = `${m.year}-${String(m.month).padStart(2, '0')}` >= todayISO().slice(0, 7)
  const share = ready && ready.totalGross ? Math.max(0, Math.min(100, (ready.netPay / ready.totalGross) * 100)) : 0
  const request = async () => {
    if (!(await confirmDialog({ title: 'Request payslip?', message: `HR will be notified for ${label}.`, confirmLabel: 'Request' }))) return
    setBusy(true); await act(() => api.post('/erm/payslips/request', m), 'Payslip requested from HR'); setBusy(false) }
  const line = ([l, v]) => <div key={l} className="ps-detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>{l}</span><span>{inr(v)}</span></div>
  const legend = (c, l) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: c }} /><span style={{ fontSize: 15, fontWeight: 700, color: '#888' }}>{l}</span></span>
  return (
    <div className="ps-page"><div className="ps-layout">
      <div className="ps-left">
        <div className="ps-greeting"><h1 className="ps-hey">Hey {firstName(ermSession()?.user)} 👋</h1><p className="ps-sub">Welcome to your pay summary</p></div>
        <div className="ps-hist-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><h3 className="ps-hist-title">Payslip History</h3><MonthYear value={m} onChange={setM} floor={floor} /></div>
        <div className="ps-hist-list">
          {slips.map((s) => (
            <div className="ps-hist-item card" key={s._id} role="button" onClick={() => setM({ month: s.month, year: s.year })} style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 16px', marginBottom: 10, cursor: 'pointer', outline: s === cur ? '2px solid #4CAA17' : 'none' }}>
              <div><div style={{ fontWeight: 700 }}>{s.monthLabel}</div><div style={{ fontSize: 12, color: '#64748b' }}>{s.status === 'processed' ? 'Ready' : `Requested on ${dmy(s.requestedAt)}`}</div></div>
              {s.status === 'processed' ? <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontWeight: 800 }}>{inr(s.netPay)}</span><button className="ps-dl-btn" title={`Download ${s.monthLabel}`} onClick={(e) => { e.stopPropagation(); printPayslip(s, res.data.employee) }}><Icon name="download" size={14} /></button></div> : <Tag s="pending" />}
            </div>
          ))}
          {!slips.length && <Empty res={res} className="ps-empty">No payslips for {m.year} yet. Choose a month and click "Request" to ask HR to generate one.</Empty>}
        </div>
      </div>
      <div className="ps-right">
        <h3 className="ps-summary-title">Payslip Summary, {label}</h3>
        <div className="ps-chart-wrap" style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 160, height: 160, borderRadius: '50%', background: ready ? `conic-gradient(#4CAA17 0% ${share}%, #EF4444 ${share}% 100%)` : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 12, color: '#888' }}>Gross Pay</span><span style={{ fontSize: 18, fontWeight: 800 }}>{ready ? inr(ready.totalGross) : '—'}</span></div>
          </div>
        </div>
        <div className="ps-legend" style={{ display: 'flex', justifyContent: 'space-around', marginTop: 30, marginBottom: 24 }}>{[['#4CAA17', 'Earnings', ready?.totalGross], ['#EF4444', 'Deductions', ready?.totalDeductions]].map(([c, l, v]) => <div key={l} style={{ textAlign: 'center' }}>{ready && <div style={{ fontWeight: 800, fontSize: 17 }}>{inr(v)}</div>}{legend(c, l)}</div>)}</div>
        {ready && <p style={{ textAlign: 'center', fontWeight: 700, margin: '0 0 16px' }}>Net pay: {inr(ready.netPay)}</p>}
        {ready ? <>
          <h4 className="ps-section-title">Earning Details</h4><div className="ps-detail-card">{linesOf('earnings', ready.earnings).map(line)}</div>
          <h4 className="ps-section-title mt-6">Deductions</h4><div className="ps-detail-card">{linesOf('deductions', ready.deductions).map(line)}</div>
        </> : <p style={{ textAlign: 'center', color: '#334155' }}>{cur ? 'HR has been notified. Your payslip will appear here once it has been uploaded. You will be able to download it from this page.' : early ? "This month isn't over yet. Payslips can only be requested after the calendar month ends." : 'HR has not generated this payslip yet. Click "Request" to ask for it.'}</p>}
        <div className="ps-actions" style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button className="ps-btn-request ps-btn-request-styled" disabled={busy || !!cur || early || !res.data} style={cur || early ? { opacity: .5, cursor: 'not-allowed' } : undefined} onClick={request}>{busy ? 'Requesting…' : ready ? 'Already generated' : cur ? 'Requested' : early ? 'Not yet available' : 'Request'}</button>
          <button className="ps-btn-download" disabled={!ready} onClick={() => printPayslip(ready, res.data.employee)}><Icon name="download" size={14} /> Download</button>
        </div>
      </div>
    </div></div>
  )
}

/* ============================ RAISE COMPLAINT ============================ */
const PRIORITIES = [['Low', '#4CAA17'], ['Medium', '#FACC15'], ['High', '#F97316'], ['Critical', '#EF4444']]
export function ErmComplaint() {
  const [f, setF] = useState({ subject: '', priority: 'Medium', description: '' }), [sent, setSent] = useState(false), [bad, setBad] = useState({}), [busy, setBusy] = useState(false), res = useApi('/erm/complaints')
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setBad((b) => ({ ...b, [k]: '' })) }
  const submit = async (e) => {
    e.preventDefault()
    const b = {}
    if (!f.subject.trim()) b.subject = 'Enter a subject'
    if (f.description.trim().length < 10) b.description = 'Please describe the issue (at least 10 characters)'
    setBad(b)
    if (Object.keys(b).length) return
    setBusy(true)
    if (await act(() => api.post('/erm/complaints', { ...f, priority: f.priority.toLowerCase() }), 'Complaint submitted')) { setF({ subject: '', priority: 'Medium', description: '' }); setSent(true) }
    setBusy(false)
  }
  return (
    <div className="complaint-page"><div className="complaint-content">
      <h1 className="complaint-title">We're listening.</h1>
      <p className="complaint-desc">Your feedback helps us create a better workplace for everyone. Please provide the details below.</p>
      {sent && <div role="status" style={{ borderRadius: 12, padding: '14px 16px', marginBottom: 16, background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#15803D' }}><b>Complaint submitted</b><div style={{ fontSize: 13.5, marginTop: 4 }}>HR has been notified. You'll receive an update via Notifications when they respond.</div></div>}
      <form className="complaint-form" noValidate onSubmit={submit}>
        <div className="form-group"><label htmlFor="subject">Subject</label><input id="subject" className="form-control" maxLength={200} placeholder="e.g. Broken AC in Floor 3" value={f.subject} onChange={(e) => set('subject', e.target.value)} /><Err>{bad.subject}</Err></div>
        <div className="form-group"><label>Priority Level</label><div className="priority-options" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {PRIORITIES.map(([l, c]) => <button type="button" key={l} className={`priority-btn ${f.priority === l ? 'active' : ''}`} onClick={() => set('priority', l)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 18px', borderRadius: 999, border: `1px solid ${f.priority === l ? c : '#E7EAF0'}`, background: f.priority === l ? c + '14' : '#fff', fontWeight: 600, cursor: 'pointer' }}><span className="priority-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />{l}</button>)}
        </div></div>
        <div className="form-group"><div className="label-row" style={{ display: 'flex', justifyContent: 'space-between' }}><label htmlFor="description">Detailed Description</label><span className="char-count">{f.description.length} / 500</span></div><textarea id="description" className="form-control" rows={8} maxLength={500} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe the issue in detail..." /><Err>{bad.description}</Err></div>
        <div className="complaint-actions"><button type="submit" className="btn-submit-complaint" style={{ ...green, color: '#fff' }} disabled={busy}>{busy ? 'Submitting…' : <>Submit Complaint <Icon name="send" size={15} color="#fff" /></>}</button></div>
      </form>
      <h3 className="section-title" style={{ margin: '32px 0 12px' }}>My Complaints</h3>
      {(res.data || []).map((c) => (
        <div className="card" key={c._id} style={{ padding: 18, marginBottom: 12 }}>
          <CardTop s={c.status}><b>{c.subject}</b><div style={{ fontSize: 12.5, color: '#64748b' }}>{dmy(c.createdAt)} · {words(c.priority)} priority</div></CardTop>
          <p style={{ fontSize: 13.5, margin: 0, whiteSpace: 'pre-wrap' }}>{c.description}</p>
          {c.hrResponse && <p style={{ fontSize: 13.5, margin: '10px 0 0', paddingTop: 10, borderTop: '1px solid #E7EAF0' }}><b>HR:</b> {c.hrResponse}</p>}
        </div>
      ))}
      {!res.data?.length && <Empty res={res} className="card">You have not raised any complaints.</Empty>}
    </div></div>
  )
}
