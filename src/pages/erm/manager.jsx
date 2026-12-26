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
import { TrackMap, monthNow, initials, mapLink, useEvery } from '../hrms/kit.jsx'
import { Empty, MonthYear, Tag, CardTop, HistHead } from './kit.jsx'

const grid = (w) => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill,minmax(min(${w}px,100%),1fr))`, gap: 16 })
const Avatar = ({ name }) => <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#DFF5D3', color: '#1E5F00', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flex: 'none' }}>{initials(name)}</span>
const STATE = { active: 'Active', idle: 'Location off', offline: 'Offline' }
const SubTabs = ({ tabs, value, onChange }) => <div className="tabs-container" style={{ marginBottom: 16, flexWrap: 'wrap' }}>{tabs.map(([k, l]) => <button key={k} className={`tab-btn ${value === k ? 'active' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>

/* ---- team members ---- */
function Team() {
  const res = useApi('/erm/team'), [q, setQ] = useState('')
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
      {!rows.length && <Empty res={res} className="card">{q ? 'Nobody matches.' : 'No employees are assigned to you in ERM yet.'}</Empty>}
    </>
  )
}

/* ---- approvals ---- */
const KINDS = [['leaves', 'Leave & Permission'], ['allowances', 'Allowance'], ['attendance-requests', 'Attendance Request']]
const titleOf = (kind, r) => (kind === 'allowances' ? `${words(r.type)} allowance` : kind === 'attendance-requests' ? 'Attendance request' : r.requestType === 'permission' ? `${r.permissionType} permission` : r.leaveType)
function decide(kind, r, decision) {
  const ok = decision === 'Approved', claim = kind === 'allowances'
  formDialog({
    title: `${ok ? 'Approve' : 'Reject'}: ${r.employeeName}`, submitLabel: ok ? 'Approve' : 'Reject', danger: !ok, width: 480, values: { amount: String(r.amount ?? '') },
    message: `${titleOf(kind, r)}, ${claim ? `${dmy(r.date)}, ${inr(r.amount)}` : fmtRange(r)}. ${ok ? 'HR makes the final decision after you.' : claim ? 'HR sees your decision and closes the claim.' : 'Rejecting is final, HR does not review it.'}`,
    fields: [...(ok && claim ? [{ k: 'amount', label: 'Approved amount (₹)', type: 'amount', required: true, wide: true, check: (v) => (Number(v) > r.amount ? `At most ${inr(r.amount)}` : '') }] : []), ...(kind === 'leaves' ? [] : [{ k: 'comment', label: 'Comment', type: 'textarea', wide: true }])],
    onSubmit: async (v) => { await api.post(`/erm/team/${kind}/${r._id}/decision`, { decision, comment: v.comment || '', ...(ok && claim ? { approvedAmount: Number(v.amount) } : {}) }); saved(ok ? 'Approved and sent to HR' : 'Rejected') },
  })
}
function Approvals() {
  const [kind, setKind] = useState('leaves'), [show, setShow] = useState('waiting'), res = useApi(`/erm/team/${kind}`)
  const waiting = (r) => r.status === 'pending' && !r.managerStatus, rows = (res.data || []).filter((r) => show === 'all' || waiting(r))
  return (
    <>
      <SubTabs tabs={KINDS} value={kind} onChange={setKind} />
      <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 14 }}><input type="checkbox" checked={show === 'all'} onChange={(e) => setShow(e.target.checked ? 'all' : 'waiting')} /> Show requests already decided</label>
      <div style={grid(340)}>
        {rows.map((r) => (
          <div className="card" key={r._id} style={{ padding: 18 }}>
            <CardTop s={r.managerStatus ? r.managerStatus : r.status}><b>{r.employeeName}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.employeeId}</div></CardTop>
            <div style={{ fontWeight: 700 }}>{titleOf(kind, r)}</div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>{fmtRange(r)}{r.requestType === 'permission' ? `, ${r.startTime} to ${r.endTime}` : r.daysCount ? ` · ${r.isHalfDay ? 'Half day' : `${r.daysCount} ${r.daysCount === 1 ? 'day' : 'days'}`}` : ''}</div>
            {kind === 'allowances' && <div style={{ fontSize: 13.5, marginBottom: 8 }}>{r.fromLocation} → {r.toLocation}{r.distance ? ` · ${r.distance} km` : ''}<div style={{ fontWeight: 800, fontSize: 17 }}>{inr(r.amount)}{r.managerStatus === 'Approved' && r.approvedAmount !== r.amount ? ` (approved ${inr(r.approvedAmount)})` : ''}</div>{r.receiptUrl && <a className="link" href={r.receiptUrl} target="_blank" rel="noreferrer">View bill</a>}</div>}
            {kind === 'attendance-requests' && (r.expectedCheckIn || r.expectedCheckOut) && <div style={{ fontSize: 13, marginBottom: 8 }}>Actual times: {[r.expectedCheckIn, r.expectedCheckOut].filter(Boolean).join(' to ')}</div>}
            <div style={{ borderTop: '1px solid #E7EAF0', paddingTop: 8, fontSize: 13.5 }}><b>{kind === 'allowances' ? 'Notes' : 'Reason'}:</b> <span style={{ color: '#334155' }}>{r.reason || r.notes || '—'}</span></div>
            {waiting(r)
              ? <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn-submit-green" style={{ background: '#16A34A', color: '#fff', flex: 1, padding: '8px 0', border: 0, borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(kind, r, 'Approved')}>Approve</button>
                <button style={{ background: '#fff', color: '#dc2626', flex: 1, padding: '8px 0', border: '1px solid #fecaca', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }} onClick={() => decide(kind, r, 'Rejected')}>Reject</button>
              </div>
              : <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>{r.managerStatusBy ? `Decision by ${r.managerStatusBy}. ` : ''}{r.status === 'pending' ? 'HR will finalise.' : `Final: ${r.status}.`}</div>}
          </div>
        ))}
      </div>
      {!rows.length && <Empty res={res} className="card">{show === 'waiting' ? 'Nothing is waiting for your approval.' : 'Your team has not sent any requests of this kind.'}</Empty>}
    </>
  )
}

