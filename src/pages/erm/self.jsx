// The employee's own day, attendance, notifications and profile.
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { getUser, firstName, refreshUser } from '../../lib/auth.js'
import { confirmDialog, formDialog } from '../../lib/dialog.jsx'
import { toast } from '../../lib/toast.jsx'
import { useApi } from '../../live/useLive.js'
import { useInbox } from '../../lib/inbox.js'
import { openFile, fileUrl } from '../../lib/files.js'
import { whereAmI, setOnDuty } from '../../lib/location.js'
import { clock, hhmm, dmy, todayISO, monthName, words } from '../../lib/format.js'
import { monthNow, shiftMonth, monthGrid, DAY } from '../hrms/kit.jsx'
import { Empty, MonthYear, HistHead, Tag } from './kit.jsx'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening' }

/* ============================ DASHBOARD ============================ */
export function ErmDashboard() {
  const nav = useNavigate()
  const [time, setTime] = useState(new Date()), [busy, setBusy] = useState('')
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])
  const day = useApi('/erm/attendance/today', (r) => ({ row: r.data })), row = day.data?.row, news = useApi('/erm/announcements'), items = (news.data || []).slice(0, 5)
  const on = !!(row?.checkIn && !row.checkOut)
  useEffect(() => { if (day.data) setOnDuty(on) }, [on, day.data])
  const worked = row?.checkOut ? row.workedHours : on ? (time - new Date(row.checkIn)) / 36e5 : 0
  const mark = async (kind) => {
    if (kind === 'check-out' && !(await confirmDialog({ title: 'Check out now?', message: `You have worked ${hhmm(worked)} hours. You cannot check in again today.`, confirmLabel: 'Check Out' }))) return
    setBusy('Getting your location…')
    const at = await whereAmI()
    setBusy('Saving…')
    const r = await act(() => api.post(`/erm/attendance/${kind}`, at || {}), kind === 'check-in' ? 'Checked in' : 'Checked out')
    setBusy('')
    if (r && !at) toast('Saved without a location, because this browser did not share one.', 'info')
  }
  return (
    <div className="mobile-dashboard-container">
      <div className="mobile-header-bg"><div className="mobile-greeting"><h1>Hey {firstName(getUser())} 👋</h1><p>{greeting()}! Here's your day at a glance 👊</p></div></div>
      <div className="attendance-overlap-card card">
        <div className="shift-pill-wrapper"><span className="shift-pill">GENERAL SHIFT</span></div>
        <div className="time-action-row">
          <div className="live-clock">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
          {row?.checkOut ? <Tag s={row.status} text={DAY[row.status]} /> : <button className={on ? 'btn-checkout' : 'btn-checkin'} disabled={!!busy || !day.data} onClick={() => mark(on ? 'check-out' : 'check-in')}>{busy || (on ? 'Check Out' : 'Check In')}</button>}
        </div>
        {day.error && !day.data && <Empty res={day} />}
        <div className="attendance-metrics">
          <div className="metric-item"><Icon name="checkcircle" size={24} className="metric-icon color-green" color="#4caa17" /><span className="metric-time">{clock(row?.checkIn)}</span><span className="metric-label color-green">Check In</span></div>
          <div className="metric-item"><Icon name="checkcircle" size={24} className="metric-icon color-blue" color="#3B82F6" /><span className="metric-time">{clock(row?.checkOut)}</span><span className="metric-label color-blue">Check Out</span></div>
          <div className="metric-item"><Icon name="clock" size={24} className="metric-icon color-purple" color="#8B5CF6" /><span className="metric-time">{hhmm(worked)}</span><span className="metric-label color-purple">Working HR's</span></div>
        </div>
        <p style={{ fontSize: 12, color: '#64748b', textAlign: 'center', margin: '12px 0 0' }}>{on ? 'If you allowed it, your location is recorded while Master CRM is open, until you check out.' : 'Your browser may ask to share your location when you check in and out.'}</p>
      </div>
      <div className="mobile-announcements">
        <div className="section-header"><div className="header-title"><h2>Announcements</h2><Icon name="bell" size={18} /></div>{items.length > 0 && <button className="view-all-btn" onClick={() => nav('/erm/notifications?tab=announcements')}>View All</button>}</div>
        <p className="section-subtitle">Latest company updates and important notices</p>
        <div className="announcement-cards">
          {items.map((a) => <div className="a-card" key={a._id}><h3>{a.title}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{a.description}</p><div className="a-card-footer"><span>{dmy(a.at)} · {a.postedBy}</span></div></div>)}
          {!items.length && <Empty res={news} className="a-card">No announcements yet.</Empty>}
        </div>
      </div>
    </div>
  )
}

