import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag, avColor } from '../lib/ui.jsx'
import { useApi } from '../live/useLive.js'
import { exportCsv } from '../lib/exportCsv.js'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { confirmDialog, formDialog } from '../lib/dialog.jsx'
import { dmy } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'
import { AVAILABILITY } from '../forms/design.js'
import { statusTag, isActive, isBack, isDone, unassigned, TaskDrawer } from '../lists/design.jsx'

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const tiles = (l) => [
  ['Pending Assignment', l.filter(unassigned).length, ['Allocating', 'Needs designer'], '#f59e0b', 'userx'],
  ['Active Projects', l.filter(isActive).length, ['Active drawing', 'In production'], '#2563eb', 'clock'],
  ['Pending Review', l.filter((r) => r.status === 'Waiting Review').length, ['Needs approval', 'Drawing submittals'], '#7c3aed', 'alert'],
  ['Completed', l.filter(isDone).length, ['Delivered', 'Approved drawings'], '#16a34a', 'checkcircle'],
]
// Everyone who can be given work: Design Team logins plus designers added by hand,
// with their workload counted from the requests.
function roster(accounts, cards, reqs) {
  const names = [...new Set([...accounts.map((u) => u.name), ...cards.map((d) => d.name)])]
  return names.map((name) => {
    const user = accounts.find((u) => u.name === name), card = cards.find((d) => d.name === name) || {}
    const mine = reqs.filter((r) => r.assignedDesigner === name), activeRows = mine.filter((r) => !isDone(r)), doneRows = mine.filter(isDone)
    return {
      name, card: card.name ? card : null, login: !!user, role: card.role || user?.designation || user?.role || 'Designer', exp: card.exp || '—', avail: activeRows.length ? 'Busy' : 'Available',
      active: mine.filter(isActive).length, review: mine.filter((r) => r.status === 'Waiting Review').length, revisions: mine.filter(isBack).length, completed: doneRows.length, activeRows, doneRows,
    }
  })
}
function editDesigner(d) {
  formDialog({
    title: `Edit ${d.name}`, values: { role: d.card?.role || d.role, exp: d.card?.exp, availability: d.card?.availability || 'Full-time' },
    fields: [{ k: 'role', label: 'Role / Title', placeholder: 'PEB Specialist', wide: true }, { k: 'exp', label: 'Experience', placeholder: '5 Years' }, { k: 'availability', label: 'Availability', type: 'select', options: AVAILABILITY }],
    onSubmit: async (v) => { if (d.card) await api.patch(`/design/designers/${encodeURIComponent(d.name)}`, v); else await api.post('/design/designers', { ...v, name: d.name }); saved('Designer updated') },
  })
}