/* ---- live tracking ---- */
function Tracking() {
  const res = useApi('/erm/team/live'), people = res.data?.people || [], pins = people.filter((p) => p.lat != null)
  useEvery(30000, useCallback(() => res.reload(), [res.reload]))
  if (!people.length) return <Empty res={res} className="card">No employees are assigned to you in ERM yet.</Empty>
  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>{Object.entries(STATE).map(([k, l]) => <Tag key={k} s={k} text={`${people.filter((p) => p.state === k).length} ${l}`} />)}<button className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => res.reload()}><Icon name="refresh" size={13} /> Refresh</button></div>
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}><TrackMap points={pins} office={pins.length ? res.data.office : null} height={380} /></div>
      <div style={grid(300)}>{people.map((p) => <div className="card" key={p.employeeId} style={{ padding: 16, display: 'flex', flexDirection: 'row', gap: 12 }}><Avatar name={p.name} /><div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{p.name}</b><Tag s={p.state} text={STATE[p.state]} /></div><div style={{ fontSize: 12.5, color: '#64748b' }}>{p.lat != null ? <a className="link" href={mapLink(p)} target="_blank" rel="noreferrer">{p.place}</a> : p.place}{p.at ? ` · ${timeAgo(p.at)}` : ''}</div><div style={{ fontSize: 12.5, color: '#64748b' }}>In {clock(p.checkIn)} · Out {clock(p.checkOut)}</div></div></div>)}</div>
    </>
  )
}

