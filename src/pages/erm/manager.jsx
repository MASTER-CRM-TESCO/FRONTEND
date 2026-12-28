// Manager Access: the people who report to the signed-in manager, and their requests.
import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { formDialog, confirmDialog } from '../../lib/dialog.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { useApi } from '../../live/useLive.js'
import { dmy, inr, clock, hhmm, timeAgo, fmtRange, words, monthName } from '../../lib/format.js'
import { firstName } from '../../lib/auth.js'
import { ermSession } from '../../lib/ermAuth.js'
import { monthNow, initials, mapLink, useEvery } from '../hrms/kit.jsx'
import TrackMap from '../hrms/TrackMap.jsx'
import { Empty, MonthYear, Tag, CardTop, HistHead } from './kit.jsx'

const grid = (w) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill,minmax(min(${w}px,100%),1fr))`, gap: 16 })
const Avatar = ({ name }) => <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#DFF5D3', color: '#1E5F00', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flex: 'none' }}>{initials(name)}</span>
const STATE = { active: 'Active', idle: 'Location off', offline: 'Offline' }
const SubTabs = ({ tabs, value, onChange }) => <div className="tabs-container" style={{ marginBottom: 16, flexWrap: 'wrap' }}>{tabs.map(([k, l]) => <button key={k} className={`tab-btn ${value === k ? 'active' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>

/* ---- team members ---- */
// `scope` is "direct" for the manager's own team, or the id of a manager under them.
function Team({ scope }) {
  const res = useApi(`/erm/team?scope=${scope}`), [q, setQ] = useState('')
  const rows = (res.data || []).filter((m) => `${m.name} ${m.employeeId} ${m.designation} ${m.department}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <input className="form-control" style={{ maxWidth: 360, marginBottom: 16 }} aria-label="Search team" placeholder="Search your team…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={grid(300)}>
        {rows.map((m) => (
          <div className="card" key={m._id} style={{ padding: 18 }}>
            <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}><Avatar name={m.name} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{m.name}</b><Tag s={m.checkIn && !m.checkOut ? 'active' : 'offline'} text={m.checkIn && !m.checkOut ? 'Checked in' : m.checkOut ? 'Checked out' : 'Not in'} /></div><div style={{ fontSize: 12, color: '#64748b' }}>{m.employeeId} · {m.designation}</div></div></div>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{m.department || '—'}{m.level > 1 && <span style={{ color: '#64748b', fontWeight: 500 }}> · reports to someone in your team</span>}{m.inactive && <span style={{ color: '#b91c1c' }}> · Inactive</span>}</div>
            {m.phone && <a href={`tel:${m.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, fontSize: 13, color: 'inherit' }}><Icon name="phone" size={14} color="#4caa17" />{m.phone}</a>}
            {m.email && <a href={`mailto:${m.email}`} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155', overflowWrap: 'anywhere' }}><Icon name="mail" size={14} color="#3B82F6" />{m.email}</a>}
          </div>
        ))}
      </div>
      {!rows.length && <Empty res={res} className="card">{q ? 'Nobody matches.' : <><h3 style={{ margin: '0 0 6px', color: '#0F172A' }}>No team assigned yet</h3>You don't have any subordinates linked to you in HRMS. HR sets this via the <b>Manager</b> dropdown when creating or editing an employee. Once an employee is assigned to <b>{firstName(ermSession()?.user)}</b>, they will appear here automatically.</>}</Empty>}
    </>
  )
}

