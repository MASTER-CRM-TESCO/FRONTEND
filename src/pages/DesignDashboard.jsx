import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Panel, Table, Avatar, Tag, Feed } from '../lib/ui.jsx'
import { getDesignRole } from '../lib/role.js'
import { useApi } from '../live/useLive.js'
import { ListState, Cell } from '../components/ListPage.jsx'
import { timeAgo, dmyt, toISO } from '../lib/format.js'
import { statusTag, isActive, isBack, unassigned, assignDialog, assignTo, setDueDate, designerOptions, headActions, TaskDrawer } from '../lists/design.jsx'
import DesignTeamDashboard from './DesignTeamDashboard.jsx'

/* [label, value, sub (colored), note (muted), icon, tint] */
const cards = (n) => [
  ['New Design Requests', n.newRequests, 'Awaiting triage', 'From sales team', 'inbox', '#6366f1'],
  ['Pending Assignment', n.pendingAssign, 'Allocating', 'Needs designer', 'userx', '#f59e0b'],
  ['Active Projects', n.active, 'Active drawing', 'In production', 'clock', '#2563eb'],
  ['Pending Review', n.waitingReview, 'Needs approval', 'Drawing submittals', 'alert', '#7c3aed'],
  ['Client Revisions', n.revision, 'Active cycles', 'Review adjustments', 'doc', '#ef4444'],
  ['Overdue Tasks', n.overdue, 'Overdue SLA', 'Requires attention', 'xcircle', '#ef4444'],
  ['Completed This Week', n.completedThisWeek, 'This week', 'Ready for site', 'checkcircle', '#16a34a'],
]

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

const RANK = { Urgent: 0, High: 1, Medium: 2, Normal: 3, Low: 4 }
const EVENT = [[/assign/i, 'userx'], [/created/i, 'inbox'], [/edit/i, 'doc'], [/approved/i, 'check']]

function HeadDashboard() {
  const nav = useNavigate()
  const [openId, setOpenId] = useState(null)
  const [tab, setTab] = useState()
  const [team, setTeam] = useState([])
  useEffect(() => { designerOptions().then(setTeam, () => {}) }, [])
  const setOpen = (id, t) => { setTab(t); setOpenId(id) }
  const figures = useApi('/design/dashboard', (r) => r.requests).data
  const { data, loading, error, reload } = useApi('/design/requests')
  const all = data || []
  const state = <ListState loading={loading} error={error} onRetry={reload} text="No design requests yet." />
  const review = all.filter((r) => r.status === 'Waiting Review'), waiting = all.filter((r) => unassigned(r) && r.status === 'New')
  const open = all.filter((r) => isActive(r) || isBack(r) || r.status === 'Waiting Review' || r.status === 'New').sort((a, b) => (RANK[a.priority] ?? 2) - (RANK[b.priority] ?? 2)).slice(0, 12)
  const events = all.flatMap((r) => (r.history || []).map((h) => ({ ...h, r }))).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 8)
  const shown = all.find((r) => r.id === openId)
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">Design Head · Tesco Structures — drawings, assignments and approvals</div>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 18 }}>
        {figures ? cards(figures).map((d) => <Stat d={d} key={d[0]} />) : <div className="panel" style={{ gridColumn: '1 / -1' }}>{state}</div>}
      </div>

      <Panel title="Request & Assign Task">
        {review.length + waiting.length ? <Table cols={['Request', 'Project Type', 'Requested By', 'Assigned', 'Due', 'Status', 'Action']} rows={[...review, ...waiting].slice(0, 8).map((r) => {
          const s = statusTag(r)
          return [<span key="o" className="u-txt"><button className="link" style={{ textAlign: 'left' }} onClick={() => setOpen(r.id)}>{r.id} · {r.projectName}</button><span className="cell-sub">{r.clientName}</span></span>, r.projectType || '—', r.requestedBy || '—',
            <select key="d" aria-label={`Designer for ${r.id}`} className="tag-sel t-gray" value={r.assignedDesigner || 'Unassigned'} onChange={(e) => assignTo(r, e.target.value)}>
              {[...(unassigned(r) ? [['Unassigned', 'Unassigned']] : []), ...(unassigned(r) || team.some((t) => t[0] === r.assignedDesigner) ? [] : [[r.assignedDesigner, r.assignedDesigner]]), ...team].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>,
            <Cell key="u" v={{ date: r.dueDate, save: (d) => setDueDate(r, d) }} />, <Tag key="t" text={s.tag} kind={s.k} />,
            <div key="a" style={{ display: 'flex', gap: 8 }}>{r.status === 'Waiting Review'
              ? headActions(r).filter(Boolean).map((a) => <button key={a.label} className={`btn sm ${a.kind || ''}`} onClick={() => a.run()}>{a.label}</button>)
              : <button className="btn pri sm" onClick={() => assignDialog(r)}>Assign</button>}</div>]
        })} /> : data ? <div className="empty" style={{ padding: '34px 0' }}><Icon name="inbox" size={28} /><p>No drawing submittals waiting approval.</p></div> : state}
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title="Priority Design Tasks & Submittals" right={<button className="btn" onClick={() => nav('/design/design-requests')}>View All Requests</button>}>
        {open.length ? <Table cols={['Request ID', 'Project / Client', 'Project Type', 'Lead ID', 'Design Type', 'Assigned by', 'Assigned Designer', 'Due Date', 'Status', 'Actions']} rows={open.map((r) => {
          const s = statusTag(r)
          return [<button key="o" className="link" onClick={() => setOpen(r.id)}>{r.id}</button>, <Avatar key="a" name={r.clientName || r.projectName || r.id} sub={r.projectName} />, r.projectType || '—', r.leadId || '—', r.designType || '—', r.requestedBy || '—',
            unassigned(r) ? <button key="g" className="btn sm" title="Assign Designer" onClick={() => assignDialog(r)}>Assign</button> : r.assignedDesigner, <Cell key="u" v={{ date: toISO(r.dueDate), save: (d) => setDueDate(r, d) }} />, <Tag key="t" text={s.tag} kind={s.k} />,
            <span key="x" className="act-icons"><button className="act-ic" title="View Details" onClick={() => setOpen(r.id)}><Icon name="eye" size={15} /></button><button className="act-ic" title="Comments" onClick={() => setOpen(r.id, 'Comments')}><Icon name="chat" size={15} /></button></span>]
        })} /> : state}
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title="Recent Department Activity">
        {events.length ? <Feed color="#7c3aed" rows={events.map((h) => ({ icon: (EVENT.find(([re]) => re.test(h.title)) || [0, 'activity'])[1], title: `${h.by || 'System'}: ${h.title} · ${h.r.id}`, sub: `${h.desc ? `${h.desc} · ` : ''}${dmyt(h.at)}`, time: timeAgo(h.at) }))} /> : <ListState loading={loading} text="No activity yet." />}
      </Panel>
      {shown && <TaskDrawer key={`${shown.id}${tab}`} r={shown} head tab={tab} onClose={() => setOpen(null)} />}
    </>
  )
}

export default function DesignDashboard() {
  return getDesignRole() === 'Design Team' ? <DesignTeamDashboard /> : <HeadDashboard />
}
