import { getUser, roleLabel } from '../lib/auth.js'
import Icon from '../lib/icons.jsx'
import { useNavigate } from 'react-router-dom'
import { Panel, Table, Avatar, Tag } from '../lib/ui.jsx'
import { dmy, dmyt, inr, todayISO } from '../lib/format.js'
import { getExecRole } from '../lib/role.js'
import { useApi } from '../live/useLive.js'
import { ListState, colorOf } from '../components/ListPage.jsx'
import { X_STATUS, MAT_STATUS, workOf, StatusCell, LastUpdate } from '../lists/execution.jsx'
import ExecutionTeamDashboard from './ExecutionTeamDashboard.jsx'

const CARDS = [
  ['Total Projects', 'total', 'All sites', 'Projects', 'folder', '#6366f1', ''],
  ['Completed Projects', 'completed', 'Delivered', 'Done', 'checkcircle', '#16a34a', 'Completed'],
  ['Projects In Progress', 'inProgress', 'Active', 'On site', 'wrench', '#0d9488', 'Work In Progress'],
]
const link = { background: 'none', border: 0 }
const row = (last) => ({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 18px', borderBottom: last ? 'none' : '1px solid var(--line2)' })

function HeadDashboard() {
  const nav = useNavigate()
  const { data: d, loading, error, reload } = useApi('/execution/dashboard', (r) => r)
  const none = (text) => <ListState loading={loading} error={error} onRetry={reload} text={text} />
  const { handovers = [], todays = [], pending = [], openMaterial = [], sites = [] } = d || {}
  const running = sites.filter((p) => p.status !== 'Completed')
  const site = (id) => nav(`/execution/projects?open=${id}`)
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">Tesco Structures Execution Workspace · Logged in as <b>{getUser()?.name} · {roleLabel(getUser())}</b> · Today {dmy(todayISO())}</div>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 18 }}>
        {CARDS.map(([label, k, sub, note, icon, c, status]) => (
          <div className="statc" key={k} style={{ background: c + '12', borderColor: c + '24', cursor: 'pointer' }} onClick={() => nav(`/execution/projects${status ? `?status=${encodeURIComponent(status)}` : ''}`)}>
            <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
            <div className="statc-v">{d ? d.projects[k] : error ? '—' : '…'}</div>
            <div className="statc-s" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ color: c, fontWeight: 700 }}>{sub}</span><span>{note}</span></div>
          </div>
        ))}
      </div>

      <Panel title={`Handovers from Sales — pending review (${handovers.length})`} right={<button className="link" style={link} onClick={() => nav('/execution/handovers')}>Open Handovers ›</button>}>
        {handovers.length ? <Table cols={['Reference', 'Project', 'Client', 'Value', 'From (Sales)', 'Received', 'Action']} rows={handovers.slice(0, 8).map((h) => [
          <b>{h.ref}</b>, <span className="u-txt"><span className="u-nm" style={{ whiteSpace: 'normal' }}>{h.projectName}</span><span className="cell-sub">{h.location}</span></span>,
          h.clientName, inr(h.value), h.salespersonName ? <Avatar name={h.salespersonName} /> : '—', dmyt(h.createdAt), <button className="btn pri sm" onClick={() => nav(`/execution/handovers?open=${h.ref}`)}>Review ›</button>,
        ])} /> : none('No handovers are waiting for review.')}
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title={`Today's Site Updates${todays.length ? ` (${todays.length})` : ''}`} right={<button className="link" style={link} onClick={() => nav(`/execution/daily-reports?date=${todayISO()}`)}>Open in Daily Reports ›</button>}>
        {todays.length ? <Table cols={['Engineer', 'Site Name', "Today's Work", 'Material Required', 'Status', 'Action']} rows={todays.map((r) => [
          <span className="u-txt"><span className="u-nm">{r.engineerName}</span><span className="cell-sub">{dmyt(r.createdAt).split(', ')[1]}</span></span>, <b>{r.projectName}</b>, <span style={{ whiteSpace: 'normal' }}>{workOf(r)}{r.photos?.length > 0 && <span className="tag t-gray" style={{ marginLeft: 6, whiteSpace: 'nowrap' }}><Icon name="image" size={12} /> {r.photos.length}</span>}</span>,
          r.materialRequired ? <>{r.materialRequired} <Tag text={r.materialStatus} kind={colorOf(MAT_STATUS, r.materialStatus)} /></> : '—', <Tag text={r.status} kind={colorOf(X_STATUS, r.status)} />, <button className="btn sm" onClick={() => nav(`/execution/daily-reports?open=${r.id}`)}><Icon name="eye" size={13} /> View Details</button>,
        ])} /> : <div className="empty" style={{ padding: '34px 0' }}><Icon name="pin" size={28} /><p>No updates submitted yet today.<br /><span className="mut" style={{ fontWeight: 400 }}>Updates appear here as engineers submit them from site.</span></p></div>}
      </Panel>

      <div style={{ height: 18 }} />
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', gap: 18, display: 'grid' }}>
        <Panel title={`Pending Daily Updates (${pending.length})`}>
          {pending.length ? pending.map((p, i) => <div key={p.id} style={row(i === pending.length - 1)}><button className="link" style={link} onClick={() => site(p.id)}>{p.projectName}</button><span style={{ fontWeight: 700, color: 'var(--mut)' }}>{p.engineerName}</span></div>) : none('All active sites have been updated today.')}
        </Panel>
        <Panel title={`Open Material Requirements (${openMaterial.length})`}>
          {openMaterial.length ? openMaterial.map((r, i) => (
            <div key={r.id} style={row(i === openMaterial.length - 1)}>
              <div><button className="link" style={{ ...link, display: 'block' }} onClick={() => nav(`/execution/daily-reports?open=${r.id}`)}>{r.projectName}</button><span className="cell-sub">{r.materialRequired}</span></div>
              <div style={{ textAlign: 'right' }}><Tag text={r.materialStatus} kind={colorOf(MAT_STATUS, r.materialStatus)} /><div className="cell-sub" style={{ marginTop: 4 }}>{r.engineerName} · {dmy(r.date)}</div></div>
            </div>
          )) : none('No pending material requests.')}
        </Panel>
      </div>

      <div style={{ height: 18 }} />
      <Panel title="Latest Status of Every Project" right={<button className="link" style={link} onClick={() => nav('/execution/projects')}>All projects ›</button>}>
        {running.length ? <Table cols={['Project', 'Engineer', 'Status', 'Last Update', 'Due']} rows={running.map((p) => [
          <span className="u-txt"><button className="link" style={{ ...link, padding: 0, textAlign: 'left' }} onClick={() => site(p.id)}>{p.projectName}</button><span className="cell-sub">{p.location}</span></span>, p.engineerName || 'Unassigned',
          <StatusCell p={p} />, <LastUpdate p={p} />, dmy(p.dueDate),
        ])} /> : none('Projects appear here once you accept a handover from Sales.')}
      </Panel>
    </>
  )
}
export default function ExecutionDashboard() { return getExecRole() === 'Execution Team' ? <ExecutionTeamDashboard /> : <HeadDashboard /> }