/* ---- approvals ---- */
const KINDS = [['leaves', 'Leave & Permission'], ['allowances', 'Allowance'], ['attendance-requests', 'Attendance Request']]
const titleOf = (kind, r) => (kind === 'allowances' ? `${words(r.type)} allowance` : kind === 'attendance-requests' ? 'Attendance request' : r.requestType === 'permission' ? `${r.permissionType} permission` : r.leaveType)
function decide(kind, r, decision) {
  const ok = decision === 'Approved', claim = kind === 'allowances'
  if (ok && claim) {
    const cut = (v) => inr(Math.max(0, r.amount - (Number(v.amount) || 0)))
    formDialog({
      title: 'Approve allowance', submitLabel: 'Confirm', width: 480, values: { amount: String(r.amount ?? '') }, message: `${r.employeeName}, ${titleOf(kind, r)}, ${dmy(r.date)}. Claim amount: ${inr(r.amount)}. HR makes the final decision after you.`,
      fields: [{ k: 'amount', label: `Approved amount (up to ${inr(r.amount)})`, type: 'amount', required: true, wide: true, placeholder: `max ${inr(r.amount)}`, check: (v) => (Number(v) > r.amount ? `Must be between 0 and ${inr(r.amount)}` : '') }, { k: 'cut', label: 'Rejected portion (auto)', type: 'readonly', wide: true, value: cut }, { k: 'comment', label: 'Note to employee (optional)', type: 'textarea', wide: true, placeholder: 'Why this amount was approved or rejected…' }],
      onSubmit: async (v) => { await api.post(`/erm/team/${kind}/${r._id}/decision`, { decision, comment: v.comment || '', approvedAmount: Number(v.amount) }); saved('Approved and sent to HR') },
    })
    return
  }
  formDialog({
    title: `${ok ? 'Approve' : 'Reject'}: ${r.employeeName}`, submitLabel: ok ? 'Approve' : 'Reject', danger: !ok, width: 480, values: {},
    message: `${titleOf(kind, r)}, ${claim ? `${dmy(r.date)}, ${inr(r.amount)}` : fmtRange(r)}. ${ok ? 'HR makes the final decision after you.' : claim ? 'HR sees your decision and closes the claim.' : 'Rejecting is final, HR does not review it.'}`,
    fields: kind === 'leaves' ? [] : [{ k: 'comment', label: 'Note to employee (optional)', type: 'textarea', wide: true }],
    onSubmit: async (v) => { await api.post(`/erm/team/${kind}/${r._id}/decision`, { decision, comment: v.comment || '' }); saved(ok ? 'Approved and sent to HR' : 'Rejected') },
  })
}
const STEPS = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]
function Approvals({ scope }) {
  const [kind, setKind] = useState('leaves'), [only, setOnly] = useState(false), [step, setStep] = useState('pending'), res = useApi(`/erm/team/${kind}?scope=${scope}`), fixes = kind === 'attendance-requests'
  const waiting = (r) => r.status === 'pending' && !r.managerStatus, stepOf = (r) => (waiting(r) ? 'pending' : String(r.status !== 'pending' ? r.status : r.managerStatus).toLowerCase())
  const rows = (res.data || []).filter((r) => (fixes ? stepOf(r) === step : !only || waiting(r))).sort((a, b) => waiting(b) - waiting(a))
  return (
    <>
      <SubTabs tabs={KINDS} value={kind} onChange={setKind} />
      {fixes ? <SubTabs tabs={STEPS} value={step} onChange={setStep} /> : <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 14 }}><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Show only requests waiting for me</label>}
      <div style={grid(340)}>
        {rows.map((r) => (
          <div className="card" key={r._id} style={{ padding: 18 }}>
            <CardTop s={r.managerStatus ? r.managerStatus : r.status}><b>{r.employeeName}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.employeeId}</div></CardTop>
            <div style={{ fontWeight: 700 }}>{titleOf(kind, r)}</div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>{fmtRange(r)}{r.requestType === 'permission' ? `, ${r.startTime} to ${r.endTime}` : r.daysCount ? ` · ${r.isHalfDay ? 'Half day' : `${r.daysCount} ${r.daysCount === 1 ? 'day' : 'days'}`}` : ''}</div>
            {kind === 'allowances' && <div style={{ fontSize: 13.5, marginBottom: 8 }}>{r.fromLocation} → {r.toLocation}{r.distance ? ` · ${r.distance} km` : ''}<div style={{ fontWeight: 800, fontSize: 17 }}>{inr(r.amount)}{r.managerStatus === 'Approved' && r.approvedAmount !== r.amount ? ` (approved ${inr(r.approvedAmount)})` : ''}</div>{r.receiptUrl && <a className="link" href={r.receiptUrl} target="_blank" rel="noreferrer">View bill</a>}</div>}
            {kind === 'attendance-requests' && (r.expectedCheckIn || r.expectedCheckOut) && <div style={{ fontSize: 13, marginBottom: 8 }}>Actual times: {[r.expectedCheckIn, r.expectedCheckOut].filter(Boolean).join(' to ')}</div>}
            <div style={{ borderTop: '1px solid #E7EAF0', paddingTop: 8, fontSize: 13.5 }}><b>Reason:</b> <span style={{ color: '#334155' }}>{r.reason || r.notes || r.purpose || '—'}</span></div>
            {waiting(r)
              ? <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn-submit-green" style={{ background: '#16A34A', color: '#fff', flex: 1, padding: '8px 0', border: 0, borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(kind, r, 'Approved')}>Approve</button>
                <button style={{ background: '#fff', color: '#dc2626', flex: 1, padding: '8px 0', border: '1px solid #fecaca', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(kind, r, 'Rejected')}>Reject</button>
              </div>
              : <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>{r.managerStatusBy ? `Decision by ${r.managerStatusBy}. ` : ''}{r.status === 'pending' ? 'HR will finalise.' : `Final: ${r.status}.`}</div>}
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 8 }}>Submitted {dmy(r.createdAt)}</div>
          </div>
        ))}
      </div>
      {!rows.length && <Empty res={res} className="card">{fixes ? `No ${step} attendance requests from the team.` : only ? 'Nothing is waiting for your approval.' : `No ${kind === 'leaves' ? 'leave or permission' : 'allowance'} requests from the team yet.`}</Empty>}
    </>
  )
}

