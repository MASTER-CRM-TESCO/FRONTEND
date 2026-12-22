import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import '../styles/erm.css'

const G = '#4caa17'
const inp = { border: '1px solid var(--line)', borderRadius: 12, height: 48, padding: '0 14px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 14 }
const Lbl = ({ children }) => <label style={{ display: 'block', fontWeight: 700, marginBottom: 8 }}>{children}</label>
const now = () => new Date().toLocaleTimeString('en-GB', { hour12: true }).toUpperCase()

/* ---------------- DASHBOARD ---------------- */
export function ErmDashboard() {
  return (
    <>
      <div style={{ background: 'linear-gradient(135deg,#4caa17 0%,#1e5f00 100%)', borderRadius: 18, padding: '30px 34px 70px', color: '#fff', position: 'relative' }}>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>Hey Monica 👋</h1>
        <p style={{ opacity: .9, marginTop: 6, fontSize: 15 }}>Good Afternoon! Here's your day at a glance 💪</p>
      </div>
      <div className="panel" style={{ margin: '-48px 24px 20px', padding: 24 }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}><span className="tag" style={{ background: '#e7f6ea', color: '#15803d', fontSize: 12, letterSpacing: .5 }}>GENERAL SHIFT</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{now()}</div>
          <button className="btn pri" onClick={() => toast('Checked out')} style={{ background: '#1565C0', height: 44, padding: '0 26px' }}>Check Out</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, textAlign: 'center' }}>
          {[['09:50 AM', 'Check In', G], ['—', 'Check Out', '#2563eb'], ['03:24', "Working HR's", '#7c3aed']].map(([v, l, c], i) => (
            <div key={i}><div style={{ fontSize: 22, fontWeight: 800 }}>{v}</div><div style={{ color: c, fontWeight: 600, marginTop: 4 }}>{l}</div></div>
          ))}
        </div>
      </div>
      <div style={{ padding: '0 24px' }}>
        <h2 className="sd-h" style={{ fontSize: 20 }}>Announcements 📣</h2>
        <div className="page-sub" style={{ marginBottom: 12 }}>Latest company updates and important notices</div>
        <div className="panel" style={{ borderLeft: '4px solid ' + G }}><div className="empty" style={{ padding: '30px 0' }}><p>No announcements yet.</p></div></div>
      </div>
    </>
  )
}

