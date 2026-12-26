// Design tables: requests, review queue, documents and head feedback, plus the dialogs and
// details shared by every page that shows a design request.
import { useState } from 'react'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile } from '../lib/files.js'
import { dmy, dmyt, toISO, todayISO, uniq } from '../lib/format.js'
import { getUser } from '../lib/auth.js'
import { useApi } from '../live/useLive.js'
import { RecordDrawer } from '../components/ListPage.jsx'

export const D_STATUS = [['New', 'teal'], ['Assigned', 'violet'], ['In Progress', 'blue'], ['Waiting Review', 'amber'], ['Revision', 'red'], ['Rejected', 'red'], ['Approved', 'green'], ['Completed', 'green']]
export const PRIORITY = [['Low', 'blue'], ['Medium', 'gray'], ['High', 'amber'], ['Urgent', 'red']]
export const tag = (opts, v) => ({ tag: v || '—', k: (opts.find((o) => o[0] === v) || [])[1] || 'gray' })
export const isDone = (r) => ['Approved', 'Completed'].includes(r.status)
export const isActive = (r) => ['Assigned', 'In Progress'].includes(r.status)
export const isBack = (r) => ['Revision', 'Rejected'].includes(r.status)
export const unassigned = (r) => !r.assignedDesigner || r.assignedDesigner === 'Unassigned'
const url = (r, step) => `/design/requests/${r.id}${step ? `/${step}` : ''}`
const fileCell = (f) => (f?.id ? { file: f, open: () => openFile(f) } : f?.name || '—')

/* ---- dialogs ---- */
export async function assignDialog(r) {
  let team, roster
  try { [team, roster] = await Promise.all([api.get('/team/design/names?role=Design Team'), api.get('/design/designers')]) } catch (e) { act(() => Promise.reject(e)); return }
  const logins = team.data.map((u) => u.name)
  const options = [...logins.map((n) => [n, n]), ...roster.data.filter((d) => d.status === 'Active' && !logins.includes(d.name)).map((d) => [d.name, `${d.name} (no login)`])]
  formDialog({
    title: unassigned(r) ? `Assign ${r.id}` : `Reassign ${r.id}`, submitLabel: 'Assign', message: `${r.projectName || ''}${r.clientName ? ` · ${r.clientName}` : ''}`,
    values: { designer: unassigned(r) ? '' : r.assignedDesigner, dueDate: toISO(r.dueDate), priority: r.priority || 'Medium', estHours: r.estHours || '' },
    fields: [
      { k: 'designer', label: 'Designer', type: 'select', required: true, wide: true, options: unassigned(r) ? options : [...options, ['Unassigned', 'Unassigned (take the task back)']] },
      { k: 'dueDate', label: 'Due date', type: 'date' }, { k: 'priority', label: 'Priority', type: 'select', options: PRIORITY.map((p) => p[0]) },
      { k: 'estHours', label: 'Estimated hours' }, { k: 'notes', label: 'Instructions', type: 'textarea', wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(r, 'assign'), v); saved(v.designer === 'Unassigned' ? 'Task taken back' : `Assigned to ${v.designer}`) },
  })
}
const REVIEW = { Approved: ['Approve design', 'Approve', 'Remarks (optional)', 'Design approved'], Revision: ['Request changes', 'Send back', 'What has to change?', 'Changes requested'], Rejected: ['Reject design', 'Reject', 'Reason for rejection', 'Design rejected'] }
export function reviewDialog(r, decision, done) {
  const [title, submitLabel, label, said] = REVIEW[decision]
  formDialog({
    title, submitLabel, danger: decision === 'Rejected', message: `${r.id} · ${r.projectName || ''} · by ${r.submittedBy || r.assignedDesigner}`,
    fields: [{ k: 'remarks', label, type: 'textarea', wide: true, required: decision !== 'Approved' }],
    onSubmit: async (v) => { await api.post(url(r, 'review'), { decision, remarks: v.remarks }); saved(said); done?.() },
  })
}
export function submitDialog(r) {
  formDialog({
    title: 'Upload Submittal', submitLabel: isBack(r) ? 'Resubmit for Approval' : 'Submit for Approval', module: 'design', width: 720, message: `${r.id} · ${r.projectName || ''}. The Design Head reviews this file.`,
    values: { deliverable: r.designType || '', version: `V${(r.submissionCount || 0) + 1}`, revisionTag: r.submissionCount ? `R${r.submissionCount}` : '' },
    fields: [
      { k: 'category', label: 'Deliverable Category', type: 'select', required: true, options: ['2D Drawing / GA Layout', '3D Exterior Render', '3D Structural Model / BIM', 'BOQ'] },
      { k: 'deliverable', label: 'Deliverable Type' }, { k: 'version', label: 'Submission Version' }, { k: 'revisionTag', label: 'Revision Tag' },
      { k: 'file', label: 'Select Design File', type: 'file', required: true, wide: true }, { k: 'remarks', label: 'Engineer Remarks', type: 'textarea', wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(r, 'submit'), v); saved('Submitted to the Design Head') },
  })
}

