import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'
import { act } from '../lib/act.js'
import { confirmDialog } from '../lib/dialog.jsx'
import { Field, validateFields } from '../lib/fields.jsx'
import { dmy, dmyt } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import ScheduleEditor from '../components/ScheduleEditor.jsx'

const title = (p) => `${p.projectName}${p.clientName ? ` — ${p.clientName}` : ''}`

// One schedule shared with a team member; also shown on My Sites.
export function ScheduleCard({ s, onDelete }) {
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <div><div style={{ fontWeight: 700 }}>{s.projectName}</div><div className="cell-sub">{s.assignee} · by {s.createdBy} · {dmyt(s.createdAt)}</div></div>
        {onDelete && <button className="icon-btn" title="Remove" onClick={onDelete}><Icon name="trash" size={14} /></button>}
      </div>
      <div style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}><b>Work:</b> {s.workDetails}</div>
      <div className="cell-sub" style={{ marginTop: 4 }}>{[s.startDate && `Start: ${dmy(s.startDate)}`, s.completionDate && `Expected completion: ${dmy(s.completionDate)}`].filter(Boolean).join(' · ')}</div>
      {s.instructions && <div style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>📌 {s.instructions}</div>}
    </div>
  )
}

function Share({ projects }) {
  const team = useApi('/team/execution/names?role=Execution Team').data || []
  const { data, loading, error, reload } = useApi('/execution/work-schedules')
  const [v, setV] = useState({})
  const [bad, setBad] = useState({})
  const [busy, setBusy] = useState(false)
  const fields = [
    { k: 'projectId', label: 'Project', type: 'picker', required: true, options: projects.map((p) => [p.id, title(p)]) }, { k: 'assignee', label: 'Team member', type: 'select', required: true, options: team.map((u) => [u.name, `${u.name}${u.designation ? ` · ${u.designation}` : ''}`]) },
    { k: 'startDate', label: 'Start date', type: 'date' }, { k: 'completionDate', label: 'Expected completion date', type: 'date', min: (x) => x.startDate || '', minMessage: 'This is before the start date' },
    { k: 'workDetails', label: 'Work details', type: 'textarea', required: true, wide: true, placeholder: 'What work is scheduled for this member' }, { k: 'instructions', label: 'Instructions', type: 'textarea', wide: true, placeholder: 'Any instructions for the member' },
  ]
  async function share() {
    const b = validateFields(fields, v)
    setBad(b)
    if (Object.keys(b).length) return
    setBusy(true)
    if (await act(() => api.post('/execution/work-schedules', v), `Schedule shared with ${v.assignee}`)) setV({})
    setBusy(false)
  }
  const remove = async (s) => { if (await confirmDialog({ title: 'Remove this shared schedule?', message: `${s.projectName} · ${s.assignee}`, confirmLabel: 'Remove', danger: true })) act(() => api.del(`/execution/work-schedules/${s.id}`), 'Schedule removed') }
  return (
    <>
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head"><div className="panel-title">Share a work schedule with a team member</div></div>
        <div className="panel-body">
          <div className="form-grid">{fields.map((f) => <Field key={f.k} f={f} vals={v} error={bad[f.k]} onChange={(k, x) => { setV((s) => ({ ...s, [k]: x })); setBad((b) => ({ ...b, [k]: undefined })) }} />)}</div>
          <button className="btn pri" style={{ marginTop: 16 }} disabled={busy} onClick={share}><Icon name="send" size={14} color="#fff" /> {busy ? 'Sharing…' : 'Share schedule'}</button>
        </div>
      </div>
      <div className="panel">
        <div className="panel-head"><div className="panel-title">Shared schedule history</div></div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data?.length ? data.map((s) => <ScheduleCard key={s.id} s={s} onDelete={() => remove(s)} />) : <ListState loading={loading} error={error} onRetry={reload} text="No schedules shared yet." />}
        </div>
      </div>
    </>
  )
}

export default function ExecutionWorkSchedule() {
  const [tab, setTab] = useState('build')
  const [id, setId] = useState('')
  const { data, loading, error, reload } = useApi('/execution/projects')
  const projects = [...(data || [])].sort((a, b) => a.projectName.localeCompare(b.projectName))
  const project = projects.find((p) => p.id === id)
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Work Schedule</div>
          <div className="page-sub">Share work schedules with team members, or build a project schedule</div>
        </div>
      </div>
      <div className="tabrow" style={{ marginBottom: 16 }}>
        <button className={'tab' + (tab === 'build' ? ' on' : '')} onClick={() => setTab('build')}>Build project schedule</button>
        <button className={'tab' + (tab === 'share' ? ' on' : '')} onClick={() => setTab('share')}>Share with team members</button>
      </div>
      {!data ? <div className="panel"><ListState loading={loading} error={error} onRetry={reload} /></div> : tab === 'share' ? <Share projects={projects} /> : (
        <>
          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="panel-body">
              <label className="auth-l">Select a project</label>
              <select className="sel full" style={{ width: '100%', height: 46, padding: '0 14px', border: '1px solid var(--line)', borderRadius: 10, background: 'var(--card)' }} value={id} onChange={(e) => setId(e.target.value)}>
                <option value="">— Choose a project —</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{title(p)}</option>)}
              </select>
            </div>
          </div>
          <div className="panel">
            {project ? <div className="panel-body"><ScheduleEditor key={project.id} project={project} /></div>
              : <div className="empty" style={{ padding: '48px 0' }}><Icon name="cal" size={32} /><p>Select a project to build its work schedule<br /><span className="mut" style={{ fontWeight: 400 }}>Choose a project above to add activities and generate the schedule.</span></p></div>}
          </div>
        </>
      )}
    </>
  )
}