/* ---------------- ATTENDANCE ---------------- */
function Calendar() {
  const days = Array.from({ length: 31 }, (_, i) => i + 1)
  const firstDow = 1 // Dec 1 2026 is Tue -> Mon-start offset 1
  const dot = d => d <= 22 ? G : null
  return (
    <div className="panel"><div className="panel-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>December 2026</div>
        <div style={{ display: 'flex', gap: 8 }}><button className="icon-btn"><Icon name="chev" size={16} style={{ transform: 'rotate(180deg)' }} /></button><button className="icon-btn"><Icon name="chev" size={16} /></button></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6, textAlign: 'center' }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="cell-sub" style={{ fontWeight: 700, padding: '6px 0' }}>{d}</div>)}
        {Array.from({ length: firstDow }).map((_, i) => <div key={'e' + i} />)}
        {days.map(d => (
          <div key={d} style={{ padding: '8px 0', color: d > 22 ? 'var(--faint)' : 'var(--ink)' }}>
            <div style={{ fontWeight: 600 }}>{d}</div>
            {dot(d) && <div style={{ width: 6, height: 6, borderRadius: '50%', background: dot(d), margin: '4px auto 0' }} />}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16, fontSize: 13 }}>
        {[['Present', G], ['Absent', '#ef4444'], ['Permission', '#eab308'], ['Late', '#f97316'], ['Half day', '#7c3aed']].map(([l, c]) => (
          <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />{l}</span>
        ))}
      </div>
    </div></div>
  )
}
export function ErmAttendance() {
  const STATS = [['Present', '22', G], ['Absents', '00', '#ef4444'], ['Late In', '00', '#f59e0b'], ['Permissions', '00', '#2563eb']]
  const HIST = [['22-12-2026', '09:50 AM', '—', '00:00', true], ['21-12-2026', '09:52 AM', '06:59 PM', '09:07', false]]
  return (
    <div className="grid g-2-1" style={{ gap: 20 }}>
      <Calendar />
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontWeight: 800 }}>Attendance</div>
          <div style={{ display: 'flex', gap: 10 }}><select style={{ ...inp, height: 40, width: 'auto' }}><option>December</option></select><select style={{ ...inp, height: 40, width: 'auto' }}><option>2026</option></select></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
          {STATS.map(([l, v, c]) => (
            <div key={l} style={{ background: c, color: '#fff', borderRadius: 16, padding: '18px 20px' }}><div style={{ fontSize: 13, fontWeight: 700, letterSpacing: .5, opacity: .9 }}>{l.toUpperCase()}</div><div style={{ fontSize: 34, fontWeight: 800, marginTop: 6 }}>{v}</div></div>
          ))}
        </div>
        <div className="page-sub" style={{ marginBottom: 10 }}>History</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {HIST.map(([d, ci, co, wh, req], i) => (
            <div key={i} className="panel"><div className="panel-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><b>{d}</b><span className="tag" style={{ background: '#e7f6ea', color: '#15803d' }}>Present</span></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', textAlign: 'center', gap: 8 }}>
                {[[ci, 'Check In', G], [co, 'Check Out', co === '—' ? 'var(--faint)' : G], [wh, "Working HR's", G]].map(([v, l, c], k) => <div key={k}><div style={{ fontWeight: 700, color: c }}>{v}</div><div className="cell-sub">{l}</div></div>)}
              </div>
              {req && <button className="btn pri" onClick={() => toast('Regularisation requested')} style={{ background: G, width: '100%', marginTop: 14 }}>Request</button>}
            </div></div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- LEAVE MANAGEMENT ---------------- */
export function ErmLeave() {
  const [tab, setTab] = useState('leave')
  return (
    <div className="grid g-2-1" style={{ gap: 20 }}>
      <div>
        <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid var(--line)', marginBottom: 22 }}>
          {[['leave', 'Apply Leave'], ['perm', 'Permission']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '10px 2px', fontWeight: 700, color: tab === k ? G : 'var(--mut)', borderBottom: '2px solid ' + (tab === k ? G : 'transparent') }}>{l}</button>)}
        </div>
        {tab === 'leave' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div><Lbl>Leave Type</Lbl><select style={inp}><option>Casual Leave</option><option>Sick Leave</option><option>Earned Leave</option><option>Unpaid Leave</option></select></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div><Lbl>Start Date</Lbl><input type="date" style={inp} onClick={e => e.currentTarget.showPicker?.()} /></div>
              <div><Lbl>End Date</Lbl><input type="date" style={inp} onClick={e => e.currentTarget.showPicker?.()} /></div>
            </div>
            <div className="panel" style={{ padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>Applying for Half Day?</b><span className="sw"><i /></span></div>
            <div><Lbl>Reason for leave</Lbl><textarea rows={4} placeholder="Enter reason for leave…" /></div>
            <button className="btn pri" onClick={() => toast('Leave request submitted')} style={{ background: G, height: 48 }}>Submit Leave Request</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div><Lbl>Permission Type</Lbl><select style={inp}><option>Personal</option><option>Official</option><option>Medical</option></select></div>
            <div><Lbl>Permission Date</Lbl><input type="date" style={inp} onClick={e => e.currentTarget.showPicker?.()} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div><Lbl>Start Time</Lbl><input type="time" style={inp} /></div>
              <div><Lbl>End Time</Lbl><input type="time" style={inp} /></div>
            </div>
            <div><Lbl>Reason for permission</Lbl><textarea rows={4} placeholder="Enter reason for permission…" /></div>
            <button className="btn pri" onClick={() => toast('Permission request submitted')} style={{ background: G, height: 48 }}>Submit Permission Request</button>
          </div>
        )}
      </div>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}><b>{tab === 'leave' ? 'Leave' : 'Permission'} History</b><div style={{ display: 'flex', gap: 8 }}><select style={{ ...inp, height: 38, width: 'auto' }}><option>December</option></select><select style={{ ...inp, height: 38, width: 'auto' }}><option>2026</option></select></div></div>
        <div className="panel"><div className="empty" style={{ padding: '40px 0' }}><p>No {tab === 'leave' ? 'leave' : 'permission'} requests for December 2026.</p></div></div>
      </div>
    </div>
  )
}

/* ---------------- ALLOWANCE ---------------- */
export function ErmAllowance() {
  const [type, setType] = useState('travel')
  return (
    <div className="grid g-2-1" style={{ gap: 20 }}>
      <div>
        <Lbl>Select Allowance Type</Lbl>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
          {[['travel', 'truck', 'Travel', 'Official Meetings'], ['petrol', 'receipt', 'Petrol', 'Daily Commute']].map(([k, ic, t, s]) => (
            <button key={k} onClick={() => setType(k)} style={{ border: '1px solid ' + (type === k ? G : 'var(--line)'), background: type === k ? G : 'var(--card)', color: type === k ? '#fff' : 'var(--ink)', borderRadius: 14, padding: '16px', textAlign: 'center' }}>
              <Icon name={ic} size={22} color={type === k ? '#fff' : 'var(--mut)'} /><div style={{ fontWeight: 800, marginTop: 6 }}>{t}</div><div style={{ fontSize: 12, opacity: .8 }}>{s}</div>
            </button>
          ))}
        </div>
        {type === 'travel' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div><Lbl>From</Lbl><input placeholder="e.g. Office HQ" style={inp} /></div>
            <div><Lbl>To</Lbl><input placeholder="Enter Destination" style={inp} /></div>
            <div><Lbl>Date</Lbl><input type="date" defaultValue="2026-12-22" style={inp} onClick={e => e.currentTarget.showPicker?.()} /></div>
            <div><Lbl>Amount (₹)</Lbl><input placeholder="Enter Amount" style={inp} /></div>
            <div><Lbl>Notes</Lbl><textarea rows={3} placeholder="Add details about the visit…" /></div>
            <button className="btn pri" onClick={() => toast('Allowance submitted')} style={{ background: G, height: 48 }}>Submit</button>
          </div>
        ) : (
          <div className="panel"><div className="panel-body"><b>Petrol is calculated from your Travel claims</b><p className="page-sub" style={{ marginTop: 8, lineHeight: 1.6 }}>You don't need to submit a separate petrol request. The distance and amount from your approved Travel records are reimbursed at the company's per-km rate — review the breakdown on the right.</p></div></div>
        )}
      </div>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}><b>History</b><div style={{ display: 'flex', gap: 8 }}><select style={{ ...inp, height: 38, width: 'auto' }}><option>Dec</option></select><select style={{ ...inp, height: 38, width: 'auto' }}><option>2026</option></select></div></div>
        <div style={{ display: 'grid', gridTemplateColumns: type === 'petrol' ? '1fr 1fr' : 'repeat(3,1fr)', gap: 14, marginBottom: 16 }}>
          {(type === 'petrol' ? [['Travel Distance', '0 km', '#2563eb'], ['Approved Amount', '₹0', G], ['Pending Amount', '₹0', '#f59e0b'], ['Rejected Amount', '₹0', '#ef4444']] : [['Approved Amount', '₹0', G], ['Rejected Amount', '₹0', '#ef4444'], ['Pending Amount', '₹0', '#f59e0b']]).map(([l, v, c]) => (
            <div key={l} style={{ background: c, color: '#fff', borderRadius: 14, padding: '16px 18px' }}><div style={{ fontSize: 12, fontWeight: 700, opacity: .9 }}>{l.toUpperCase()}</div><div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{v}</div></div>
          ))}
        </div>
        <div className="page-sub" style={{ textAlign: 'center', padding: 20 }}>No {type} claims for Dec 2026.</div>
      </div>
    </div>
  )
}