/* ============================ ATTENDANCE ============================ */
const DOT = { present: '#4CAA17', absent: '#EF4444', permission: '#FACC15', late: '#F97316', halfday: '#8B5CF6', leave: '#EF4444', holiday: '#94a3b8' }
const LegendItem = ({ color, label }) => <div className="legend-item" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} /><span style={{ fontSize: 13, color: '#334155', fontWeight: 500 }}>{label}</span></div>
const LEGEND = [['present', 'absent', 'permission'], ['late', 'halfday', 'holiday']]
const daysAgo = (d) => Math.round((new Date(`${todayISO()}T00:00:00`) - new Date(`${d}T00:00:00`)) / 864e5)
function requestFor(date) {
  const ago = daysAgo(date)
  if (ago > 2) { toast(`Request window closed for this date (${ago} days ago). Requests can only be filed within 2 days of the attendance date.`, 'error'); return }
  formDialog({
    title: 'Request Regularization', submitLabel: 'Submit Request', width: 520, message: `For ${dmy(date)}. Your manager reviews it first, then HR.`, values: { requestType: 'regularize' },
    fields: [{ k: 'requestType', label: 'What needs correcting?', type: 'select', required: true, wide: true, options: [['regularize', 'Mark me present'], ['late-justification', 'Reason for being late'], ['missing-checkout', 'I forgot to check out'], ['other', 'Something else']] }, { k: 'expectedCheckIn', label: 'Actual check-in', type: 'time' }, { k: 'expectedCheckOut', label: 'Actual check-out', type: 'time' }, { k: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true, check: (v) => (v.length > 500 ? 'At most 500 characters' : '') }],
    onSubmit: async (v) => { await api.post('/erm/attendance-requests', { ...v, date }); saved('Request sent to your manager') },
  })
}
export function ErmAttendance() {
  const [m, setM] = useState(monthNow()), [sel, setSel] = useState('')
  const res = useApi(`/erm/attendance?month=${m.month}&year=${m.year}`), asked = useApi('/erm/attendance-requests').data || []
  const d = res.data, s = d?.summary, marks = d?.marks || {}, grid = monthGrid(m), first = (new Date(m.year, m.month - 1, 1).getDay() + 6) % 7
  const cells = [...Array(first).fill(null), ...grid.filter(Boolean)]
  // Days with an entry, and the absences HR can still correct.
  const days = Object.keys(marks).filter((x) => marks[x] !== 'holiday').sort().reverse().filter((x) => !sel || x === sel).map((date) => ({ date, status: marks[date], ...(d.rows.find((r) => r.date === date) || {}) }))
  const two = (n) => String(n ?? 0).padStart(2, '0')
  const change = (x) => { setM(x); setSel('') }
  return (
    <div className="attendance-dashboard"><div className="dashboard-layout">
      <div className="dashboard-left">
        <div className="calendar-card card">
          <div className="calendar-header"><h2>{monthName(m.month, m.year)}</h2><div className="calendar-nav">
            <button className="icon-btn-minimal" aria-label="Previous month" onClick={() => change(shiftMonth(m, -1))}><Icon name="chev" size={20} style={{ transform: 'rotate(180deg)' }} /></button>
            <button className="icon-btn-minimal" aria-label="Next month" onClick={() => change(shiftMonth(m, 1))}><Icon name="chev" size={20} /></button>
          </div></div>
          <div className="calendar-grid mt-6">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => <div key={x} className="weekday">{x}</div>)}
            {cells.map((c, i) => (c == null ? <div key={i} className="calendar-cell empty" /> : <div key={i} className="calendar-cell" role="button" title={DAY[marks[c]] || undefined} onClick={() => setSel(sel === c ? '' : c)} style={sel === c ? { outline: '2px solid #4CAA17', borderRadius: 10 } : undefined}><span className="date-num">{+c.slice(8)}</span>{marks[c] && <div className="status-dots"><div className="s-dot" style={{ backgroundColor: DOT[marks[c]] }} /></div>}</div>))}
          </div>
          <div className="calendar-legend-container mt-6">{LEGEND.map((l, i) => <div key={i} className="legend-row" style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: i * 10 }}>{l.map((k) => <LegendItem key={k} color={DOT[k]} label={DAY[k]} />)}</div>)}</div>
        </div>
      </div>
      <div className="dashboard-right">
        <HistHead title="Attendance"><MonthYear value={m} onChange={change} /></HistHead>
        <div className="analytics-grid">
          {[['PRESENT', s && s.present + s.late, 'present'], ['ABSENTS', s?.absent, 'absent'], ['LATE IN', s?.late, 'late'], ['PERMISSIONS', s?.permission, 'permissions']].map(([l, v, c]) => <div key={l} className={`stat-card bg-${c} text-white shadow-${c}`}><div className="s-card-title">{l}</div><div className="s-card-value">{two(v)}</div></div>)}
        </div>
        {s && s.holiday > 0 && <p style={{ fontSize: 12, color: '#64748b', margin: '10px 0 0' }}>Present includes {s.holiday} Sundays and holidays. {hhmm(s.workedHours)} hours worked this month.</p>}
        <HistHead title={sel ? `History, ${dmy(sel)}` : 'History'}>{sel && <button className="link" onClick={() => setSel('')}>Show all days</button>}</HistHead>
        <div className="history-cards-container">
          {days.map((h) => {
            const req = asked.find((r) => r.date === h.date)
            return (
              <div className="history-detail-card card" key={h.date}>
                <div className="h-card-header mb-4"><span className="h-date">{dmy(h.date)}</span><span className={`h-badge badge-${h.status}`}>{DAY[h.status]}</span></div>
                <div className="h-card-metrics mb-4">{[[clock(h.checkIn), 'Check In'], [clock(h.checkOut), 'Check Out'], [hhmm(h.workedHours), "Working HR's"]].map(([v, l]) => <div className="h-metric" key={l}><div className="h-metric-val text-green">{v}</div><div className="h-metric-lbl">{l}</div></div>)}</div>
                {req ? <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 600, color: '#64748b' }}>Request {words(req.status).toLowerCase()}{req.status === 'pending' && req.managerStatus === 'Approved' ? ', waiting for HR' : ''}{req.hrComment || req.managerComment ? `: “${req.hrComment || req.managerComment}”` : ''}</div>
                  : <button className="btn-request" type="button" style={daysAgo(h.date) > 2 ? { background: '#cbd5e1' } : undefined} onClick={() => requestFor(h.date)}>Request</button>}
              </div>
            )
          })}
          {!days.length && <Empty res={res}>{sel ? `Nothing recorded on ${dmy(sel)}.` : `No attendance for ${monthName(m.month, m.year)}.`}</Empty>}
        </div>
      </div>
    </div></div>
  )
}