/* ---- details shown in the record drawer ---- */
export const requestDetails = (r) => [
  ['Request ID', r.id], ['Project', r.projectName], ['Client', r.clientName], ['Lead ID', r.leadId], ['Project Type', r.projectType], ['Design Type', r.designType], ['Service / Scope', r.service],
  ['Priority', tag(PRIORITY, r.priority)], ['Status', tag(D_STATUS, r.status)], ['Designer', r.assignedDesigner], ['Due Date', dmy(r.dueDate)], ['Estimated Hours', r.estHours], ['Request From', r.requestFrom], ['Requested By', r.requestedBy],
  ['Handover Ref', r.handoverRef], ['Location', r.location], ['Budget', r.budget], ['Timeline', r.timeline], ['Approved By', r.approvedBy && `${r.approvedBy} · ${dmy(r.approvedDate)}`],
].filter(([, v]) => v && v !== '—')

const line = { padding: '9px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }
function Block({ title, items }) {
  if (!items?.length) return null
  return <div style={{ padding: '14px 0 0' }}><div className="drawer-eyebrow">{title}</div>{items}</div>
}
const note = (x, i, head) => <div key={i} style={line}><div style={{ fontWeight: 600 }}>{head}</div>{x.text && <div style={{ color: 'var(--mut)', whiteSpace: 'pre-wrap' }}>{x.text}</div>}<div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{x.by} · {dmyt(x.at)}</div></div>
const fileLine = (f, i, sub) => <div key={f.id || i} style={{ ...line, display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{f.name}</div>{sub && <div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{sub}</div>}</div><button className="btn sm" onClick={() => openFile(f)}>Open</button><button className="btn sm" onClick={() => downloadFile(f)}>Download</button></div>

export function RequestExtra({ r }) {
  const subs = (useApi('/design/submittals').data || []).filter((s) => s.requestId === r.id)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    if (!text.trim() || busy) return
    setBusy(true)
    if (await act(() => api.post(url(r, 'comments'), { text }), 'Comment added')) setText('')
    setBusy(false)
  }
  return (
    <>
      {r.notes && <Block title="Notes" items={[<div key="n" style={{ ...line, whiteSpace: 'pre-wrap' }}>{r.notes}</div>]} />}
      <Block title="Attachments" items={(r.attachments || []).map((f, i) => fileLine(f, i))} />
      <Block title="Submitted files" items={subs.map((s, i) => s.file && fileLine(s.file, i, `${s.version} · ${s.category || ''} · ${s.submittedBy} · ${dmyt(s.createdAt)} · ${s.status}`))} />
      <Block title="Review feedback" items={[...(r.feedback || [])].reverse().map((f, i) => note(f, i, f.action))} />
      <div style={{ padding: '14px 0 0' }}>
        <div className="drawer-eyebrow">Comments</div>
        {(r.comments || []).map((c, i) => note(c, i, ''))}
        <div className="field" style={{ marginTop: 10 }}><textarea rows={2} placeholder="Write a comment…" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <button className="btn sm" style={{ marginTop: 8 }} disabled={busy || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Add Comment'}</button>
      </div>
      <Block title="History" items={[...(r.history || [])].reverse().map((h, i) => note({ ...h, text: h.desc }, i, h.title))} />
    </>
  )
}
export const headActions = (r) => [
  r.status === 'Waiting Review' && { label: 'Reject', kind: 'danger-btn', run: () => reviewDialog(r, 'Rejected') },
  r.status === 'Waiting Review' && { label: 'Request Changes', run: () => reviewDialog(r, 'Revision') },
  r.status === 'Waiting Review' && { label: 'Approve', kind: 'ok-btn', run: () => reviewDialog(r, 'Approved') },
  !isDone(r) && r.status !== 'Waiting Review' && { label: unassigned(r) ? 'Assign' : 'Reassign', run: () => assignDialog(r) },
]
export const teamActions = (r) => [
  r.status === 'Assigned' && { label: 'Start Work', run: () => act(() => api.post(url(r, 'start')), 'Work started') },
  (isActive(r) || isBack(r)) && { label: isBack(r) ? 'Resubmit for Approval' : 'Upload File', kind: 'pri', run: () => submitDialog(r) },
]
// The request drawer on pages that are not a table (tasks, dashboards).
export function TaskDrawer({ r, onClose, head }) {
  return <RecordDrawer rec={r} cells={[tag(D_STATUS, r.status)]} onClose={onClose} cfg={{ title: r.id, name: () => r.projectName || r.id, details: requestDetails, actions: head ? headActions : teamActions, extra: () => <RequestExtra r={r} /> }} />
}

/* ---- tables ---- */
const base = { path: '/design/requests', name: (r) => r.projectName || r.id, details: requestDetails, extra: (r) => <RequestExtra r={r} />, dateOf: (r) => toISO(r.createdAt) }

const requests = (nav) => ({
  ...base, title: 'Design Requests', sub: 'Drawing requirements raised by sales and project teams', newLabel: 'New Request', newTo: '/design/new-request',
  editTo: (r) => `/design/new-request?id=${r.id}`, canDelete: () => true, empty: 'No design requests yet. Click New Request to create one.',
  tabs: [['All'], ['Sales Team', (r) => r.requestFrom === 'Sales Team'], ['Project Team', (r) => r.requestFrom !== 'Sales Team']],
  tiles: (l) => [
    ['New Requests', l.filter((r) => r.status === 'New').length], ['Pending Assign', l.filter(unassigned).length], ['In Progress', l.filter(isActive).length],
    ['Waiting Review', l.filter((r) => r.status === 'Waiting Review').length], ['Revision', l.filter(isBack).length], ['Completed', l.filter(isDone).length],
  ],
  filters: [
    { label: 'All statuses', options: () => D_STATUS.map((s) => s[0]), match: (r, v) => r.status === v },
    { label: 'All members', options: (l) => uniq(l.map((r) => r.assignedDesigner)), match: (r, v) => (r.assignedDesigner || 'Unassigned') === v },
    'From', 'To',
  ],
  cols: ['Request ID', 'Project / Client', 'Lead ID', 'Project Type', 'Design Type', 'Designer', 'Status', 'Actions'],
  row: (r) => [r.id, { two: r.projectName || '—', sub: r.clientName }, r.leadId, r.projectType, r.designType, r.assignedDesigner, tag(D_STATUS, r.status),
    { links: headActions(r).filter(Boolean).map((a) => [a.label, () => a.run()]).concat([['Edit', () => nav(`/design/new-request?id=${r.id}`)]]) }],
  actions: headActions,
})

const approvals = {
  ...base, title: 'Review Queue', sub: (l) => `Designs submitted by the team, waiting for your review · ${l.length} pending`, prepare: (l) => l.filter((r) => r.status === 'Waiting Review'),
  empty: 'No designs waiting for approval.', cols: ['Project / ID', 'Deliverable', 'Designer', 'Submitted', 'Status', 'Action'],
  row: (r) => [{ two: r.projectName || r.id, sub: r.id }, r.designType, r.assignedDesigner && { av: r.assignedDesigner }, dmyt(r.submittedAt), tag(D_STATUS, r.status), { links: headActions(r).filter(Boolean).map((a) => [a.label, () => a.run()]) }],
  actions: headActions,
}

const CATS = ['2D Requirements', '3D Briefs', 'BOQ Files', 'Site References']
const documents = () => {
  const cfg = {
    title: 'Documents', sub: 'Project documents repository — drawings, specs and references', path: '/design/documents', newLabel: 'Upload Document', newTo: '/design/upload-document',
    name: (d) => d.name, canDelete: () => true, empty: 'No documents yet. Click Upload Document to add one.', tabs: [['All'], ...CATS.map((c) => [c, (d) => d.category === c])],
    cols: ['Document', 'Project', 'Uploaded By', 'Version', 'Upload Date', 'Actions'],
    details: (d) => [['File', fileCell(d.file || { name: d.name })], ['Category', d.category], ['Project', d.projectName], ['Uploaded By', d.uploadedBy], ['Version', d.version], ['Upload Date', dmy(d.uploadDate)], ...(d.file?.id ? [] : [['Note', 'Only the name of this file was recorded. Upload it again to open it here.']])],
    actions: (d) => (d.file?.id ? [{ label: 'Open', run: () => openFile(d.file) }, { label: 'Download', run: () => downloadFile(d.file) }] : []),
    row: (d) => [d.file?.id ? { file: d.file, open: () => openFile(d.file) } : d.name, d.projectName, d.uploadedBy && { av: d.uploadedBy }, d.version, dmy(d.uploadDate),
      { acts: [['view', () => cfg.open(d)], d.file?.id && ['download', () => downloadFile(d.file)], ['delete', () => cfg.remove(d)]] }],
  }
  return cfg
}

const feedback = () => {
  const cfg = {
    ...base, title: 'Head Feedback', sub: 'Drawings and estimation sheets signed off by the Design Head', prepare: (l) => l.filter((r) => isBack(r) || isDone(r)),
    empty: 'All clear! No pending revision requests from Design Head.', tabs: [['All'], ['Revision', isBack], ['Approved Designs', isDone]],
    cols: ['Project Name / ID', 'Deliverable', 'Approved File', 'Designer', 'Remarks', 'Status', 'Action'],
    row: (r) => [{ two: r.projectName || r.id, sub: r.id }, r.designType, fileCell(r.approvedFiles?.[0]), r.assignedDesigner && { av: r.assignedDesigner }, [...(r.feedback || [])].reverse().find((f) => f.role === 'Design Head')?.text || '', tag(D_STATUS, r.status),
      { links: [['View Specs', () => cfg.open(r)], ...(isBack(r) ? [['Resubmit', () => submitDialog(r)]] : [])] }],
    actions: teamActions,
  }
  return cfg
}

export const overdue = (r) => !isDone(r) && toISO(r.dueDate) && toISO(r.dueDate) < todayISO()
export const isMine = (r) => r.assignedDesigner === getUser()?.name
export default { 'design-requests': requests, 'pending-approvals': approvals, documents, 'head-feedback': feedback }