/* ---------------- PAYSLIP ---------------- */
export function ErmPayslip() {
  const [m, setM] = useState('Dec')
  const over = m !== 'Dec'
  return (
    <>
      <div className="page-head"><div><div className="page-title">Hey Monica 👋</div><div className="page-sub">Welcome to your pay summary</div></div></div>
      <div className="grid g-2-1" style={{ gap: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}><b>Payslip History</b><select value={m} onChange={e => setM(e.target.value)} style={{ ...inp, height: 40, width: 'auto' }}><option>Dec</option><option>Nov</option></select><select style={{ ...inp, height: 40, width: 'auto' }}><option>2026</option></select></div>
          <div className="page-sub">No payslips for 2026 yet. Click "Request" below to ask HR to generate one.</div>
        </div>
        <div>
          <div className="panel" style={{ marginBottom: 16 }}><div className="empty" style={{ padding: '36px 24px', textAlign: 'center' }}>
            <Icon name="doc" size={30} />
            <p style={{ marginTop: 10 }}>{over ? 'No payslip yet for Nov 2026' : 'Dec 2026 is not over yet'}</p>
            <div className="page-sub" style={{ marginTop: 6 }}>{over ? 'Hit the Request button to ask HR to generate this payslip.' : 'Payslips are generated after the calendar month ends. Come back on the 1st of next month to request your payslip.'}</div>
          </div></div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn pri" disabled={!over} onClick={() => toast('Payslip requested')} style={{ background: over ? G : 'var(--line)', color: over ? '#fff' : 'var(--faint)', height: 48, padding: '0 28px' }}>{over ? 'Request' : 'Not yet available'}</button>
            <button className="btn" disabled style={{ height: 48, padding: '0 28px' }}><Icon name="download" size={14} /> Download</button>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- NOTIFICATIONS ---------------- */
export function ErmNotifications() {
  const [tab, setTab] = useState('all')
  const ITEMS = [
    ['New leave request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Casual Leave 2026-12-12. Tap to review.', '12-12-2026'],
    ['New permission request from Ranganayagi S', 'Ranganayagi S (TES023) submitted: Permission 2026-12-08 (10:00–12:00). Tap to review.', '08-12-2026'],
    ['New permission request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Permission 2026-12-08 (10:00–12:00). Tap to review.', '08-12-2026'],
    ['New leave request from Jemini Kannan S', 'Jemini Kannan S (TES050) submitted: Casual Leave 2026-12-07. Tap to review.', '07-12-2026'],
  ]
  return (
    <>
      <div style={{ display: 'flex', gap: 28, borderBottom: '1px solid var(--line)', marginBottom: 18 }}>
        {[['all', 'All'], ['notif', 'Notifications'], ['ann', 'Announcements']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, color: tab === k ? G : 'var(--mut)', borderBottom: '2px solid ' + (tab === k ? G : 'transparent') }}>{l}</button>)}
      </div>
      {tab === 'ann' ? <div className="page-sub" style={{ textAlign: 'center', padding: 40 }}>No announcements yet.</div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {ITEMS.map(([t, b, d], i) => (
            <div key={i} className="panel"><div className="panel-body" style={{ display: 'flex', gap: 14 }}>
              <span style={{ width: 40, height: 40, borderRadius: 11, background: '#e7f6ea', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="checkcircle" size={20} color={G} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><b>{t}</b><span className="cell-sub">{d}</span></div>
                <div className="page-sub" style={{ margin: '4px 0 8px' }}>{b}</div>
                <span className="tag" style={{ background: '#e7f6ea', color: '#15803d' }}>LEAVE</span> <span className="cell-sub">· {d}</span>
              </div>
            </div></div>
          ))}
        </div>
      )}
    </>
  )
}

/* ---------------- MANAGER ACCESS ---------------- */
const TEAM = [
  ['Pragatheeswaran M', 'TES026', 'Web Developer', 'Software Development', '9677493165', 'pragatheeswaranm30@gmail.com'],
  ['Suganya S', 'TES032', 'Web Developer', 'Software Development', '8438923816', 'suganthangam31@gmail.com'],
  ['Sudarshanram KK', 'TES044', 'UI UX Designer', 'UI UX Design', '9952648920', 'sudarshankrishnan2000@gmail.com'],
  ['Suriya M', 'TES046', 'Web Developer', 'Software Development', '9488234955', 'suriyasuriya1221@gmail.com'],
]
const APPROVALS = [
  ['Suganya S', 'TES032', 'Sick Leave', '04-09-2026 → 05-09-2026', 'I have some emergency so I want to leave', '04-09-2026'],
  ['Suganya S', 'TES032', 'Sick Leave', '26-08-2026 → 03-09-2026', 'I have some personal work so I want to leave', '26-08-2026'],
  ['Suganya S', 'TES032', 'Casual Leave', '18-08-2026', 'Some personal work i want to leave', '18-08-2026'],
  ['Suganya S', 'TES032', 'Sick Leave', '17-08-2026', 'I have some emergencies so i want to leave', '17-08-2026'],
]
const mono = s => s.split(' ').map(w => w[0]).join('').slice(0, 1)
function Avi({ name, size = 44, bg = '#e7f6ea', fg = '#15803d' }) {
  return <span style={{ width: size, height: size, borderRadius: '50%', background: bg, color: fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: size * .4, flex: 'none' }}>{mono(name)}</span>
}
const subTab = (k, cur, set) => ({ onClick: () => set(k), style: { border: '1px solid ' + (cur === k ? G : 'var(--line)'), background: cur === k ? '#e7f6ea' : 'var(--card)', color: cur === k ? '#15803d' : 'var(--mut)', borderRadius: 10, padding: '9px 18px', fontWeight: 700, fontSize: 14 } })

function MgrTeam() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
      {TEAM.map(([n, id, role, dept, ph, em], i) => (
        <div key={i} className="panel"><div className="panel-body">
          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            <Avi name={n} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <b style={{ fontSize: 16 }}>{n}</b>
                <span className="tag" style={{ background: 'var(--line)', color: 'var(--mut)', fontSize: 10, letterSpacing: .5 }}>INACTIVE</span>
              </div>
              <div className="cell-sub">{id} · {role}</div>
            </div>
          </div>
          <div className="page-sub" style={{ fontWeight: 600, marginBottom: 10 }}>{dept}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><Icon name="phone" size={14} color={G} /><span>{ph}</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="mail" size={14} color="#2563eb" /><span style={{ color: 'var(--mut)' }}>{em}</span></div>
        </div></div>
      ))}
    </div>
  )
}
function MgrApprovals() {
  const [sub, setSub] = useState('leave')
  const [att, setAtt] = useState('pending')
  return (
    <>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <button {...subTab('leave', sub, setSub)}>Leave &amp; Permission</button>
        <button {...subTab('allow', sub, setSub)}>Allowance</button>
        <button {...subTab('att', sub, setSub)}>Attendance Request</button>
      </div>
      {sub === 'leave' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {APPROVALS.map(([n, id, type, dt, reason, sd], i) => (
            <div key={i} className="panel"><div className="panel-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <div><b style={{ fontSize: 16 }}>{n}</b><div className="cell-sub">{id}</div></div>
                <span className="tag" style={{ background: '#e7f6ea', color: '#15803d' }}>APPROVED</span>
              </div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{type}</div>
              <div className="page-sub" style={{ marginBottom: 10 }}>{dt}</div>
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}><b>Reason:</b> <span style={{ color: 'var(--mut)' }}>{reason}</span></div>
              <div className="page-sub" style={{ margin: '8px 0' }}>Manager decision logged — HR will finalise.</div>
              <div className="cell-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="clock" size={13} /> Submitted {sd}</div>
            </div></div>
          ))}
        </div>
      )}
      {sub === 'allow' && <div className="panel"><div className="empty" style={{ padding: '46px 0' }}><Icon name="inbox" size={30} /><p>No allowance requests from your team yet.</p></div></div>}
      {sub === 'att' && (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, l]) => (
              <button key={k} onClick={() => setAtt(k)} style={{ border: 0, background: att === k ? G : 'var(--line-soft,#eef1f5)', color: att === k ? '#fff' : 'var(--mut)', borderRadius: 999, padding: '8px 20px', fontWeight: 700, fontSize: 13 }}>{l}</button>
            ))}
          </div>
          <div className="panel"><div className="empty" style={{ padding: '46px 0' }}><Icon name="inbox" size={30} /><p>No {att} attendance requests from your team.</p></div></div>
        </>
      )}
    </>
  )
}
function MgrLive() {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18, flexWrap: 'wrap' }}>
        <span className="tag" style={{ background: '#e7f6ea', color: '#15803d', display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon name="wifi" size={13} color="#15803d" /> 0 Active</span>
        <span className="tag" style={{ background: '#fef3c7', color: '#b45309', display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon name="pin" size={13} color="#b45309" /> 0 Location off</span>
        <span className="tag" style={{ background: 'var(--line)', color: 'var(--mut)', display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon name="wifi" size={13} /> 0 Offline</span>
        <div style={{ flex: 1 }} />
        <span className="cell-sub">Updated just now · auto-refreshes every 30s</span>
        <button className="btn sm" onClick={() => toast('Refreshed', 'info')}><Icon name="refresh" size={13} /> Refresh now</button>
      </div>
      <div className="panel"><div className="empty" style={{ padding: '50px 20px' }}><Icon name="people" size={30} /><p>No employees are assigned to you in HRMS yet.</p><div className="page-sub">HR sets this via the "Manager" dropdown on each employee record.</div></div></div>
    </>
  )
}
function MgrReport() {
  const CARDS = [['Team Size', '0', '#2563eb'], ['Present', '0', G], ['Late', '0', '#f59e0b'], ['Permission', '0', '#eab308'], ['Absent', '0', '#ef4444'], ['Half Day', '0', '#7c3aed'], ['Total Hours', '0.0', '#0ea5a5']]
  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <select style={{ ...inp, height: 42, width: 'auto' }}><option>December</option></select>
        <select style={{ ...inp, height: 42, width: 'auto' }}><option>2026</option></select>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 12, marginBottom: 18 }}>
        {CARDS.map(([l, v, c]) => (
          <div key={l} className="panel" style={{ padding: '16px 14px' }}><div className="cell-sub" style={{ fontWeight: 700, letterSpacing: .4 }}>{l.toUpperCase()}</div><div style={{ fontSize: 28, fontWeight: 800, color: c, marginTop: 4 }}>{v}</div></div>
        ))}
      </div>
      <div className="panel"><div className="empty" style={{ padding: '46px 0' }}><Icon name="inbox" size={30} /><p>No employees are assigned to you, or no attendance data for December 2026.</p></div></div>
    </>
  )
}
function MgrAnnounce() {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div><h2 className="sd-h" style={{ fontSize: 20 }}>Team Announcements</h2><div className="page-sub">Posts here go ONLY to people directly assigned to you in HRMS.</div></div>
        <button className="btn pri" onClick={() => setOpen(true)} style={{ background: G }}><Icon name="plus" size={15} color="#fff" /> Post Team Announcement</button>
      </div>
      <div className="panel"><div className="empty" style={{ padding: '50px 0' }}><Icon name="bell" size={30} /><p>No announcements yet.</p><div className="page-sub">Be the first one.</div></div></div>
      {open && (
        <>
          <div className="dlg-back" onClick={() => setOpen(false)} />
          <div className="dlg" style={{ maxWidth: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 20, fontWeight: 800 }}>Post Team Announcement</h3>
              <button className="icon-btn" onClick={() => setOpen(false)}><Icon name="x" size={18} /></button>
            </div>
            <Lbl>Title</Lbl><input placeholder="e.g. Team meeting moved to Friday" style={{ ...inp, marginBottom: 16 }} />
            <Lbl>Category</Lbl><select style={{ ...inp, marginBottom: 16 }}><option>General</option><option>Urgent</option><option>Event</option><option>Policy</option></select>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Lbl>Message</Lbl><span className="cell-sub">{msg.length} / 800</span></div>
            <textarea rows={4} maxLength={800} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Share the details with your team…" style={{ marginBottom: 14 }} />
            <div className="panel" style={{ padding: '12px 14px', marginBottom: 18 }}><div className="page-sub" style={{ lineHeight: 1.5 }}>This will go ONLY to people directly assigned to you in HRMS — not to their sub-teams, and not to the company-wide feed.</div></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn pri" onClick={() => { toast('Announcement posted'); setOpen(false); setMsg('') }} style={{ background: G }}><Icon name="send" size={14} color="#fff" /> Post Now</button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
export function ErmManagerAccess() {
  const [tab, setTab] = useState('team')
  const TABS = [['team', 'Team Members'], ['appr', 'Approvals'], ['live', 'Live Tracking'], ['report', 'Team Attendance Report'], ['ann', 'Announcement']]
  return (
    <>
      <div className="panel" style={{ marginBottom: 22, padding: '4px 10px' }}>
        <div style={{ display: 'flex', gap: 30, borderBottom: '1px solid transparent' }}>
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '18px 2px', fontWeight: 700, color: tab === k ? G : 'var(--mut)', borderBottom: '2px solid ' + (tab === k ? G : 'transparent'), marginBottom: -1 }}>{l}</button>
          ))}
        </div>
      </div>
      {tab === 'team' && <MgrTeam />}
      {tab === 'appr' && <MgrApprovals />}
      {tab === 'live' && <MgrLive />}
      {tab === 'report' && <MgrReport />}
      {tab === 'ann' && <MgrAnnounce />}
    </>
  )
}

