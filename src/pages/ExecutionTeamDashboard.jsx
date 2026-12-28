import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { firstName } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import { Tag } from '../lib/ui.jsx'
import { dmy, todayISO } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState, colorOf } from '../components/ListPage.jsx'
import { X_STATUS, PRIORITY, mine } from '../lists/execution.jsx'
import { ScheduleCard } from './ExecutionWorkSchedule.jsx'
import { ProjectDetail } from './ExecutionProjects.jsx'

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,340px),1fr))', gap: 16 }

function Site({ p, onOpen, onUpdate }) {
  return (
    <div style={{ border: '1px solid var(--line)', borderLeft: '4px solid var(--acc)', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <button className="link" style={{ background: 'none', border: 0, padding: 0, fontWeight: 800, fontSize: 17, textAlign: 'left' }} onClick={onOpen}>{p.projectName}</button><Tag text={p.priority} kind={colorOf(PRIORITY, p.priority)} />
      </div>
      {p.location && <div className="page-sub"><Icon name="pin" size={13} /> {p.location}</div>}
      <div><Tag text={p.status} kind={colorOf(X_STATUS, p.status)} />{p.overdue && <span style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 600, marginLeft: 8 }}>Overdue · due {dmy(p.dueDate)}</span>}</div>
      {p.instructions && <div style={{ background: '#fdf6e3', color: '#3f3a2a', border: '1px solid #f1e3b6', borderRadius: 10, padding: '12px 14px', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>📌 {p.instructions}</div>}
      {onUpdate && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
          <span style={{ color: p.updatedToday ? '#16a34a' : '#b45309', fontWeight: 600, fontSize: 13 }}><Icon name={p.updatedToday ? 'check' : 'clock'} size={13} /> {p.updatedToday ? 'Updated today' : 'Update pending'}</span>
          <button data-edit className={'btn sm' + (p.updatedToday ? '' : ' pri')} onClick={onUpdate}>{p.updatedToday ? 'Add another' : 'Update'}</button>
        </div>
      )}
    </div>
  )
}

export default function ExecutionTeamDashboard() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload } = useApi('/execution/projects')
  const shared = (useApi('/execution/work-schedules').data || []).filter((s) => mine(s.assignee))
  const reports = (useApi('/execution/daily-reports').data || []).filter((r) => mine(r.engineerName) && r.date === todayISO())
  const open = params.get('open')
  if (open) return <ProjectDetail id={open} back="Back to My Sites" onBack={() => setParams({}, { replace: true })} />

  const own = (data || []).filter((p) => mine(p.engineerName))
  const active = own.filter((p) => p.status !== 'Completed'), done = own.filter((p) => p.status === 'Completed'), tasks = (data || []).filter((p) => !mine(p.engineerName) && p.dailyTasks?.some((t) => mine(t.assignee)))
  const cards = [
    [active.filter((p) => !p.updatedToday).length, 'Pending today', 'clock', '#f59e0b'], [reports.length, 'Updates submitted today', 'checkcircle', '#16a34a'], [active.filter((p) => p.overdue || p.status === 'Delayed').length, 'Delayed', 'alert', '#ef4444'],
  ]
  const show = (p) => setParams({ open: p.id })
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Hi, {firstName(personIn('execution'))}</div>
          <div className="page-sub">{dmy(todayISO())} · {active.length} active site(s)</div>
        </div>
        <div className="ph-actions">
          <button data-edit className="btn pri" onClick={() => nav('/execution/submit-update')}><Icon name="plus" size={15} color="#fff" /> Submit Daily Update</button>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 20 }}>
        {cards.map(([v, label, icon, c]) => (
          <div className="statc" key={label} style={{ background: c + '12', borderColor: c + '24', borderLeft: '4px solid ' + c }}>
            <div className="statc-top"><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
            <div className="statc-v" style={{ fontSize: 30 }}>{data ? v : '…'}</div>
            <div className="statc-l" style={{ marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      <div className="sec-hd"><Icon name="build" size={15} /> My Assigned Sites</div>
      {active.length ? <div style={grid}>{active.map((p) => <Site key={p.id} p={p} onOpen={() => show(p)} onUpdate={() => nav(`/execution/submit-update?project=${p.id}`)} />)}</div>
        : <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="No active site is assigned to you yet." /></div>}
      {tasks.length > 0 && <><div className="sec-hd" style={{ marginTop: 22 }}><Icon name="check" size={15} /> Tasks on other sites</div><div style={grid}>{tasks.map((p) => <Site key={p.id} p={p} onOpen={() => show(p)} />)}</div></>}
      {shared.length > 0 && <><div className="sec-hd" style={{ marginTop: 22 }}><Icon name="cal" size={15} /> My Work Schedules</div><div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{shared.map((s) => <ScheduleCard key={s.id} s={s} />)}</div></>}
      {done.length > 0 && <><div className="sec-hd" style={{ marginTop: 22 }}><Icon name="checkcircle" size={15} /> Completed</div><div style={grid}>{done.map((p) => <Site key={p.id} p={p} onOpen={() => show(p)} />)}</div></>}
    </>
  )
}