/* ============================ NOTIFICATIONS ============================ */
const KIND_ICON = { leave: 'sun', allowance: 'receipt', payslip: 'wallet', attendance: 'calcheck', complaint: 'flag', announcement: 'bell', asset: 'cube' }
export function ErmNotifications() {
  const nav = useNavigate(), [params, setParams] = useSearchParams(), tab = ['notifications', 'announcements'].includes(params.get('tab')) ? params.get('tab') : 'all'
  const box = useInbox('erm'), news = useApi('/erm/announcements')
  const open = async (n) => { await box.markOne(n); if (n.link && !n.link.startsWith('/erm/notifications')) nav(n.link); else if (n.link) setParams({ tab: 'announcements' }) }
  const notes = tab === 'announcements' ? [] : box.items.filter((n) => tab === 'notifications' || n.type !== 'announcement').map((n) => ({ key: n.id, title: n.title, text: n.message, date: n.at, when: n.when, type: n.type || 'info', at: n.createdAt, n }))
  const posts = tab === 'notifications' ? [] : (news.data || []).map((a) => ({ key: a._id, title: a.title, text: a.description, date: dmy(a.at), when: `by ${a.postedBy}`, type: 'announcement', at: a.at, files: a.attachments }))
  const list = [...notes, ...posts].sort((a, b) => new Date(b.at) - new Date(a.at))
  return (
    <div className="notif-page-new">
      <div className="notif-top-tabs" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {['all', 'notifications', 'announcements'].map((t) => <button key={t} className={`notif-tab ${tab === t ? 'active' : ''}`} onClick={() => setParams(t === 'all' ? {} : { tab: t }, { replace: true })}>{words(t)}</button>)}
        {box.unread > 0 && <button className="link" style={{ marginLeft: 'auto' }} onClick={box.markAll}>Mark all as read</button>}
      </div>
      <div className="notif-list-container">
        {list.map((x) => (
          <div className={`notif-card-new ${x.n && !x.n.read ? 'unread' : ''}`} key={x.key} role={x.n ? 'button' : undefined} style={{ cursor: x.n ? 'pointer' : 'default' }} onClick={() => x.n && open(x.n)}>
            <div className={`notif-icon-box ${x.type === 'announcement' ? 'bg-info' : 'bg-check'}`}><Icon name={KIND_ICON[x.type] || 'checkcircle'} size={20} color="#15803d" /></div>
            <div className="notif-content">
              <div className="notif-header-row"><div className="notif-title-wrap"><h3 className="notif-title">{x.title}</h3>{x.n && !x.n.read && <span className="notif-unread-dot" />}</div><span className="notif-date">{x.date}</span></div>
              <p className="notif-message" style={{ whiteSpace: 'pre-wrap' }}>{x.text}</p>
              {(x.files || []).map((f) => <button key={f.id} className="link" onClick={() => openFile(f)}>{f.name}</button>)}
              <div className="notif-footer-row"><span className="notif-rel-time">{x.type.toUpperCase()} · {x.when}</span></div>
            </div>
          </div>
        ))}
        {!list.length && <Empty res={tab === 'announcements' ? news : box}>{tab === 'announcements' ? 'No announcements yet.' : 'You have no notifications.'}</Empty>}
      </div>
    </div>
  )
}