/* ---------------- PROFILE ---------------- */
export function ErmProfile() {
  const INFO = [
    ['Employee ID', 'TES047', 'id'], ['Mobile No', '7010393419', 'phone'],
    ['Email ID', 'monica.tescodigitals@gmail.com', 'mail'], ['Date of Birth', '2001-11-01', 'cal'],
    ['Blood Group', 'AB+', 'drop'], ['Designation', 'Web Developer', 'wallet'],
  ]
  return (
    <>
      <div style={{ background: 'linear-gradient(135deg,#4caa17 0%,#1e5f00 100%)', borderRadius: 18, padding: '34px 38px', color: '#fff', display: 'flex', alignItems: 'center', gap: 26, marginBottom: 26 }}>
        <div style={{ position: 'relative' }}>
          <span style={{ width: 120, height: 120, borderRadius: 28, background: '#fff', color: G, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 52 }}>M</span>
          <span style={{ position: 'absolute', bottom: 4, right: 4, width: 26, height: 26, borderRadius: '50%', background: G, border: '3px solid #fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={13} color="#fff" /></span>
        </div>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 800 }}>Monica R</h1>
          <div style={{ marginTop: 6, fontWeight: 700, letterSpacing: .4 }}>WEB DEVELOPER · Software Development</div>
        </div>
      </div>
      <div className="grid g-2-1" style={{ gap: 24 }}>
        <div>
          <h2 className="sd-h" style={{ fontSize: 22, marginBottom: 16 }}>Personal Information</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {INFO.map(([l, v, ic]) => (
              <div key={l} className="panel"><div className="panel-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div><div className="cell-sub" style={{ fontWeight: 700, letterSpacing: .4 }}>{l.toUpperCase()}</div><div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>{v}</div></div>
                <Icon name={ic} size={18} color="var(--faint)" />
              </div></div>
            ))}
            <div className="panel" style={{ gridColumn: 'span 2' }}><div className="panel-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div><div className="cell-sub" style={{ fontWeight: 700, letterSpacing: .4 }}>DEPARTMENT</div><div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>Software Development</div></div>
              <Icon name="org" size={18} color="var(--faint)" />
            </div></div>
          </div>
        </div>
        <div>
          <h2 className="sd-h" style={{ fontSize: 22, marginBottom: 16 }}>Assigned Assets</h2>
          <div className="panel"><div className="panel-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--line)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="id" size={20} /></span>
              <span className="tag" style={{ background: '#e7f6ea', color: '#15803d' }}>ASSIGNED</span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>ID Card</div>
            <div className="page-sub" style={{ marginTop: 4 }}>Serial: ID021</div>
            <div style={{ borderTop: '1px solid var(--line)', margin: '14px 0 10px' }} />
            <div className="page-sub">Issued: 08-09-2026</div>
          </div></div>
        </div>
      </div>
    </>
  )
}