/* ---- monthly report ---- */
const COLS = [['present', 'Present'], ['late', 'Late'], ['permission', 'Permission'], ['absent', 'Absent'], ['halfday', 'Half day'], ['leave', 'On leave']]
function Report() {
  const [m, setM] = useState(monthNow()), res = useApi(`/erm/team/summary?month=${m.month}&year=${m.year}`), rows = res.data || []
  const cell = { padding: '12px 14px', borderBottom: '1px solid #E7EAF0', textAlign: 'left', fontSize: 13.5, whiteSpace: 'nowrap' }
  return (
    <>
      <HistHead title={`Team attendance, ${monthName(m.month, m.year)}`}><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><MonthYear value={m} onChange={setM} /><button className="btn" disabled={!rows.length} onClick={() => exportCsv(`team-attendance-${m.year}-${m.month}`, ['Emp ID', 'Name', 'Designation', ...COLS.map((c) => c[1]), 'Total hours'], rows.map((r) => [r.employeeId, r.name, r.designation, ...COLS.map(([k]) => r[k]), hhmm(r.workedHours)]))}><Icon name="download" size={14} /> Export</button></div></HistHead>
      <div style={{ ...grid(120), margin: '14px 0' }}>{[['Team size', rows.length], ...COLS.slice(0, 5).map(([k, l]) => [l, rows.reduce((s, r) => s + r[k], 0)]), ['Total hours', hhmm(rows.reduce((s, r) => s + r.workedHours, 0))]].map(([l, v]) => <div className="card" key={l} style={{ padding: 14 }}><div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{l}</div><div style={{ fontSize: 20, fontWeight: 800 }}>{v}</div></div>)}</div>
      {rows.length ? <div className="card" style={{ padding: 0, overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Employee', ...COLS.map((c) => c[1]), 'Hours'].map((h) => <th key={h} style={{ ...cell, color: '#64748b', fontSize: 12 }}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.employeeId}><td style={cell}><b>{r.name}</b><div style={{ fontSize: 12, color: '#64748b' }}>{r.employeeId}</div></td>{COLS.map(([k]) => <td key={k} style={cell}>{r[k]}</td>)}<td style={cell}>{hhmm(r.workedHours)}</td></tr>)}</tbody></table></div> : <Empty res={res} className="card">No employees are assigned to you.</Empty>}
    </>
  )
}

/* ---- announcements to the team ---- */
function Announce() {
  const res = useApi('/erm/team/announcements'), deeper = (useApi('/erm/team').data || []).some((t) => t.level > 1)
  const add = () => formDialog({
    title: 'New Announcement', submitLabel: 'Post', width: 540, values: { category: 'General', audience: 'direct' },
    fields: [{ k: 'title', label: 'Title', required: true, wide: true }, { k: 'category', label: 'Category', type: 'select', required: true, options: ['General', 'Holiday', 'Policy', 'Event'] }, { k: 'audience', label: 'Audience', type: 'select', required: true, options: [['direct', 'My team only'], ...(deeper ? [['all', 'Everyone under me']] : [])] }, { k: 'description', label: 'Message', type: 'textarea', required: true, wide: true }],
    onSubmit: async (v) => { await api.post('/erm/team/announcements', v); saved('Announcement posted') },
  })
  const remove = async (a) => { if (await confirmDialog({ title: `Delete "${a.title}"?`, message: 'Your team will no longer see it. This cannot be undone.', confirmLabel: 'Delete', danger: true })) act(() => api.del(`/erm/team/announcements/${a._id}`), 'Announcement deleted') }
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}><button className="btn pri" onClick={add}><Icon name="plus" size={14} color="#fff" /> New Announcement</button></div>
      {(res.data || []).map((a) => <div className="card" key={a._id} style={{ padding: 18, marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><b>{a.title}</b><button className="link" style={{ color: '#dc2626' }} onClick={() => remove(a)}>Delete</button></div><div style={{ fontSize: 12.5, color: '#64748b', margin: '3px 0 8px' }}>{a.category} · {dmy(a.publishDate || a.createdAt)} · {a.audience} {a.audience === 1 ? 'person' : 'people'}</div><p style={{ margin: 0, fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{a.description}</p></div>)}
      {!res.data?.length && <Empty res={res} className="card">No announcements yet.</Empty>}
    </>
  )
}

const TABS = [['team', 'Team Members', Team], ['approvals', 'Approvals', Approvals], ['tracking', 'Live Tracking', Tracking], ['reports', 'Team Attendance Report', Report], ['announcements', 'Announcement', Announce]]
export function ErmManagerAccess() {
  const [params, setParams] = useSearchParams(), [tab, , View] = TABS.find((t) => t[0] === params.get('tab')) || TABS[0]
  return (
    <div className="manager-access-page">
      <div className="manager-top-nav"><div className="manager-tabs" style={{ display: 'flex', gap: 28, borderBottom: '1px solid #E7EAF0', flexWrap: 'wrap' }}>
        {TABS.map(([k, l]) => <button key={k} className={`manager-tab ${tab === k ? 'active' : ''}`} onClick={() => setParams({ tab: k }, { replace: true })} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, color: tab === k ? '#4caa17' : '#64748b', borderBottom: `2px solid ${tab === k ? '#4caa17' : 'transparent'}`, marginBottom: -1, cursor: 'pointer' }}>{l}</button>)}
      </div></div>
      <div className="manager-content" style={{ marginTop: 20 }}><View /></div>
    </div>
  )
}