/* ============================ PROFILE ============================ */
export function ErmProfile() {
  const res = useApi('/erm/profile'), p = res.data, [photo, setPhoto] = useState('')
  const photoId = p?.photo?.id
  useEffect(() => {
    if (!photoId) { setPhoto(''); return undefined }
    let url = '', live = true
    fileUrl(p.photo).then((u) => { if (live) { url = u; setPhoto(u) } else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [photoId])
  if (!p) return <Empty res={res} />
  const address = ['street', 'city', 'state', 'zipCode', 'country'].map((k) => p.address?.[k]).filter(Boolean).join(', ')
  const edit = () => formDialog({
    title: 'Edit Profile', submitLabel: 'Save Changes', width: 700, module: 'erm', values: { ...p, ...p.address }, message: 'Ask HR to change your department, designation, manager or salary.',
    fields: [{ k: 'firstName', label: 'First Name', required: true }, { k: 'lastName', label: 'Last Name' }, { k: 'email', label: 'Email', type: 'email', required: true, help: 'You sign in with this address.' }, { k: 'phone', label: 'Mobile No', type: 'phone', required: true }, { k: 'dob', label: 'Date of Birth', type: 'date', check: (v) => (v > todayISO() ? 'This date is in the future' : '') }, { k: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other', 'Prefer not to say'] }, { k: 'bloodGroup', label: 'Blood Group', type: 'select', options: ['A+', 'A-', 'A1+', 'A1-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] }, { k: 'street', label: 'Street' }, { k: 'city', label: 'City' }, { k: 'state', label: 'State' }, { k: 'zipCode', label: 'PIN Code' }, { k: 'country', label: 'Country' }, { k: 'photo', label: 'Photo', type: 'file', accept: 'image/*', wide: true }],
    onSubmit: async (v) => {
      const pick = (keys) => Object.fromEntries(keys.map((k) => [k, v[k] || '']))
      await api.patch('/erm/profile', { ...pick(['firstName', 'lastName', 'email', 'phone', 'dob', 'gender', 'bloodGroup']), address: pick(['street', 'city', 'state', 'zipCode', 'country']), photo: v.photo || null })
      await refreshUser(); saved('Profile updated')
    },
  })
  const INFO = [['EMPLOYEE ID', p.employeeId, 'id'], ['MOBILE NO', p.phone, 'phone'], ['EMAIL ID', p.email, 'mail'], ['DATE OF BIRTH', dmy(p.dob), 'cal'], ['GENDER', p.gender, 'users'], ['BLOOD GROUP', p.bloodGroup, 'drop'], ['DESIGNATION', p.designation, 'wallet'], ['MANAGER', p.manager, 'people'], ['JOINING DATE', dmy(p.joiningDate), 'cal'], ['DEPARTMENT', p.department, 'org'], ['ADDRESS', address, 'pin', true]]
  const q = p.policy
  return (
    <div className="profile-page-modern page-enter">
      <div className="profile-banner-card">
        <div className="banner-green-bg" />
        <div className="banner-content">
          <div className="profile-avatar-container">{photo ? <img className="profile-img-real" src={photo} alt={p.name} /> : <div className="profile-avatar-modern">{p.name[0]}</div>}<div className="verified-badge"><Icon name="checkcircle" size={16} color="#fff" /></div></div>
          <div className="profile-identity-modern"><h1>{p.name}</h1><p>{[p.designation.toUpperCase(), p.department].filter(Boolean).join(' · ')}</p></div>
        </div>
      </div>
      <div className="profile-main-grid">
        <div className="profile-left-col">
          <div className="section-header-modern" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>Personal Information</h2>{p.linked && <button className="btn sm" onClick={edit}><Icon name="pencil" size={13} /> Edit</button>}</div>
          {!p.linked && <p style={{ color: '#92400e', fontSize: 13 }}>HR has not added your employee record yet. These details come from your login.</p>}
          <div className="info-cards-grid">{INFO.map(([l, v, ic, wide]) => <div className={`info-card${wide ? ' full-width' : ''}`} key={l}><div className="info-text"><label>{l}</label><p style={{ overflowWrap: 'anywhere' }}>{v || '—'}</p></div><Icon name={ic} size={20} className="info-icon" /></div>)}</div>
          <div className="section-header-modern"><h2>This Month</h2></div>
          <div className="info-cards-grid">{[['LEAVE LEFT', `${q.leaveBalance} of ${q.leaveAllowed}`, 'sun'], ['PERMISSIONS LEFT', `${q.permissionBalance} of ${q.permissionsAllowed}`, 'clock'], ['LATE ARRIVALS', q.lateCount, 'clock'], ['LOSS OF PAY DAYS', q.lopDays, 'wallet']].map(([l, v, ic]) => <div className="info-card" key={l}><div className="info-text"><label>{l}</label><p>{v}</p></div><Icon name={ic} size={20} className="info-icon" /></div>)}</div>
        </div>
        <div className="profile-right-col">
          <div className="section-header-modern"><h2>Assigned Assets</h2></div>
          <div className="assets-list">
            {p.assets.map((a) => <div className="asset-card" key={a._id}><div className="asset-top"><div className="asset-icon-box"><Icon name={a.type === 'ID Card' ? 'id' : 'cube'} size={24} /></div><span className="asset-badge">{a.status.toUpperCase()}</span></div><div className="asset-details"><h3>{a.name}</h3><p>Serial: {a.serial || '—'}</p></div><div className="asset-footer"><span className="issue-date">Issued: {dmy(a.issuedDate)}</span></div></div>)}
            {!p.assets.length && <Empty className="asset-card">Nothing is assigned to you.</Empty>}
          </div>
        </div>
      </div>
    </div>
  )
}