function Profile({ d, onBack, onOpen }) {
  const c = avColor(d.name)
  const metrics = [['Active Assignments', d.active], ['Completed Assignments', d.completed], ['Pending Review', d.review]]
  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn" onClick={onBack}><Icon name="chev" size={14} style={{ transform: 'rotate(180deg)' }} /> Back to Team</button>
          <div className="page-title" style={{ margin: 0 }}>{d.name} – Profile &amp; Metrics</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><button className="btn sm" onClick={() => editDesigner(d)}><Icon name="pencil" size={13} /> Edit</button><Tag text={d.avail} kind={d.avail === 'Available' ? 'green' : 'amber'} /></div>
      </div>

      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <div className="panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', justifyContent: 'center' }}>
          <span style={{ width: 86, height: 86, borderRadius: '50%', background: c, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 30, marginBottom: 16 }}>{initials(d.name)}</span>
          <div style={{ fontSize: 15 }}><b>Role:</b> {d.role}</div>
          <div style={{ fontSize: 15, marginTop: 6 }}><b>Experience:</b> {d.exp}</div>
        </div>
        <div>
          <div className="sec-hd"><Icon name="chart" size={15} /> Performance Analytics</div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
            {metrics.map(([l, v], i) => (
              <div className="statc" key={i} style={{ background: 'var(--soft)' }}>
                <div className="statc-l">{l}</div>
                <div className="statc-v" style={{ marginTop: 8 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sec-hd"><Icon name="clock" size={15} /> Active Assignments</div>
      <div className="panel" style={{ marginBottom: 18 }}>
        {d.activeRows.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Project ID', 'Project Name', 'Type', 'Drawing Task', 'Due Date', 'Status'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>{d.activeRows.map((r) => (
              <tr key={r.id}><td><button className="link" onClick={() => onOpen(r.id)}>{r.id}</button></td><td>{r.projectName}</td><td>{r.projectType || '—'}</td><td>{r.designType || r.service || '—'}</td><td>{dmy(r.dueDate)}</td><td><Tag text={statusTag(r).tag} kind={statusTag(r).k} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="empty" style={{ padding: '30px 0' }}><Icon name="inbox" size={26} /><p>No active assignments.</p></div>}
      </div>

      <div className="sec-hd"><Icon name="checkcircle" size={15} /> Completed Assignments</div>
      <div className="panel">
        {d.doneRows.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Project ID', 'Project Name', 'Type', 'Approved On', 'Status'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>{d.doneRows.map((r) => (
              <tr key={r.id}><td><button className="link" onClick={() => onOpen(r.id)}>{r.id}</button></td><td>{r.projectName}</td><td>{r.projectType || '—'}</td><td>{dmy(r.approvedDate)}</td><td><Tag text={statusTag(r).tag} kind={statusTag(r).k} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="empty" style={{ padding: '30px 0' }}><Icon name="inbox" size={26} /><p>No completed assignments yet.</p></div>}
      </div>
    </>
  )
}

export default function DesignTeam() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [sel, setSel] = useState(params.get('name'))
  const [q, setQ] = useState('')
  const [openId, setOpen] = useState(null)
  const reqs = useApi('/design/requests').data || []
  const cards = useApi('/design/designers').data || []
  const { data, loading, error, reload } = useApi('/team/design')
  const designers = roster((data || []).filter((u) => u.role === 'Design Team' && u.isActive), cards.filter((c) => c.status !== 'Inactive'), reqs)
  const open = reqs.find((r) => r.id === openId)
  const drawer = open && <TaskDrawer r={open} head onClose={() => setOpen(null)} />
  const picked = designers.find((d) => d.name === sel)
  if (picked) return <><Profile d={picked} onBack={() => setSel(null)} onOpen={setOpen} />{drawer}</>

  const shown = designers.filter((d) => `${d.name} ${d.role}`.toLowerCase().includes(q.trim().toLowerCase()))
  async function remove(d) {
    if (await confirmDialog({ title: `Remove ${d.name}?`, message: 'They are taken off the roster. Their finished work is kept.', confirmLabel: 'Remove', danger: true })) act(() => api.del(`/design/designers/${encodeURIComponent(d.name)}`), 'Designer removed')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Design Team</div>
          <div className="page-sub">Designers, workloads and delivery metrics</div>
        </div>
        <div className="ph-actions">
          <button className="btn" onClick={() => exportCsv('design-team', ['Designer', 'Role', 'Current Tasks', 'Pending Review', 'Revisions', 'Completed'], designers.map(d => [d.name, d.role, d.active, d.review, d.revisions, d.completed]))}><Icon name="download" size={14} /> Export</button>
          <button className="btn pri" onClick={() => nav('/design/add-designer')}><Icon name="plus" size={15} color="#fff" /> Add Designer</button>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 18 }}>
        {tiles(reqs).map(([l, v, sub, c, ic], i) => (
          <div className="statc" key={i} style={{ background: c + '12', borderColor: c + '24' }}>
            <div className="statc-top"><span className="statc-l">{l}</span><span className="statc-i" style={{ color: c }}><Icon name={ic} size={18} color={c} /></span></div>
            <div className="statc-v">{v}</div>
            <div className="statc-s" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ color: c, fontWeight: 700 }}>{sub[0]}</span><span>{sub[1]}</span></div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search design team…" /></div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['Designer', 'Role', 'Current Tasks', 'Pending Review', 'Revisions', 'Completed', 'Action'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((d) => (
                <tr key={d.name}>
                  <td><span className="u"><span className="av-sm" style={{ background: avColor(d.name) }}>{initials(d.name)}</span>{d.name}</span></td>
                  <td>{d.role}</td>
                  <td>{d.active} Active</td>
                  <td>{d.review}</td>
                  <td>{d.revisions}</td>
                  <td>{d.completed}</td>
                  <td><button className="link" style={{ background: 'none', border: 0 }} onClick={() => setSel(d.name)}>View</button>{d.card && !d.login && <> · <button className="link" style={{ background: 'none', border: 0 }} onClick={() => remove(d)}>Remove</button></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && <ListState loading={loading} error={error} onRetry={reload} text={designers.length ? 'No designers match your search.' : 'No designers yet. Add one, or create a Design Team login in Team Accounts.'} />}
        </div>
      </div>
      {drawer}
    </>
  )
}
