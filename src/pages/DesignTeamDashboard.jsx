import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUser, roleLabel } from '../lib/auth.js'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import { dmy, dmyt, toISO } from '../lib/format.js'
import { openFile } from '../lib/files.js'
import { D_STATUS, PRIORITY, tag, isActive, isBack, isDone, submitDialog, TaskDrawer } from '../lists/design.jsx'

/* [label, value, sub (colored), note, icon, tint] */
const cards = (l) => [
  ['Assigned Design', l.length, `${l.filter((r) => r.priority === 'Urgent' && !isDone(r)).length} Urgent`, 'Needs drafting', 'inbox', '#6366f1'],
  ['In Progress', l.filter(isActive).length, 'Active draft', 'Drawing on board', 'clock', '#2563eb'],
  ['Waiting Review', l.filter((r) => r.status === 'Waiting Review').length, 'Awaiting Head', 'Submittals sent', 'doc', '#f59e0b'],
  ['Revision Needed', l.filter(isBack).length, 'Needs fix', 'Head feedback', 'alert', '#ef4444'],
  ['Approved Designs', l.filter(isDone).length, 'Fully ready', 'Release to site', 'checkcircle', '#16a34a'],
]
const SUB = { 'Approved by Head': '#15803d', 'Pending Head Review': '#2563eb' }

function Stat({ d }) {
  const [label, val, sub, note, icon, c] = d
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24' }}>
      <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
      <div className="statc-v">{val}</div>
      <div className="statc-s" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ color: c, fontWeight: 700 }}>{sub}</span><span>{note}</span>
      </div>
    </div>
  )
}

export default function DesignTeamDashboard() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [every, setEvery] = useState(false) // all submittals, not only the latest four
  const [openId, setOpen] = useState(null)
  const { data, loading, error, reload } = useApi('/design/requests')
  const files = useApi('/design/submittals').data || []
  const day = (r) => r.assignedDate || toISO(r.createdAt)
  const all = (data || []).filter((r) => (!from || day(r) >= from) && (!to || day(r) <= to))
  const shown = all.filter((r) => [r.id, r.projectName, r.clientName, r.service].join(' ').toLowerCase().includes(q.trim().toLowerCase())).slice(0, 5)
  const open = (data || []).find((r) => r.id === openId)
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Design Team Dashboard</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>{getUser()?.name} · {roleLabel(getUser())}</b></div>
        </div>
      </div>

      {/* filter by date */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span className="statc-i" style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--acc-soft)', color: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="cal" size={20} /></span>
          <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontWeight: 700 }}>Filter Tasks by Date</div><div className="page-sub">Select custom date range or use quick presets</div></div>
          <label className="sd-date mini date-pick"><span className="sd-date-l">Start</span><span className="sd-date-v"><Icon name="cal" size={13} /><input type="date" className="sd-date-inp" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} onClick={e => e.currentTarget.showPicker?.()} /></span></label>
          <label className="sd-date mini date-pick"><span className="sd-date-l">End</span><span className="sd-date-v"><Icon name="cal" size={13} /><input type="date" className="sd-date-inp" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} onClick={e => e.currentTarget.showPicker?.()} /></span></label>
          {(from || to) && <button className="btn sm" onClick={() => { setFrom(''); setTo('') }}><Icon name="x" size={13} /> Clear</button>}
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', marginBottom: 18 }}>
        {cards(all).map((d, i) => <Stat d={d} key={i} />)}
      </div>

      {/* requirements list */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <div><div className="panel-title">Design Requirements List</div><div className="page-sub">Requirements received from Design Head</div></div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="tb-search" style={{ maxWidth: 220 }}><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search tasks…" /></div>
            <button className="link" style={{ background: 'none', border: 0 }} onClick={() => nav('/design/assigned-tasks')}>View All ({all.length}) ›</button>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['REQ ID / Project', 'Service / Scope', 'Priority', 'Due Date', 'Status', 'Actions'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => {
                const p = tag(PRIORITY, r.priority), s = tag(D_STATUS, r.status)
                return (
                  <tr key={r.id}>
                    <td><span className="u-txt"><span className="u-nm">{r.id}</span><span className="cell-sub">{r.projectName}</span></span></td>
                    <td><span className="u-txt"><span className="u-nm">{r.service || r.projectType || '—'}</span><span className="cell-sub">{r.designType}</span></span></td>
                    <td><Tag text={p.tag} kind={p.k} /></td>
                    <td>{dmy(r.dueDate)}</td>
                    <td><Tag text={s.tag} kind={s.k} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn sm" onClick={() => setOpen(r.id)}>Specs</button>
                        {(isActive(r) || isBack(r)) && <button className="btn pri sm" onClick={() => submitDialog(r)}><Icon name="upload" size={13} color="#fff" /> Upload</button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!shown.length && <ListState loading={loading} error={error} onRetry={reload} text={data?.length ? 'No tasks match.' : 'No tasks are assigned to you.'} />}
        </div>
      </div>

      {/* recent submittals */}
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">Recent File Submittals</div>
          <button className="link" style={{ background: 'none', border: 0 }} onClick={() => setEvery(v => !v)}>{every ? 'Show latest' : `View All (${files.length}) ›`}</button>
        </div>
        <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {!files.length && <div style={{ gridColumn: '1 / -1' }}><ListState text="Nothing has been submitted yet." /></div>}
          {(every ? files : files.slice(0, 4)).map((s) => (
            <div key={s.id} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 16, background: 'var(--soft)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><button className="link" style={{ fontWeight: 700, overflowWrap: 'anywhere', textAlign: 'left' }} onClick={() => openFile(s.file)}>{s.file?.name}</button><span className="tag t-gray">{s.version}</span></div>
              <div className="page-sub" style={{ margin: '6px 0' }}>{s.projectName} · {s.category}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
                <span className="mut">Submitted: {dmyt(s.createdAt)}</span><span style={{ color: SUB[s.status] || '#b45309', fontWeight: 700 }}>{s.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {open && <TaskDrawer r={open} onClose={() => setOpen(null)} />}
    </>
  )
}
