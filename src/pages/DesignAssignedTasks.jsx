import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { roleLabel } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import TaskDates, { useTaskDates } from '../components/TaskDates.jsx'
import { dmy } from '../lib/format.js'
import { statusTag, isDone, submitDialog, startWork, TaskDrawer } from '../lists/design.jsx'

export default function DesignAssignedTasks() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const { data, loading, error, reload } = useApi('/design/requests')
  const dates = useTaskDates()
  const all = data || []
  const open = all.find((r) => r.id === params.get('open'))
  const show = (id) => setParams(id ? { open: id } : {}, { replace: true })
  const shown = all.filter((t) => dates.ofTask(t) && [t.id, t.projectName, t.clientName, t.designType, t.service].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Assigned Tasks &amp; Project Requirements</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>{personIn('design')?.name} · {roleLabel(personIn('design'))}</b></div>
        </div>
      </div>

      <TaskDates dates={dates} />

      <div className="panel">
        <div className="panel-head">
          <div><div className="panel-title">Design Requirements from Head</div><div className="page-sub">All design tasks &amp; parameters assigned by the Design Head</div></div>
          <div className="filter-row" style={{ gap: 10 }}>
            <div className="tb-search" style={{ maxWidth: 240 }}><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by project, ID, client…" /></div>
            <span className="fchip">Total Tasks: {shown.length}</span>
          </div>
        </div>
        <div className="panel-body">
          {!shown.length && <ListState loading={loading} error={error} onRetry={reload} text={all.length ? 'No tasks match your search or dates.' : 'No tasks are assigned to you.'} />}
          <div className="task-grid">
            {shown.map((t) => {
              const s = statusTag(t)
              return (
                <div key={t.id} style={{ border: '1px solid var(--line)', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="tag t-gray" style={{ fontSize: 12 }}>{t.id}</span>
                    <Tag text={s.tag} kind={s.k} />
                  </div>
                  <div><div style={{ fontWeight: 800, fontSize: 16 }}>{t.projectName}</div><div className="page-sub">{[t.clientName, t.projectType].filter(Boolean).join(' · ')}</div></div>
                  <div style={{ background: 'var(--soft)', border: '1px solid var(--line)', borderRadius: 11, padding: '11px 13px' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: .5, textTransform: 'uppercase', color: 'var(--faint)', marginBottom: 4 }}>Required Deliverables</div>
                    <div style={{ fontWeight: 600 }}>{t.service ? `${t.service}${t.designType ? ` (${t.designType})` : ''}` : t.designType || '—'}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13 }}>Due: <b>{dmy(t.dueDate)}</b></span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="btn sm" onClick={() => show(t.id)}>View Specs</button>
                      {t.status === 'Assigned' && <button data-edit className="btn sm" onClick={() => startWork(t)}>Start Work</button>}
                      {!isDone(t) && t.status !== 'Waiting Review' && <button data-edit className="btn pri sm" onClick={() => submitDialog(t)}><Icon name="upload" size={13} color="#fff" /> Upload File</button>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {open && <TaskDrawer r={open} onClose={() => show()} />}
    </>
  )
}
