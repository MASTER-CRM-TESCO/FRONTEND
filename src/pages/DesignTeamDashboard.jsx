import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { roleLabel } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import TaskDates, { useTaskDates } from '../components/TaskDates.jsx'
import { dmy, dmyt } from '../lib/format.js'
import { openFile } from '../lib/files.js'
import { statusTag, PRIORITY, tag, isActive, isBack, isDone, submitDialog, TaskDrawer } from '../lists/design.jsx'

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
  const dates = useTaskDates()
  const [openId, setOpen] = useState(null)
  const { data, loading, error, reload } = useApi('/design/requests')
  const files = useApi('/design/submittals').data || []
  const all = (data || []).filter(dates.ofTask)
  const shown = all.filter((r) => [r.id, r.projectName, r.clientName, r.service].join(' ').toLowerCase().includes(q.trim().toLowerCase())).slice(0, 5)
  const open = (data || []).find((r) => r.id === openId)
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Design Team Dashboard</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>{personIn('design')?.name} · {roleLabel(personIn('design'))}</b></div>
        </div>
      </div>

      <TaskDates dates={dates} />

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
                const p = tag(PRIORITY, r.priority), s = statusTag(r)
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
                        {(isActive(r) || isBack(r)) && <button data-edit className="btn pri sm" onClick={() => submitDialog(r)}><Icon name="upload" size={13} color="#fff" /> Upload</button>}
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
          <button className="link" style={{ background: 'none', border: 0 }} onClick={() => nav('/design/file-manager')}>View All ({files.length}) ›</button>
        </div>
        <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {!files.length && <div style={{ gridColumn: '1 / -1' }}><ListState text="Nothing has been submitted yet." /></div>}
          {files.slice(0, 4).map((s) => (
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
