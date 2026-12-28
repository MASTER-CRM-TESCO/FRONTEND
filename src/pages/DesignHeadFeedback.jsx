// What the Design Head decided: work sent back, and designs signed off.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { roleLabel } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { Tag, Table } from '../lib/ui.jsx'
import { useApi } from '../live/useLive.js'
import { openFile } from '../lib/files.js'
import { ListState } from '../components/ListPage.jsx'
import TaskDates, { useTaskDates } from '../components/TaskDates.jsx'
import { statusTag, isBack, isDone, headRemark, submitDialog, TaskDrawer } from '../lists/design.jsx'

export default function DesignHeadFeedback() {
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState(0)
  const dates = useTaskDates()
  const { data, loading, error, reload } = useApi('/design/requests')
  const all = (data || []).filter(dates.ofTask), back = all.filter(isBack), done = all.filter(isDone)
  const open = (data || []).find((r) => r.id === params.get('open'))
  const show = (id) => setParams(id ? { open: id } : {}, { replace: true })
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Head Feedback</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>{personIn('design')?.name} · {roleLabel(personIn('design'))}</b></div>
        </div>
      </div>
      <TaskDates dates={dates} />
      <div className="tabrow">{[`Revision (${back.length})`, `Approved Designs (${done.length})`].map((l, i) => <button key={i} className={'tab' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>{l}</button>)}</div>

      <div className="panel">
        <div className="panel-head">
          {tab === 0
            ? <div><div className="panel-title">Design Head Feedback &amp; Revision Requests</div><div className="page-sub">Projects requiring drawing modifications based on Head comments</div></div>
            : <div><div className="panel-title">Approved Design Records</div><div className="page-sub">Drawings and estimation sheets fully signed off by the Design Head</div></div>}
        </div>
        <div className="panel-body">
          {tab === 0 && !back.length && <ListState loading={loading} error={error} onRetry={reload} text="All clear! No pending revision requests from Design Head." />}
          {tab === 0 && <div className="task-grid">{back.map((r) => (
            <div key={r.id} style={{ border: '1px solid var(--line)', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="tag t-gray" style={{ fontSize: 12 }}>{r.id}</span><Tag text={r.status === 'Rejected' ? 'Rejected' : 'Revision Request'} kind="red" /></div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{r.projectName}</div>
              <div style={{ background: 'var(--soft)', border: '1px solid var(--line)', borderRadius: 11, padding: '11px 13px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', marginBottom: 4 }}>{r.status === 'Rejected' ? 'Design Head: Rejected' : 'Design Head: Changes Requested'}</div>
                <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>"{headRemark(r) || 'See the comments on this request.'}"</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13 }}>Assigned Designer: <b>{r.assignedDesigner}</b></span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn sm" onClick={() => show(r.id)}>View Specs</button>
                  <button data-edit className="btn pri sm" onClick={() => submitDialog(r)}><Icon name="upload" size={13} color="#fff" /> Re-Upload Revised Drawing (v{(r.submissionCount || 0) + 1}.0)</button>
                </div>
              </div>
            </div>
          ))}</div>}
          {tab === 1 && (done.length ? <Table cols={['Project Name / ID', 'Deliverable', 'Approved File', 'Designer', 'Remarks', 'Status', 'Action']} rows={done.map((r) => {
            const f = r.approvedFiles?.[0], s = statusTag(r)
            return [<span key="n" className="u-txt"><span className="u-nm">{r.projectName || r.id}</span><span className="cell-sub">{r.id}</span></span>, r.service || r.designType || '—', f?.id ? <button key="f" className="link" onClick={() => openFile(f)}>{f.name}</button> : f?.name || '—', r.assignedDesigner, headRemark(r) || '—', <Tag key="t" text={s.tag} kind={s.k} />, <button key="v" className="link" onClick={() => show(r.id)}>View Specs</button>]
          })} /> : <ListState loading={loading} error={error} onRetry={reload} text="No approved designs yet." />)}
        </div>
      </div>
      {open && <TaskDrawer r={open} onClose={() => show()} />}
    </>
  )
}
