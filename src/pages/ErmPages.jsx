import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import '../styles/erm.css'
import { useLiveRows, refreshLive } from '../live/useLive.js'
import { createAt, postAt } from '../lib/crudApi.js'
import { exportCsv } from '../lib/exportCsv.js'
import { ermAttendanceRows, ermPayslipRows } from '../live/erm.js'

// identity transform — manager approvals need the raw leave docs (with _id, managerStatus)
const raw = (d) => d

/* ===== employee context (static demo data — Monica R) ===== */
const ME = { name: 'Monica R', first: 'Monica', designation: 'Web Developer', department: 'Software Development', empId: 'TES047', phone: '7010393419', email: 'monica.tescodigitals@gmail.com', dob: '2001-11-01', blood: 'AB+' }
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening' }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/* ============================ DASHBOARD ============================ */
export function ErmDashboard() {
  const [time, setTime] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])
  const clock = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return (
    <div className="mobile-dashboard-container">
      <div className="mobile-header-bg">
        <div className="mobile-greeting">
          <h1>Hey {ME.first} 👋</h1>
          <p>{greeting()}! Here's your day at a glance 👊</p>
        </div>
      </div>
      <div className="attendance-overlap-card card">
        <div className="shift-pill-wrapper"><span className="shift-pill">GENERAL SHIFT</span></div>
        <div className="time-action-row">
          <div className="live-clock">{clock}</div>
          <button className="btn-checkout" onClick={async () => { const t = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); const res = await createAt('/erm/attendance', { date: new Date().toISOString().slice(0, 10), checkOut: t, status: 'Present' }); if (res.ok) { toast('Checked out at ' + t); refreshLive() } else toast(res.error || 'Could not check out', 'info') }}>Check Out</button>
        </div>
        <div className="attendance-metrics">
          <div className="metric-item"><Icon name="checkcircle" size={24} className="metric-icon color-green" color="#4caa17" /><span className="metric-time">09:50 AM</span><span className="metric-label color-green">Check In</span></div>
          <div className="metric-item"><Icon name="checkcircle" size={24} className="metric-icon color-blue" color="#3B82F6" /><span className="metric-time">—</span><span className="metric-label color-blue">Check Out</span></div>
          <div className="metric-item"><Icon name="clock" size={24} className="metric-icon color-purple" color="#8B5CF6" /><span className="metric-time">03:24</span><span className="metric-label color-purple">Working HR's</span></div>
        </div>
      </div>
      <div className="mobile-announcements">
        <div className="section-header"><div className="header-title"><h2>Announcements</h2><Icon name="bell" size={18} /></div></div>
        <p className="section-subtitle">Latest company updates and important notices</p>
        <div className="announcement-cards">
          <div className="a-card" style={{ textAlign: 'center', color: '#334155' }}><p>No announcements yet.</p></div>
        </div>
      </div>
    </div>
  )
}