/* ---- live tracking ---- */
function Tracking({ scope }) {
  const res = useApi(`/erm/team/live?scope=${scope}`), people = res.data?.people || [], pins = people.filter((p) => p.lat != null)
  useEvery(30000, useCallback(() => res.reload(), [res.reload]))
  if (!people.length) return <Empty res={res} className="card">No employees are assigned to you in HRMS yet. HR sets this via the "Manager" dropdown on each employee record.</Empty>
  const missing = people.length - pins.length
  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>{Object.entries(STATE).map(([k, l]) => <Tag key={k} s={k} text={`${people.filter((p) => p.state === k).length} ${l}`} />)}<span style={{ marginLeft: 'auto', fontSize: 12, color: '#64748b' }}>Auto-refreshes every 30s</span><button className="btn sm" onClick={() => res.reload()}><Icon name="refresh" size={13} /> Refresh now</button></div>
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}><TrackMap points={pins} office={res.data.office} height={380} /></div>
      {missing > 0 && missing < people.length && <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 12px' }}>{missing} {missing === 1 ? 'teammate has' : 'teammates have'} no GPS data today (not checked in, or location is off).</p>}
      {!pins.length && <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 12px' }}>None of your team members have an active GPS ping today. They will appear here as soon as they check in.</p>}
      <div style={grid(300)}>{people.map((p) => <div className="card" key={p.employeeId} style={{ padding: 16, display: 'flex', flexDirection: 'row', gap: 12 }}><Avatar name={p.name} /><div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{p.name}</b><Tag s={p.state} text={['Travelling', 'At office'].includes(p.place) ? p.place : STATE[p.state]} /></div><div style={{ fontSize: 12, color: '#64748b' }}>{p.designation || p.employeeId}</div><div style={{ fontSize: 12.5, color: '#64748b' }}>{p.lat != null ? <a className="link" href={mapLink(p)} target="_blank" rel="noreferrer">{p.place}</a> : p.place}{p.at ? ` · ${timeAgo(p.at)}` : ''}</div><div style={{ fontSize: 12.5, color: '#64748b' }}>In {clock(p.checkIn)} · Out {clock(p.checkOut)}</div></div></div>)}</div>
    </>
  )
}

