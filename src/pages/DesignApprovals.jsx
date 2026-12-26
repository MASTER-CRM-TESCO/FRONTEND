// Designs handed in by the team, waiting for the Design Head's decision.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { exportCsv } from '../lib/exportCsv.js'
import { useApi } from '../live/useLive.js'
import { dmyt } from '../lib/format.js'
import { PageHead, ListState } from '../components/ListPage.jsx'
import { statusTag, fileLine, useSubmittals, teamRemark, feedbackNotes, headActions, TaskDrawer } from '../lists/design.jsx'

export default function DesignApprovals() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const { data, loading, error, reload } = useApi('/design/requests')
  const subs = useSubmittals()
  const pending = (data || []).filter((r) => r.status === 'Waiting Review')
  const shown = pending.filter((r) => [r.id, r.projectName, r.clientName, r.assignedDesigner].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const open = (data || []).find((r) => r.id === params.get('open'))
  const show = (id) => setParams(id ? { open: id } : {}, { replace: true })
  const csv = () => exportCsv('pending-design-approvals', ['Request', 'Project', 'Client', 'Member', 'Submitted', 'Status'], shown.map((r) => [r.id, r.projectName, r.clientName, r.assignedDesigner, dmyt(r.submittedAt), statusTag(r).tag]))
  return (
    <>
      <PageHead title="Pending Design Approvals" sub={`Designs submitted by the team, waiting for your review. ${pending.length} pending.`} onExport={shown.length ? csv : undefined} />
      <div className="panel">
        <div className="toolbar"><div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pending approvals…" /></div></div>
        <div className="panel-body" style={{ display: 'grid', gap: 16 }}>
          {!shown.length && <ListState loading={loading} error={error} onRetry={reload} text={pending.length ? 'Nothing matches your search.' : 'No designs waiting for approval.'} />}
          {shown.map((r) => {
            const s = statusTag(r), files = subs.filter((x) => x.requestId === r.id && x.file), last = teamRemark(r), past = feedbackNotes(r)
            return (
              <section key={r.id} data-req={r.id} style={{ border: '1px solid var(--line)', borderRadius: 16, padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                  <div><div style={{ fontWeight: 800, fontSize: 16 }}>{r.projectName} · {r.id}</div><div className="page-sub">{[r.clientName && `Client: ${r.clientName}`, `Member: ${r.assignedDesigner}`, r.submittedAt && `Submitted: ${dmyt(r.submittedAt)}`, r.submissionCount && `Submission #${r.submissionCount}`].filter(Boolean).join(' · ')}</div></div>
                  <Tag text={s.tag} kind={s.k} />
                </div>
                <div className="drawer-eyebrow" style={{ marginTop: 14 }}>Submitted Files</div>
                {files.length ? files.map((x, i) => fileLine(x.file, i, `${x.version} · ${x.submittedBy}`)) : <p className="page-sub">No files uploaded.</p>}
                {last && <><div className="drawer-eyebrow" style={{ marginTop: 14 }}>Team Member Remarks</div><p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{last}</p></>}
                {past.length > 0 && <details style={{ marginTop: 14 }}><summary className="link" style={{ cursor: 'pointer' }}>Submission &amp; Feedback History ({past.length})</summary>{past}</details>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
                  {headActions(r).filter(Boolean).map((a) => <button key={a.label} className={`btn ${a.kind || ''}`} onClick={() => a.run()}>{a.label}</button>)}
                  <button className="link" style={{ marginLeft: 'auto' }} onClick={() => show(r.id)}>Open full request →</button>
                </div>
              </section>
            )
          })}
        </div>
      </div>
      {open && <TaskDrawer r={open} head onClose={() => show()} />}
    </>
  )
}