/* ============================ ATTENDANCE ============================ */
const LegendItem = ({ color, label }) => (
  <div className="legend-item" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} />
    <span style={{ fontSize: 13, color: '#334155', fontWeight: 500 }}>{label}</span>
  </div>
)
const ATT_HISTORY = [
  ['22-12-2026', '09:50 AM', '—', '00:00', 'Present', true],
  ['21-12-2026', '09:52 AM', '06:59 PM', '09:07', 'Present', false],
]
export function ErmAttendance() {
  const history = useLiveRows('/erm/attendance', ermAttendanceRows, ATT_HISTORY)
  const requestRegularise = async (h) => {
    const res = await createAt('/erm/attendance-requests', { date: h[0], checkIn: h[1], checkOut: h[2], reason: 'Regularisation request', status: 'Pending' })
    if (res.ok) { toast('Regularisation requested'); refreshLive() } else toast(res.error || 'Could not submit', 'info')
  }
  const y = 2026, m = 12
  const first = new Date(y, m - 1, 1).getDay(); const offset = (first + 6) % 7
  const dim = new Date(y, m, 0).getDate()
  const cells = []
  for (let i = 0; i < offset; i++) cells.push(null)
  for (let d = 1; d <= dim; d++) cells.push(d)
  return (
    <div className="attendance-dashboard">
      <div className="dashboard-layout">
        <div className="dashboard-left">
          <div className="calendar-card card">
            <div className="calendar-header">
              <h2>{MONTHS[m - 1]} {y}</h2>
              <div className="calendar-nav">
                <button className="icon-btn-minimal"><Icon name="chev" size={20} style={{ transform: 'rotate(180deg)' }} /></button>
                <button className="icon-btn-minimal"><Icon name="chev" size={20} /></button>
              </div>
            </div>
            <div className="calendar-grid mt-6">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="weekday">{d}</div>)}
              {cells.map((c, i) => c == null
                ? <div key={i} className="calendar-cell empty" />
                : <div key={i} className="calendar-cell"><span className="date-num">{c}</span>{c <= 22 && <div className="status-dots"><div className="s-dot" style={{ backgroundColor: '#4CAA17' }} /></div>}</div>)}
            </div>
            <div className="calendar-legend-container mt-6">
              <div className="legend-row" style={{ display: 'flex', gap: 18, justifyContent: 'center' }}>
                <LegendItem color="#4CAA17" label="Present" /><LegendItem color="#EF4444" label="Absent" /><LegendItem color="#FACC15" label="Permission" />
              </div>
              <div className="legend-row mt-4" style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 10 }}>
                <LegendItem color="#F97316" label="Late" /><LegendItem color="#8B5CF6" label="Half Day" />
              </div>
            </div>
          </div>
        </div>
        <div className="dashboard-right">
          <div className="section-header-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="section-title">Attendance</h3>
            <div className="filters" style={{ display: 'flex', gap: 8 }}>
              <select className="form-control"><option>December</option></select>
              <select className="form-control"><option>2026</option></select>
            </div>
          </div>
          <div className="analytics-grid">
            <div className="stat-card bg-present text-white shadow-present"><div className="s-card-title">PRESENT</div><div className="s-card-value">22</div></div>
            <div className="stat-card bg-absent text-white shadow-absent"><div className="s-card-title">ABSENTS</div><div className="s-card-value">00</div></div>
            <div className="stat-card bg-late text-white shadow-late"><div className="s-card-title">LATE IN</div><div className="s-card-value">00</div></div>
            <div className="stat-card bg-permissions text-white shadow-permissions"><div className="s-card-title">PERMISSIONS</div><div className="s-card-value">00</div></div>
          </div>
          <div className="section-header-compact mt-6"><h3 className="section-title">History</h3></div>
          <div className="history-cards-container">
            {history.map((h, i) => (
              <div className="history-detail-card card" key={i}>
                <div className="h-card-header mb-4">
                  <span className="h-date">{h[0]}</span>
                  <span className={`h-badge badge-${String(h[4]).toLowerCase().replace(/[^a-z]/g, '')}`}>{h[4]}</span>
                </div>
                <div className="h-card-metrics mb-4">
                  <div className="h-metric"><div className="h-metric-val text-green">{h[1]}</div><div className="h-metric-lbl">Check In</div></div>
                  <div className="h-metric"><div className="h-metric-val text-green">{h[2]}</div><div className="h-metric-lbl">Check Out</div></div>
                  <div className="h-metric"><div className="h-metric-val text-green">{h[3]}</div><div className="h-metric-lbl">Working HR's</div></div>
                </div>
                <button className="btn-request" type="button" onClick={() => requestRegularise(h)}>Request</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================ LEAVE MANAGEMENT ============================ */
export function ErmLeave() {
  const [tab, setTab] = useState('leave')
  const [busy, setBusy] = useState(false)
  const [lf, setLf] = useState({ leaveType: 'Casual Leave', startDate: '', endDate: '', halfDay: false, reason: '' })
  const [pf, setPf] = useState({ permissionType: 'Personal', date: '', startTime: '', endTime: '', reason: '' })
  const submitLeave = async (e) => {
    e.preventDefault()
    if (!lf.startDate || !lf.reason.trim()) return toast('Start date and reason are required', 'info')
    setBusy(true)
    const res = await createAt('/erm/leaves', { leaveType: lf.leaveType, startDate: lf.startDate, endDate: lf.endDate || lf.startDate, halfDay: lf.halfDay, reason: lf.reason.trim(), dateRange: lf.endDate && lf.endDate !== lf.startDate ? `${lf.startDate} → ${lf.endDate}` : lf.startDate, status: 'Pending' })
    setBusy(false)
    if (res.ok) { toast('Leave request submitted'); setLf({ leaveType: 'Casual Leave', startDate: '', endDate: '', halfDay: false, reason: '' }); refreshLive() } else toast(res.error || 'Could not submit', 'info')
  }
  const submitPerm = async (e) => {
    e.preventDefault()
    if (!pf.date || !pf.reason.trim()) return toast('Date and reason are required', 'info')
    setBusy(true)
    const res = await createAt('/erm/leaves', { leaveType: 'Permission', permissionType: pf.permissionType, date: pf.date, dateRange: pf.date, startTime: pf.startTime, endTime: pf.endTime, reason: pf.reason.trim(), status: 'Pending' })
    setBusy(false)
    if (res.ok) { toast('Permission request submitted'); setPf({ permissionType: 'Personal', date: '', startTime: '', endTime: '', reason: '' }); refreshLive() } else toast(res.error || 'Could not submit', 'info')
  }
  return (
    <div className="leave-dashboard">
      <div className="dashboard-layout">
        <div className="dashboard-left">
          <div className="tabs-container">
            <button className={`tab-btn ${tab === 'leave' ? 'active' : ''}`} onClick={() => setTab('leave')}>Apply Leave</button>
            <button className={`tab-btn ${tab === 'permission' ? 'active' : ''}`} onClick={() => setTab('permission')}>Permission</button>
          </div>
          <div className="leave-form-container">
            {tab === 'leave' ? (
              <form className="leave-form" onSubmit={submitLeave}>
                <div className="form-group"><label>Leave Type</label><div className="custom-select-wrapper"><select className="form-control form-select" value={lf.leaveType} onChange={e => setLf(s => ({ ...s, leaveType: e.target.value }))}><option>Casual Leave</option><option>Sick Leave</option><option>Earned Leave</option><option>Unpaid Leave</option></select></div></div>
                <div className="form-row">
                  <div className="form-group"><label>Start Date</label><input type="date" className="form-control" value={lf.startDate} onChange={e => setLf(s => ({ ...s, startDate: e.target.value }))} /></div>
                  <div className="form-group"><label>End Date</label><input type="date" className="form-control" value={lf.endDate} onChange={e => setLf(s => ({ ...s, endDate: e.target.value }))} /></div>
                </div>
                <div className="form-group half-day-group" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><label>Applying for Half Day?</label><label className="toggle-switch"><input type="checkbox" checked={lf.halfDay} onChange={e => setLf(s => ({ ...s, halfDay: e.target.checked }))} /><span className="slider round" /></label></div>
                <div className="form-group"><label>Reason for leave</label><textarea className="form-control" rows={3} placeholder="Enter reason for leave..." value={lf.reason} onChange={e => setLf(s => ({ ...s, reason: e.target.value }))} /></div>
                <div className="form-actions"><button type="submit" className="btn-submit-green" style={{ backgroundColor: '#16A34A' }} disabled={busy}>{busy ? 'Submitting…' : 'Submit Leave Request'}</button></div>
              </form>
            ) : (
              <form className="leave-form" onSubmit={submitPerm}>
                <div className="form-group"><label>Permission Type</label><div className="custom-select-wrapper"><select className="form-control form-select" value={pf.permissionType} onChange={e => setPf(s => ({ ...s, permissionType: e.target.value }))}><option>Personal</option><option>Medical</option><option>Official</option><option>Other</option></select></div></div>
                <div className="form-group"><label>Permission Date</label><input type="date" className="form-control" value={pf.date} onChange={e => setPf(s => ({ ...s, date: e.target.value }))} /></div>
                <div className="form-row">
                  <div className="form-group"><label>Start Time</label><input type="time" className="form-control" value={pf.startTime} onChange={e => setPf(s => ({ ...s, startTime: e.target.value }))} /></div>
                  <div className="form-group"><label>End Time</label><input type="time" className="form-control" value={pf.endTime} onChange={e => setPf(s => ({ ...s, endTime: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label>Reason for permission</label><textarea className="form-control" rows={3} placeholder="Enter reason for permission..." value={pf.reason} onChange={e => setPf(s => ({ ...s, reason: e.target.value }))} /></div>
                <div className="form-actions"><button type="submit" className="btn-submit-green" style={{ backgroundColor: '#16A34A' }} disabled={busy}>{busy ? 'Submitting…' : 'Submit Permission Request'}</button></div>
              </form>
            )}
          </div>
        </div>
        <div className="dashboard-right">
          <div className="section-header-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="section-title">{tab === 'leave' ? 'Leave' : 'Permission'} History</h3>
            <div className="filters" style={{ display: 'flex', gap: 8 }}><select className="form-control"><option>December</option></select><select className="form-control"><option>2026</option></select></div>
          </div>
          <div className="history-cards-container">
            <div className="history-card" style={{ textAlign: 'center', color: '#334155', padding: 30 }}>No {tab === 'leave' ? 'leave' : 'permission'} requests for December 2026.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================ ALLOWANCE ============================ */
const PinIcon = ({ stroke }) => <svg className="al-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.5"><circle cx="12" cy="12" r="3" /><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" /></svg>
export function ErmAllowance() {
  const [type, setType] = useState('travel')
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState({ from: '', to: '', date: '2026-12-22', amount: '', notes: '' })
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    if (!f.from.trim() || !f.to.trim() || !f.amount) return toast('From, To and Amount are required', 'info')
    setBusy(true)
    const res = await createAt('/erm/allowances', { type, from: f.from.trim(), to: f.to.trim(), date: f.date, amount: Number(f.amount) || 0, notes: f.notes.trim(), status: 'Pending' })
    setBusy(false)
    if (res.ok) { toast('Allowance submitted'); setF({ from: '', to: '', date: '2026-12-22', amount: '', notes: '' }); refreshLive() } else toast(res.error || 'Could not submit', 'info')
  }
  return (
    <div className="al-page">
      <div className="al-layout">
        <div className="al-left">
          <p className="al-type-title">Select Allowance Type</p>
          <div className="al-type-row">
            <button type="button" className={`al-type-btn ${type === 'travel' ? 'active' : ''}`} onClick={() => setType('travel')}><Icon name="truck" size={22} /><span className="al-type-name">Travel</span><span className="al-type-sub">Official Meetings</span></button>
            <button type="button" className={`al-type-btn ${type === 'petrol' ? 'active' : ''}`} onClick={() => setType('petrol')}><Icon name="receipt" size={22} /><span className="al-type-name">Petrol</span><span className="al-type-sub">Daily Commute</span></button>
          </div>
          <form className="al-form" onSubmit={submit}>
            <div className="al-form-group"><label>From</label><div className="al-input-wrap"><PinIcon stroke="#4CAA17" /><input className="al-input" placeholder="e.g. Office HQ" value={f.from} onChange={set('from')} /></div></div>
            <div className="al-form-group"><label>To</label><div className="al-input-wrap"><PinIcon stroke="#9CA3AF" /><input className="al-input" placeholder="Enter Destination" value={f.to} onChange={set('to')} /></div></div>
            <div className="al-form-group"><label>Date</label><div className="al-input-wrap"><svg className="al-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg><input type="date" className="al-input" value={f.date} onChange={set('date')} /></div></div>
            <div className="al-form-group"><label>Amount (₹)</label><input className="al-input no-icon" placeholder="Enter Amount" type="number" min="0" value={f.amount} onChange={set('amount')} /></div>
            <div className="al-form-group"><label>Notes</label><textarea className="al-input no-icon al-textarea" rows={3} placeholder="Add details about the visit..." value={f.notes} onChange={set('notes')} /></div>
            <button type="submit" className="al-submit-btn" style={{ backgroundColor: '#16A34A' }} disabled={busy}>{busy ? 'Submitting…' : 'Submit'}</button>
          </form>
        </div>
        <div className="al-right">
          <h3 className="al-hist-title">History</h3>
          <div className="al-filter-row mb-16" style={{ display: 'flex', gap: 8, marginBottom: 16 }}><select className="form-control"><option>Dec</option></select><select className="form-control"><option>2026</option></select></div>
          <div className="al-stats-3col" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
            <div className="al-stat"><span className="al-stat-label">Approved</span><span className="al-stat-val" style={{ color: '#15803d' }}>₹0</span></div>
            <div className="al-stat"><span className="al-stat-label">Rejected</span><span className="al-stat-val" style={{ color: '#dc2626' }}>₹0</span></div>
            <div className="al-stat"><span className="al-stat-label">Pending</span><span className="al-stat-val" style={{ color: '#d97706' }}>₹0</span></div>
          </div>
          <div style={{ textAlign: 'center', color: '#334155', padding: 20 }}>No {type} claims for Dec 2026.</div>
        </div>
      </div>
    </div>
  )
}

/* ============================ PAYSLIP ============================ */
export function ErmPayslip() {
  const slips = useLiveRows('/erm/payslips', ermPayslipRows, [])
  return (
    <div className="ps-page">
      <div className="ps-layout">
        <div className="ps-left">
          <div className="ps-greeting"><h1 className="ps-hey">Hey {ME.first} 👋</h1><p className="ps-sub">Welcome to your pay summary</p></div>
          <div className="ps-hist-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 className="ps-hist-title">Payslip History</h3><div style={{ display: 'flex', gap: 8 }}><select className="form-control"><option>Dec</option></select><select className="form-control"><option>2026</option></select></div></div>
          <div className="ps-hist-list">
            {slips.length === 0
              ? <div className="ps-empty" style={{ color: '#334155', padding: 20 }}>No payslips for 2026 yet. Click "Request" to ask HR to generate one.</div>
              : slips.map((s, i) => (
                <div className="ps-hist-item card" key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', marginBottom: 10 }}>
                  <div><div style={{ fontWeight: 700 }}>{s[0]}</div><div style={{ fontSize: 12, color: '#64748b' }}>{s[2]}</div></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontWeight: 800 }}>{s[1]}</span><button className="ps-btn-download" onClick={() => exportCsv(`payslip-${s[0]}`, ['Period', 'Net Pay', 'Status'], [[s[0], s[1], s[2]]])}><Icon name="download" size={14} /> Download</button></div>
                </div>
              ))}
          </div>
        </div>
        <div className="ps-right">
          <h3 className="ps-summary-title">Payslip Summary</h3>
          <div className="ps-chart-wrap" style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: 160, height: 160, borderRadius: '50%', background: 'conic-gradient(#4CAA17 0% 72%, #EF4444 72% 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 12, color: '#888' }}>Net Pay</span><span style={{ fontSize: 18, fontWeight: 800 }}>₹0</span></div>
            </div>
          </div>
          <div className="ps-legend" style={{ display: 'flex', justifyContent: 'space-around', marginTop: 30, marginBottom: 24 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: '#4CAA17' }} /><span style={{ fontSize: 15, fontWeight: 700, color: '#888' }}>Earnings</span></span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: '#EF4444' }} /><span style={{ fontSize: 15, fontWeight: 700, color: '#888' }}>Deductions</span></span>
          </div>
          <h4 className="ps-section-title">Earning Details</h4>
          <div className="ps-detail-card"><div className="ps-detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>Basic</span><span>₹0</span></div><div className="ps-detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>HRA</span><span>₹0</span></div></div>
          <h4 className="ps-section-title mt-6">Deductions</h4>
          <div className="ps-detail-card"><div className="ps-detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>PF</span><span>₹0</span></div><div className="ps-detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>Professional Tax</span><span>₹0</span></div></div>
          <div className="ps-actions" style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="ps-btn-request ps-btn-request-styled" onClick={async () => { const res = await createAt('/erm/payslips', { period: 'December 2026', month: 12, year: 2026, status: 'Requested' }); if (res.ok) { toast('Payslip requested from HR'); refreshLive() } else toast(res.error || 'Could not request', 'info') }}>Request</button>
            <button className="ps-btn-download" disabled><Icon name="download" size={14} /> Download</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================ NOTIFICATIONS ============================ */
const NOTIFS = [
  ['New leave request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Casual Leave 2026-12-12. Tap to review.', '12-12-2026'],
  ['New permission request from Ranganayagi S', 'Ranganayagi S (TES023) submitted: Permission 2026-12-08 (10:00–12:00). Tap to review.', '08-12-2026'],
  ['New permission request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Permission 2026-12-08 (10:00–12:00). Tap to review.', '08-12-2026'],
  ['New leave request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Casual Leave 2026-12-07. Tap to review.', '07-12-2026'],
]
export function ErmNotifications() {
  const [tab, setTab] = useState('All')
  return (
    <div className="notif-page-new">
      <div className="notif-top-tabs" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {['All', 'Notifications', 'Announcements'].map(t => <button key={t} className={`notif-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div className="notif-list-container">
        {tab === 'Announcements' ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#334155' }}>No announcements yet.</div>
        ) : NOTIFS.map((n, i) => (
          <div className={`notif-card-new ${i === 0 ? 'unread' : ''}`} key={i}>
            <div className="notif-icon-box bg-check"><Icon name="checkcircle" size={20} color="#15803d" /></div>
            <div className="notif-content">
              <div className="notif-header-row"><div className="notif-title-wrap"><h3 className="notif-title">{n[0]}</h3>{i === 0 && <span className="notif-unread-dot" />}</div><span className="notif-date">{n[2]}</span></div>
              <p className="notif-message">{n[1]}</p>
              <div className="notif-footer-row"><span className="notif-rel-time">LEAVE · {n[2]}</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ============================ RAISE COMPLAINT ============================ */
const PRIORITIES = [['Low', '#4CAA17'], ['Medium', '#FACC15'], ['High', '#F97316'], ['Critical', '#EF4444']]
export function ErmComplaint() {
  const [pri, setPri] = useState('Medium')
  const [desc, setDesc] = useState('')
  const [subject, setSubject] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !desc.trim()) return toast('Subject and description are required', 'info')
    setBusy(true)
    const res = await createAt('/erm/complaints', { subject: subject.trim(), priority: pri, description: desc.trim(), status: 'Open' })
    setBusy(false)
    if (res.ok) { toast('Complaint submitted'); setSubject(''); setDesc(''); setPri('Medium'); refreshLive() } else toast(res.error || 'Could not submit', 'info')
  }
  return (
    <div className="complaint-page">
      <div className="complaint-content">
        <h1 className="complaint-title">We're listening.</h1>
        <p className="complaint-desc">Your feedback helps us create a better workplace for everyone. Please provide the details below.</p>
        <form className="complaint-form" onSubmit={submit}>
          <div className="form-group"><label>Subject</label><input className="form-control" placeholder="e.g. Broken AC in Floor 3" value={subject} onChange={e => setSubject(e.target.value)} /></div>
          <div className="form-group">
            <label>Priority Level</label>
            <div className="priority-options" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {PRIORITIES.map(([l, c]) => <button type="button" key={l} className={`priority-btn ${pri === l ? 'active' : ''}`} onClick={() => setPri(l)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 18px', borderRadius: 999, border: `1px solid ${pri === l ? c : '#E7EAF0'}`, background: pri === l ? c + '14' : '#fff', fontWeight: 600, cursor: 'pointer' }}><span className="priority-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />{l}</button>)}
            </div>
          </div>
          <div className="form-group">
            <div className="label-row" style={{ display: 'flex', justifyContent: 'space-between' }}><label>Detailed Description</label><span className="char-count">{desc.length} / 500</span></div>
            <textarea className="form-control" rows={6} maxLength={500} value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the issue in detail..." />
          </div>
          <div className="complaint-actions"><button type="submit" className="btn-submit-complaint" style={{ backgroundColor: '#16A34A', color: '#fff' }} disabled={busy}>{busy ? 'Submitting…' : <>Submit Complaint <Icon name="send" size={15} color="#fff" /></>}</button></div>
        </form>
      </div>
    </div>
  )
}

/* ============================ MANAGER ACCESS ============================ */
const TEAM = [
  ['Pragatheeswaran M', 'TES026', 'Web Developer', 'Software Development', '9677493165', 'pragatheeswaranm30@gmail.com'],
  ['Suganya S', 'TES032', 'Web Developer', 'Software Development', '8438923816', 'suganthangam31@gmail.com'],
  ['Sudarshanram KK', 'TES044', 'UI UX Designer', 'UI UX Design', '9952648920', 'sudarshankrishnan2000@gmail.com'],
  ['Suriya M', 'TES046', 'Web Developer', 'Software Development', '9488234955', 'suriyasuriya1221@gmail.com'],
]
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
export function ErmManagerAccess() {
  const [tab, setTab] = useState('team')
  const leaves = useLiveRows('/erm/leaves', raw, [])
  const TABS = [['team', 'Team Members'], ['approvals', 'Approvals'], ['tracking', 'Live Tracking'], ['reports', 'Team Attendance Report'], ['announcements', 'Announcement']]
  const PILL = { Approved: ['#DFF5D3', '#1E5F00'], Rejected: ['#fee2e2', '#b91c1c'], Pending: ['#fef3c7', '#92400e'] }
  const decide = async (r, decision) => {
    const res = await postAt(`/erm/leaves/${r._id}/decision`, { decision })
    if (res.ok) { toast(decision === 'Approved' ? 'Approved' : 'Rejected', decision === 'Approved' ? 'success' : 'info'); refreshLive() } else toast(res.error || 'Action failed', 'info')
  }
  return (
    <div className="manager-access-page">
      <div className="manager-top-nav">
        <div className="manager-tabs" style={{ display: 'flex', gap: 28, borderBottom: '1px solid #E7EAF0', flexWrap: 'wrap' }}>
          {TABS.map(([k, l]) => <button key={k} className={`manager-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, color: tab === k ? '#4caa17' : '#64748b', borderBottom: `2px solid ${tab === k ? '#4caa17' : 'transparent'}`, marginBottom: -1, cursor: 'pointer' }}>{l}</button>)}
        </div>
      </div>
      <div className="manager-content" style={{ marginTop: 20 }}>
        {tab === 'team' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
            {TEAM.map((m, i) => (
              <div className="card" key={i} style={{ padding: 18 }}>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#DFF5D3', color: '#1E5F00', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{initials(m[0])}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{m[0]}</b><span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: 999 }}>INACTIVE</span></div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{m[1]} · {m[2]}</div>
                  </div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{m[3]}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, fontSize: 13 }}><Icon name="phone" size={14} color="#4caa17" />{m[4]}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}><Icon name="mail" size={14} color="#3B82F6" />{m[5]}</div>
              </div>
            ))}
          </div>
        )}
        {tab === 'approvals' && (
          leaves.length === 0
            ? <div className="card" style={{ textAlign: 'center', padding: 50, color: '#334155' }}>No leave or permission requests to review.</div>
            : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
              {leaves.map((r, i) => {
                const status = r.managerStatus || 'Pending'
                const [bg, fg] = PILL[status] || PILL.Pending
                const range = r.dateRange || r.date || (r.startDate ? (r.endDate && r.endDate !== r.startDate ? `${r.startDate} → ${r.endDate}` : r.startDate) : '—')
                return (
                  <div className="card" key={r._id || i} style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}><div><b>{r.employeeName || '—'}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.employeeId || '—'}</div></div><span style={{ background: bg, color: fg, fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 999 }}>{status.toUpperCase()}</span></div>
                    <div style={{ fontWeight: 700 }}>{r.leaveType || 'Leave'}</div><div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>{range}</div>
                    <div style={{ borderTop: '1px solid #E7EAF0', paddingTop: 8 }}><b>Reason:</b> <span style={{ color: '#334155' }}>{r.reason || '—'}</span></div>
                    {!r.managerStatus
                      ? <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                        <button className="btn-submit-green" style={{ background: '#16A34A', color: '#fff', flex: 1, padding: '8px 0', border: 0, borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(r, 'Approved')}>Approve</button>
                        <button style={{ background: '#fff', color: '#dc2626', flex: 1, padding: '8px 0', border: '1px solid #fecaca', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(r, 'Rejected')}>Reject</button>
                      </div>
                      : <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>Decision by {r.managerStatusBy || 'manager'} — HR will finalise.</div>}
                  </div>
                )
              })}
            </div>
        )}
        {tab === 'tracking' && <div className="card" style={{ textAlign: 'center', padding: 50, color: '#334155' }}>No employees are assigned to you in HRMS yet.</div>}
        {tab === 'reports' && <div className="card" style={{ textAlign: 'center', padding: 50, color: '#334155' }}>No employees are assigned to you, or no attendance data for December 2026.</div>}
        {tab === 'announcements' && <div className="card" style={{ textAlign: 'center', padding: 50, color: '#334155' }}>No announcements yet.</div>}
      </div>
    </div>
  )
}

/* ============================ PROFILE ============================ */
export function ErmProfile() {
  const INFO = [['EMPLOYEE ID', ME.empId, 'id'], ['MOBILE NO', ME.phone, 'phone'], ['EMAIL ID', ME.email, 'mail'], ['DATE OF BIRTH', ME.dob, 'cal'], ['BLOOD GROUP', ME.blood, 'drop'], ['DESIGNATION', ME.designation, 'wallet']]
  return (
    <div className="profile-page-modern page-enter">
      <div className="profile-banner-card">
        <div className="banner-green-bg" />
        <div className="banner-content">
          <div className="profile-avatar-container">
            <div className="profile-avatar-modern">{ME.name[0]}</div>
            <div className="verified-badge"><Icon name="checkcircle" size={16} color="#fff" /></div>
          </div>
          <div className="profile-identity-modern"><h1>{ME.name}</h1><p>{ME.designation.toUpperCase()} · {ME.department}</p></div>
        </div>
      </div>
      <div className="profile-main-grid">
        <div className="profile-left-col">
          <div className="section-header-modern"><h2>Personal Information</h2></div>
          <div className="info-cards-grid">
            {INFO.map(([l, v, ic]) => (
              <div className="info-card" key={l}><div className="info-text"><label>{l}</label><p>{v}</p></div><Icon name={ic} size={20} className="info-icon" /></div>
            ))}
            <div className="info-card full-width"><div className="info-text"><label>DEPARTMENT</label><p>{ME.department}</p></div><Icon name="org" size={20} className="info-icon" /></div>
          </div>
        </div>
        <div className="profile-right-col">
          <div className="section-header-modern"><h2>Assigned Assets</h2></div>
          <div className="assets-list">
            <div className="asset-card">
              <div className="asset-top"><div className="asset-icon-box"><Icon name="id" size={24} /></div><span className="asset-badge">ASSIGNED</span></div>
              <div className="asset-details"><h3>ID Card</h3><p>Serial: ID021</p></div>
              <div className="asset-footer"><span className="issue-date">Issued: 08-09-2026</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