/* ---- monthly report ---- */
const COLS = [['present', 'Present'], ['late', 'Late'], ['permission', 'Permission'], ['absent', 'Absent'], ['halfday', 'Half day'], ['leave', 'On leave']]
function Report({ scope }) {
  const [m, setM] = useState(monthNow()), res = useApi(`/erm/team/summary?month=${m.month}&year=${m.year}&scope=${scope}`), rows = res.data || []
  const cell = { padding: '12px 14px', borderBottom: '1px solid #E7EAF0', textAlign: 'left', fontSize: 13.5, whiteSpace: 'nowrap' }
  return (
    <>
      <HistHead title={`Team attendance, ${monthName(m.month, m.year)}`}><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><MonthYear value={m} onChange={setM} /><button className="btn" disabled={!rows.length} onClick={() => exportCsv(`team-attendance-${m.year}-${m.month}`, ['Emp ID', 'Name', 'Designation', ...COLS.map((c) => c[1]), 'Total hours'], rows.map((r) => [r.employeeId, r.name, r.designation, ...COLS.map(([k]) => r[k]), hhmm(r.workedHours)]))}><Icon name="download" size={14} /> Export</button></div></HistHead>
      <div style={{ ...grid(120), margin: '14px 0' }}>{[['Team size', rows.length], ...COLS.slice(0, 5).map(([k, l]) => [l, rows.reduce((s, r) => s + r[k], 0)]), ['Total hours', rows.reduce((s, r) => s + r.workedHours, 0).toFixed(1)]].map(([l, v]) => <div className="card" key={l} style={{ padding: 14 }}><div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{l}</div><div style={{ fontSize: 20, fontWeight: 800 }}>{v}</div></div>)}</div>
      {rows.length ? <div className="card" style={{ padding: 0, overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Employee', 'Designation', ...COLS.map((c) => c[1]), 'Total hours'].map((h) => <th key={h} style={{ ...cell, color: '#64748b', fontSize: 12 }}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.employeeId}><td style={cell}><b>{r.name}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.employeeId}</div></td><td style={cell}>{r.designation || '—'}</td>{COLS.map(([k]) => <td key={k} style={cell}>{r[k]}</td>)}<td style={cell}>{Number(r.workedHours).toFixed(1)} hrs</td></tr>)}</tbody></table></div> : <Empty res={res} className="card">No employees are assigned to you.</Empty>}
    </>
  )
}

/* ---- announcements to the team ---- */
function Announce({ scope, managers }) {
  const res = useApi(`/erm/team/announcements?scope=${scope}`)
  const add = () => formDialog({
    title: 'Post Team Announcement', submitLabel: 'Post Now', width: 540, values: { category: 'General', audience: scope },
    fields: [{ k: 'title', label: 'Title', required: true, wide: true, placeholder: 'e.g. Team meeting moved to Friday', check: (v) => (v.length > 200 ? 'At most 200 characters' : '') }, { k: 'category', label: 'Category', type: 'select', required: true, options: ['General', 'Event', 'Policy', 'Holiday'] }, ...(managers.length ? [{ k: 'audience', label: 'Audience', type: 'select', required: true, options: [['direct', 'My team only'], ...managers.map((x) => [x._id, `${x.name}'s team (${x.teamCount})`]), ['all', 'Everyone under me (my whole organisation)']] }] : []), { k: 'description', label: 'Message', type: 'textarea', required: true, wide: true, placeholder: 'Share the details with your team…', help: 'Up to 800 characters. It goes only to the people chosen here, not to the whole company.', check: (v) => (v.length > 800 ? `${v.length} of 800 characters` : '') }],
    onSubmit: async (v) => { const r = await api.post('/erm/team/announcements', v), n = r.data.audience; saved(`Announcement sent to ${n} team ${n === 1 ? 'member' : 'members'}`) },
  })
  const remove = async (a) => { if (await confirmDialog({ title: `Delete "${a.title}"?`, message: 'Your team will no longer see it. This cannot be undone.', confirmLabel: 'Delete', danger: true })) act(() => api.del(`/erm/team/announcements/${a._id}`), 'Announcement deleted') }
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}><div><h2 style={{ margin: 0, fontSize: 18 }}>Team Announcements</h2><p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>Posts here go ONLY to your assigned team, not to the company-wide feed.</p></div><button className="btn pri" onClick={add}><Icon name="plus" size={14} color="#fff" /> Post Team Announcement</button></div>
      {(res.data || []).map((a) => <div className="card" key={a._id} style={{ padding: 18, marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><b>{a.title}</b><button className="link" style={{ color: '#dc2626' }} onClick={() => remove(a)}>Delete</button></div><div style={{ fontSize: 12.5, color: '#64748b', margin: '3px 0 8px' }}>{a.category.toUpperCase()} · TEAM ONLY · {dmy(a.publishDate || a.createdAt)} · Reached {a.audience} {a.audience === 1 ? 'person' : 'people'}</div><p style={{ margin: 0, fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{a.description}</p></div>)}
      {!res.data?.length && <Empty res={res} className="card">You haven't posted any team announcements yet. Click "Post Team Announcement" to send the first one.</Empty>}
    </>
  )
}

const TABS = [['team', 'Team Members', Team], ['approvals', 'Approvals', Approvals], ['tracking', 'Live Tracking', Tracking], ['reports', 'Team Attendance Report', Report], ['announcements', 'Announcement', Announce]]
export function ErmManagerAccess() {
  const [params, setParams] = useSearchParams(), [tab, , View] = TABS.find((t) => t[0] === params.get('tab')) || TABS[0]
  const managers = useApi('/erm/team/managers').data || [], [scope, setScope] = useState('direct'), at = managers.find((x) => x._id === scope)
  const chip = (on) => ({ padding: '5px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: `1px solid ${on ? '#4CAF50' : '#CBD5E1'}`, background: on ? '#4CAF50' : '#fff', color: on ? '#fff' : '#334155' })
  return (
    <div className="manager-access-page">
      {managers.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '10px 16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Viewing</span>
          <button style={chip(!at)} onClick={() => setScope('direct')}>My team</button>
          {managers.map((x) => <button key={x._id} style={chip(x === at)} onClick={() => setScope(x._id)}>{x.name} ({x.teamCount})</button>)}
        </div>
      )}
      {at && <p style={{ fontSize: 12.5, color: '#475569', margin: '10px 0 0' }}>Showing <b>{at.name}</b>'s team. Actions you take here are recorded under your name.</p>}
      <div className="manager-top-nav"><div className="manager-tabs" style={{ display: 'flex', gap: 28, borderBottom: '1px solid #E7EAF0', flexWrap: 'wrap' }}>
        {TABS.map(([k, l]) => <button key={k} className={`manager-tab ${tab === k ? 'active' : ''}`} onClick={() => setParams({ tab: k }, { replace: true })} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, color: tab === k ? '#4caa17' : '#64748b', borderBottom: `2px solid ${tab === k ? '#4caa17' : 'transparent'}`, marginBottom: -1, cursor: 'pointer' }}>{l}</button>)}
      </div></div>
      <div className="manager-content" style={{ marginTop: 20 }}><View key={scope} scope={scope} managers={managers} /></div>
    </div>
  )
}