/* ---------------- RAISE COMPLAINT ---------------- */
export function ErmComplaint() {
  const [pri, setPri] = useState('Medium')
  const [desc, setDesc] = useState('')
  const PRI = [['Low', '#4caa17'], ['Medium', '#eab308'], ['High', '#f97316'], ['Critical', '#ef4444']]
  return (
    <div className="panel" style={{ maxWidth: 820, margin: '0 auto' }}><div className="panel-body" style={{ padding: 30 }}>
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>We're listening.</h1>
      <p className="page-sub" style={{ margin: '8px 0 26px', fontSize: 15 }}>Your feedback helps us create a better workplace for everyone. Please provide the details below.</p>
      <Lbl>Subject</Lbl><input placeholder="e.g. Broken AC in Floor 3" style={{ ...inp, marginBottom: 22 }} />
      <Lbl>Priority Level</Lbl>
      <div style={{ display: 'flex', gap: 12, marginBottom: 22, flexWrap: 'wrap' }}>
        {PRI.map(([l, c]) => <button key={l} onClick={() => setPri(l)} style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid ' + (pri === l ? c : 'var(--line)'), background: pri === l ? c + '14' : 'var(--card)', borderRadius: 999, padding: '9px 18px', fontWeight: 600 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />{l}</button>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}><Lbl>Detailed Description</Lbl><span className="cell-sub">{desc.length} / 500</span></div>
      <textarea rows={6} maxLength={500} value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the issue in detail…" style={{ marginBottom: 22 }} />
      <button className="btn pri" onClick={() => toast('Complaint submitted')} style={{ width: '100%', height: 50, background: 'var(--acc)' }}>Submit Complaint <Icon name="send" size={15} color="#fff" /></button>
    </div></div>
  )
}
