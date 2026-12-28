// Design tables: requests, review queue, documents and head feedback, plus the dialogs and
// details shared by every page that shows a design request.
import { useState } from 'react'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { DESIGN_CATS } from '../forms/design.js'
import { Tag } from '../lib/ui.jsx'
import { FileInput } from '../lib/fields.jsx'
import { formDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile } from '../lib/files.js'
import { dmy, dmyt, toISO, todayISO } from '../lib/format.js'
import { personIn } from '../lib/department.js'
import { useApi } from '../live/useLive.js'
import { RecordDrawer } from '../components/ListPage.jsx'

export const D_STATUS = [['New', 'teal'], ['Assigned', 'violet'], ['In Progress', 'blue'], ['Waiting Review', 'amber'], ['Revision', 'red'], ['Rejected', 'red'], ['Approved', 'green'], ['Completed', 'green']]
export const PRIORITY = [['Urgent', 'red'], ['High', 'amber'], ['Medium', 'gray'], ['Normal', 'teal'], ['Low', 'blue']]
export const tag = (opts, v) => ({ tag: v || '—', k: (opts.find((o) => o[0] === v) || [])[1] || 'gray' })
// Status names as the Design portal shows them.
export const statusOf = (r) => (r.status === 'Waiting Review' ? (r.submissionCount > 1 ? 'Resubmitted' : 'Submitted for Approval') : r.status === 'Revision' ? 'Changes Requested' : r.status || '—')
export const statusTag = (r) => ({ tag: statusOf(r), k: tag(D_STATUS, r.status).k })
const STATUSES = ['New', 'Assigned', 'In Progress', 'Submitted for Approval', 'Resubmitted', 'Changes Requested', 'Approved', 'Rejected']
export const requestFrom = (r) => (r.requestFrom === 'Procurement' || (!r.requestFrom && ['procurement', 'execution'].includes(r.source)) ? 'Project Team' : r.requestFrom)
export const headRemark = (r) => [...(r.feedback || [])].reverse().find((f) => f.role === 'Design Head')?.text || ''
export const isDone = (r) => ['Approved', 'Completed'].includes(r.status)
export const isActive = (r) => ['Assigned', 'In Progress'].includes(r.status)
export const isBack = (r) => ['Revision', 'Rejected'].includes(r.status)
export const unassigned = (r) => !r.assignedDesigner || r.assignedDesigner === 'Unassigned'
const url = (r, step) => `/design/requests/${r.id}${step ? `/${step}` : ''}`
const fileCell = (f) => (f?.id ? { file: f, open: () => openFile(f) } : f?.name || '—')

/* ---- dialogs ---- */
// Everyone work can be given to: [name, label] pairs.
export async function designerOptions() {
  const [team, roster] = await Promise.all([api.get('/team/design/names?role=Design Team'), api.get('/design/designers')])
  const logins = team.data.map((u) => u.name)
  return [...team.data.map((u) => [u.name, u.designation && u.designation !== u.role ? `${u.name} — ${u.designation}` : u.name]), ...roster.data.filter((d) => d.status === 'Active' && !logins.includes(d.name)).map((d) => [d.name, `${d.name} (no login)`])]
}
export async function assignDialog(r) {
  let options
  try { options = await designerOptions() } catch (e) { act(() => Promise.reject(e)); return }
  const canTakeBack = !unassigned(r) && r.status !== 'Waiting Review'
  formDialog({
    title: 'Review & Assign Task', submitLabel: 'Assign Designer', message: `${r.id} · ${r.projectName || ''}${r.clientName ? ` · ${r.clientName}` : ''}`,
    values: { designer: unassigned(r) ? '' : r.assignedDesigner, dueDate: toISO(r.dueDate), priority: r.priority || 'Medium', estHours: r.estHours || '', notify: true },
    fields: [
      { k: 'designer', label: 'Select Designer', type: 'select', required: true, wide: true, placeholder: options.length ? 'Choose team member...' : 'No team accounts. Create one in Team Accounts', options: canTakeBack ? [...options, ['Unassigned', 'Unassigned (take the task back)']] : options },
      { k: 'dueDate', label: 'Due Date SLA', type: 'date', required: (v) => v.designer !== 'Unassigned' }, { k: 'priority', label: 'Priority Level', type: 'select', options: ['Urgent', 'High', 'Medium', 'Normal'] },
      { k: 'estHours', label: 'Estimated hours' }, { k: 'notes', label: 'Internal Design Notes', type: 'textarea', placeholder: 'Enter details about drafting coordinates, roof pitch guidelines...', wide: true },
      { k: 'notify', label: 'Notify', text: 'Notify designer in the CRM inbox', type: 'check', wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(r, 'assign'), v); saved(v.designer === 'Unassigned' ? 'Task taken back' : `Assigned to ${v.designer}`) },
  })
}
export const assignTo = (r, designer) => act(() => api.post(url(r, 'assign'), { designer }), designer === 'Unassigned' ? 'Task taken back' : `Assigned to ${designer}`)
export const setDueDate = (r, dueDate) => act(() => api.edit(url(r), r, { dueDate }), 'Due date changed')
const REVIEW = {
  Approved: ['Approve design', 'Approve', 'Remarks (optional)', 'Design approved', 'The approved files go to the team that asked for the design.'],
  Revision: ['Request changes', 'Send back', 'What changes are required?', 'Sent back to the designer for changes', 'The designer will see these remarks.'],
  Rejected: ['Reject design', 'Reject', 'Reason for rejection', 'Design rejected', 'The team member will see the reason.'],
}
export function reviewDialog(r, decision, done) {
  const [title, submitLabel, label, said, text] = REVIEW[decision]
  formDialog({
    title, submitLabel, danger: decision === 'Rejected', message: `${r.id} · ${r.projectName || ''} · by ${r.submittedBy || r.assignedDesigner}. ${text}`,
    fields: [{ k: 'remarks', label, type: 'textarea', wide: true, required: decision !== 'Approved' }],
    onSubmit: async (v) => { await api.post(url(r, 'review'), { decision, remarks: v.remarks }); saved(said); done?.() },
  })
}
const nextVersion = (r) => `v${(r.submissionCount || 0) + 1}.0`
const FILE_TYPES = '.dwg,.dxf,.pdf,.skp,.std,.zip,.rar,.png,.jpg'
export function submitDialog(r) {
  formDialog({
    title: 'Upload Design File & Submit for Review', submitLabel: 'Submit for Approval', module: 'design', width: 720, message: `Project: ${r.projectName || ''} (${r.id})`,
    values: { category: '2D Layout & Detailing', version: nextVersion(r) },
    onChange: (k, v) => (k === 'file' ? { fileName: v?.name || '' } : {}),
    fields: [
      { k: 'file', label: 'Select Design File', type: 'file', required: true, wide: true, accept: FILE_TYPES },
      { k: 'fileName', label: 'File Name', required: true, wide: true, placeholder: 'e.g. PEB_Warehouse_Layout_v1.0.dwg' },
      { k: 'category', label: 'Deliverable Category', type: 'select', required: true, options: ['2D Layout & Detailing', '3D Exterior Render', 'Structural Calculations'] },
      { k: 'version', label: 'Revision Tag' }, { k: 'remarks', label: 'Engineer Remarks', type: 'textarea', wide: true },
    ],
    onSubmit: async ({ fileName, file, ...v }) => { await api.post(url(r, 'submit'), { ...v, deliverable: r.designType, file: { ...file, name: fileName.trim() } }); saved('Submitted. The Design Head has been notified.') },
  })
}

/* ---- details shown in the record drawer ---- */
export const requestDetails = (r) => [
  ['Request ID', r.id], ['Project Name', r.projectName], ['Client', r.clientName], ['Location', r.location], ['Project Type', r.projectType], ['Requirement', r.designType || r.service], ['Service / Scope', r.service],
  ['Request From', requestFrom(r)], ['Priority', tag(PRIORITY, r.priority)], ['Due Date', dmy(r.dueDate)], ['Requested By', r.requestedBy], ['Assigned Designer', r.assignedDesigner], ['Lead ID', r.leadId], ['Estimated Hours', r.estHours],
  ['Handover Ref', r.handoverRef], ['Budget', r.budget], ['Timeline', r.timeline], ['Approved By', r.approvedBy && `${r.approvedBy} · ${dmy(r.approvedDate)}`],
].filter(([, v]) => v && v !== '—')

const line = { padding: '9px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }
const None = ({ text }) => <p className="page-sub" style={{ margin: '10px 0' }}>{text}</p>
function Block({ title, items, none }) {
  if (!items?.length && !none) return null
  return <div style={{ padding: '14px 0 0' }}><div className="drawer-eyebrow">{title}</div>{items?.length ? items : <None text={none} />}</div>
}
const words = (t) => [<div key="t" style={{ ...line, whiteSpace: 'pre-wrap' }}>{t}</div>]
const note = (x, i, head) => <div key={i} style={line}><div style={{ fontWeight: 600 }}>{head}</div>{x.text && <div style={{ color: 'var(--mut)', whiteSpace: 'pre-wrap' }}>{x.text}</div>}<div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{x.by}{x.role ? ` (${x.role})` : ''} · {dmyt(x.at)}</div></div>
const size = (f) => (f.size ? (f.size > 1e5 ? `${(f.size / 1048576).toFixed(2)} MB` : `${Math.ceil(f.size / 1024)} KB`) : '')
export const fileKind = (f) => {
  const e = (f?.name || '').split('.').pop().toLowerCase()
  return { pdf: 'PDF', dwg: 'AutoCAD', dxf: 'AutoCAD', skp: '3D Model', fbx: '3D Model', std: 'STAAD', zip: 'ZIP Archive', rar: 'ZIP Archive', jpg: 'Image', jpeg: 'Image', png: 'Image', webp: 'Image' }[e] || 'File'
}
export const fileInfo = (f) => [fileKind(f), size(f || {})].filter(Boolean).join(' · ')
export const fileLine = (f, i, sub) => <div key={f.id || i} style={{ ...line, display: 'flex', gap: 10, alignItems: 'center' }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{f.name}</div><div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{[fileInfo(f), sub].filter(Boolean).join(' · ')}</div></div><button className="btn sm" onClick={() => openFile(f)}>View</button><button className="btn sm" onClick={() => downloadFile(f)}>Download</button></div>
export const useSubmittals = () => useApi('/design/submittals').data || []
export const feedbackNotes = (r) => [...(r.feedback || [])].reverse().map((f, i) => note(f, i, f.action))
export const teamRemark = (r) => [...(r.feedback || [])].reverse().find((f) => f.role === 'Design Team')?.text

function Submission({ r, subs }) {
  if (!subs.length && !r.submittedAt) return null
  const last = teamRemark(r), head = headRemark(r)
  return (
    <div style={{ background: 'var(--soft)', border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px', marginTop: 14 }}>
      <div className="drawer-eyebrow">Submission</div>
      {r.submittedAt && <div className="page-sub">{dmyt(r.submittedAt)}{r.submittedBy ? ` · by ${r.submittedBy}` : ''}{r.submissionCount ? ` · submission #${r.submissionCount}` : ''}</div>}
      <Block title="Submitted Files" none="No files uploaded yet." items={subs.map((s, i) => s.file && fileLine(s.file, i, `${s.version} · ${s.category || s.deliverable || ''} · ${s.submittedBy} · ${dmyt(s.createdAt)} · ${s.status}`))} />
      {last && <Block title="Team Member Remarks" items={words(last)} />}
      {isBack(r) && head && <Block title={r.status === 'Rejected' ? 'Rejected' : 'Changes requested'} items={words(head)} />}
      <Block title="Submission & Feedback History" items={feedbackNotes(r)} />
    </div>
  )
}
function Comments({ r, head }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function send(e) {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    if (await act(() => api.post(url(r, 'comments'), { text }), 'Comment added')) setText('')
    setBusy(false)
  }
  return (
    <>
      <Block title="Comments & Review Notes" none={head ? 'No comments yet.' : 'No comments yet. Start a discussion with the Design Head below.'} items={(r.comments || []).map((c, i) => note(c, i, ''))} />
      <form data-edit onSubmit={send} className="field" style={{ marginTop: 10, display: 'flex', flexDirection: 'row', gap: 8 }}>
        <input aria-label="Comment" style={{ flex: 1, minWidth: 0 }} placeholder={head ? 'Type internal query or note...' : 'Add note or update for Design Head...'} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn pri" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </>
  )
}
function Revisions({ r }) {
  const [comments, setComments] = useState('')
  const [busy, setBusy] = useState(false)
  async function send(e) {
    e.preventDefault()
    if (!comments.trim() || busy) return
    setBusy(true)
    if (await act(() => api.post(url(r, 'revision'), { comments }), 'Revision requested. The designer has been notified.')) setComments('')
    setBusy(false)
  }
  return (
    <>
      <Block title="Revision Design Tracking" none="No revisions have taken place for this design request yet." items={(r.revisions || []).map((v) => (
        <div key={v.rev} style={{ ...line, display: 'grid', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{v.rev}</b><Tag text={v.status} kind={v.status === 'Pending' ? 'amber' : 'green'} /></div>
          <div style={{ whiteSpace: 'pre-wrap' }}><b>Comments:</b> {v.comments}</div>
          <div className="page-sub" style={{ overflowWrap: 'anywhere' }}>Requested By: {v.by} · Assigned Designer: {v.designer}<br />Old version: {v.oldVersion || '—'} · New version: {v.newVersion || 'Awaiting submittal'}<br />Created Date: {dmy(v.date)} · Due Date SLA: {dmy(v.dueDate)}</div>
        </div>
      ))} />
      {unassigned(r) ? <None text="Assign a designer first. A revision can be requested after that." /> : (
        <form onSubmit={send} className="field" style={{ marginTop: 16 }}>
          <div className="drawer-eyebrow">Request a New Revision</div>
          <label>Revision Comments / Feedback<span className="req">*</span></label>
          <textarea rows={3} aria-label="Revision Comments" placeholder="Detail the requested changes, e.g., 'Increase roof span by 2 meters' or 'Add double door provision on west cladding'..." value={comments} onChange={(e) => setComments(e.target.value)} />
          <button className="btn pri" style={{ marginTop: 8, alignSelf: 'flex-start' }} disabled={busy || !comments.trim()}>{busy ? 'Sending…' : 'Submit Revision Request'}</button>
        </form>
      )}
    </>
  )
}
const DELIVERABLES = ['2D Drawing / GA Layout', '3D Structural Model / BIM', 'Design / Member Estimation Calcs', 'Fabrication / Erection details']
function Deliver({ r }) {
  const [v, setV] = useState({ files: [], category: DELIVERABLES[0], version: nextVersion(r), remarks: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }))
  if (!isActive(r) && !isBack(r)) return <None text={r.status === 'Waiting Review' ? 'This design is with the Design Head for review.' : `This request is ${statusOf(r).toLowerCase()}, so nothing can be submitted.`} />
  async function send(e) {
    e.preventDefault()
    if (busy || !v.files.length) return
    setBusy(true)
    await act(() => api.post(url(r, 'submit'), { ...v, deliverable: v.category }), 'Submitted for approval. The Design Head has been notified.')
    setBusy(false)
  }
  return (
    <form onSubmit={send} style={{ display: 'grid', gap: 12, marginTop: 14 }}>
      <div><div className="drawer-eyebrow">Submit Design for Approval</div><div className="page-sub">Attach your completed design files (PDF, DWG, DXF, JPG, PNG, STAAD, ZIP, etc.), add remarks, and submit to the Design Head for review.</div></div>
      {isBack(r) && headRemark(r) && <Block title="Design Head feedback. Please address and resubmit" items={words(headRemark(r))} />}
      <div className="field"><label>Design Files<span className="req">*</span></label><FileInput f={{ type: 'files' }} value={v.files} onChange={(files) => setV((s) => ({ ...s, files }))} module="design" />{!v.files.length && <span className="page-sub">No files selected yet.</span>}</div>
      <div className="field"><label>Deliverable Type</label><select aria-label="Deliverable Type" value={v.category} onChange={set('category')}>{DELIVERABLES.map((o) => <option key={o}>{o}</option>)}</select></div>
      <div className="field"><label>Submission Version</label><input value={v.version} onChange={set('version')} /></div>
      <div className="field"><label>Remarks / Comments</label><textarea rows={3} placeholder="Assumptions, code standards used, load specs, or notes for the Design Head..." value={v.remarks} onChange={set('remarks')} /></div>
      <button className="btn pri" style={{ justifySelf: 'start' }} disabled={busy || !v.files.length}>{busy ? 'Submitting…' : isBack(r) ? 'Resubmit for Approval' : 'Submit for Approval'}</button>
    </form>
  )
}

export function RequestExtra({ r, head = true, tab: first }) {
  const subs = useSubmittals().filter((s) => s.requestId === r.id)
  const [tab, setTab] = useState(first || 'Requirements')
  const about = r.description || r.notes
  return (
    <>
      {about && <Block title="Description" items={words(about)} />}
      <Submission r={r} subs={subs} />
      <div className="tabrow" style={{ margin: '16px 0 0' }}>{['Requirements', 'Attachments', 'Comments', 'Timeline', head ? 'Revision Design' : 'Submit Deliverable'].map((t) => <button type="button" key={t} data-edit={t === 'Submit Deliverable' || undefined} className={'tab' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === 'Requirements' && <><Block title="Drawing Scope & Service" items={words([r.service, r.designType && `Format: ${r.designType}`, r.dueDate && `Due Date: ${dmy(r.dueDate)}`].filter(Boolean).join('\n') || '—')} />{r.instructions && <Block title="Instructions" items={words(r.instructions)} />}</>}
      {tab === 'Attachments' && <Block title="Input Attachments & Reference Files" none="No reference attachments uploaded." items={(r.attachments || []).map((f, i) => fileLine(f, i))} />}
      {tab === 'Comments' && <Comments r={r} head={head} />}
      {tab === 'Timeline' && <Block title="Project Activity Timeline" none="No activity yet." items={[...(r.history || [])].reverse().map((h, i) => note({ ...h, text: h.desc }, i, h.title))} />}
      {tab === 'Revision Design' && <Revisions r={r} />}
      {tab === 'Submit Deliverable' && <Deliver key={r.submissionCount} r={r} />}
      <StatusNote r={r} head={head} />
    </>
  )
}
function StatusNote({ r, head }) {
  const text = isDone(r) ? `✓ Approved${r.approvedBy ? ` by ${r.approvedBy}` : ''}${r.approvedDate ? ` on ${dmy(r.approvedDate)}` : ''}`
    : !head ? '' : r.status === 'Revision' ? 'Changes requested. Waiting for the team member to upload revised files and resubmit.'
      : isActive(r) ? `Assigned to ${r.assignedDesigner}${r.dueDate ? ` · due ${dmy(r.dueDate)}` : ''}. Awaiting submission.` : ''
  return text ? <p style={{ margin: '18px 0 0', fontSize: 13, fontWeight: 600, color: isDone(r) ? '#16a34a' : 'var(--mut)' }}>{text}</p> : null
}
const REASSIGN = { Rejected: 'New Assignment', Revision: 'Reassign', New: 'Assign Designer' }
export const headActions = (r) => [
  r.status === 'Waiting Review' && { label: 'Approve', kind: 'ok-btn', run: () => reviewDialog(r, 'Approved') },
  r.status === 'Waiting Review' && { label: 'Request Changes', run: () => reviewDialog(r, 'Revision') },
  r.status === 'Waiting Review' && { label: 'Reject', kind: 'danger-btn', run: () => reviewDialog(r, 'Rejected') },
  !isDone(r) && r.status !== 'Waiting Review' && { label: REASSIGN[r.status] || 'Reassign Designer', run: () => assignDialog(r) },
]
export const startWork = (r) => act(() => api.post(url(r, 'start')), 'Work started')
export const teamActions = (r) => [
  r.status === 'Assigned' && { label: 'Start Work', run: () => startWork(r) },
  (isActive(r) || isBack(r)) && { label: 'Upload File', kind: 'pri', run: () => submitDialog(r) },
]
// The request drawer on pages that are not a table (tasks, dashboards).
export function TaskDrawer({ r, onClose, head, tab }) {
  return <RecordDrawer rec={r} cells={[statusTag(r)]} onClose={onClose} cfg={{ title: r.id, name: () => r.projectName || r.id, details: requestDetails, actions: head ? headActions : teamActions, extra: () => <RequestExtra r={r} head={!!head} tab={tab} /> }} />
}

/* ---- tables ---- */
const base = { path: '/design/requests', status: statusTag, name: (r) => r.projectName || r.id, details: requestDetails, extra: (r) => <RequestExtra r={r} />, dateOf: (r) => toISO(r.createdAt) }

const SHORT = { '2D Drawing': '2D', '3D Render': '3D' }
const rowActions = (r) => (isDone(r) ? [['✓ Approved']]
  : r.status === 'Revision' ? [['Awaiting resubmission']]
    : r.status === 'Waiting Review' ? headActions(r).filter(Boolean).map((a) => [a.label, a.run])
      : [[isActive(r) ? 'Reassign' : 'Assign', () => assignDialog(r)]])
const requests = (nav) => {
  const cfg = {
    ...base, title: 'Design Requests', sub: 'Drawing requirements raised by sales and project teams', newLabel: 'New Request', newTo: '/design/new-request',
    editTo: (r) => `/design/new-request?id=${r.id}`, canDelete: () => true, empty: 'No design requests yet. Click New Request to create one.', lookup: '/team/design/names?role=Design Team',
    tabs: [['All'], ['Sales Team', (r) => requestFrom(r) === 'Sales Team'], ['Project Team', (r) => requestFrom(r) === 'Project Team']],
    tiles: (l) => [
      ['New Requests', l.filter((r) => r.status === 'New').length], ['Pending Assign', l.filter(unassigned).length], ['In Progress', l.filter(isActive).length],
      ['Waiting Review', l.filter((r) => r.status === 'Waiting Review').length], ['Revision', l.filter(isBack).length], ['Completed', l.filter(isDone).length],
    ],
    filters: [
      { label: 'All statuses', options: () => STATUSES, match: (r, v) => statusOf(r) === v || (v === 'Approved' && isDone(r)) },
      { label: 'All members', options: (l) => [...new Set(['Unassigned', ...cfg.look.map((u) => u.name), ...l.map((r) => r.assignedDesigner).filter(Boolean)])], match: (r, v) => (r.assignedDesigner || 'Unassigned') === v },
      'From', 'To',
    ],
    cols: ['Request ID', 'Project / Client', 'Lead ID', 'Project Type', 'Design Type', 'Requested By', 'Request From', 'Assigned Designer', 'Priority', 'Due Date', 'Status', 'Actions'],
    row: (r) => [r.id, { two: r.projectName || '—', sub: r.clientName }, r.leadId, r.projectType, SHORT[r.designType] || r.designType, r.requestedBy, requestFrom(r), r.assignedDesigner, tag(PRIORITY, r.priority), dmy(r.dueDate), statusTag(r),
      { links: [['View', () => cfg.open(r)], ['Edit', () => nav(`/design/new-request?id=${r.id}`)], ...rowActions(r)] }],
    actions: headActions,
  }
  return cfg
}

const documents = () => {
  const cfg = {
    title: 'Documents', sub: 'Project documents repository — drawings, specs and references', path: '/design/documents', newLabel: 'Upload Document', newTo: '/design/upload-document',
    name: (d) => d.name, canDelete: () => true, empty: 'No documents yet. Click Upload Document to add one.', tabs: [['All'], ...DESIGN_CATS.map((c) => [c, (d) => d.category === c])],
    cols: ['Document', 'Project', 'Uploaded By', 'Version', 'Upload Date', 'Actions'],
    details: (d) => [['File', fileCell(d.file || { name: d.name })], ['Category', d.category], ['Project', d.projectName], ['Uploaded By', d.uploadedBy], ['Version', d.version], ['Upload Date', dmy(d.uploadDate)], ...(d.file?.id ? [] : [['Note', 'Only the name of this file was recorded. Upload it again to open it here.']])],
    actions: (d) => (d.file?.id ? [{ label: 'Open', run: () => openFile(d.file) }, { label: 'Download', run: () => downloadFile(d.file) }] : []),
    row: (d) => [d.file?.id ? { file: d.file, open: () => openFile(d.file) } : d.name, d.projectName, d.uploadedBy && { av: d.uploadedBy }, d.version, dmy(d.uploadDate),
      { acts: [['view', () => cfg.open(d)], d.file?.id && ['download', () => downloadFile(d.file)], ['delete', () => cfg.remove(d)]] }],
  }
  return cfg
}

export const overdue = (r) => !isDone(r) && toISO(r.dueDate) && toISO(r.dueDate) < todayISO()
export const isMine = (r) => r.assignedDesigner === personIn('design')?.name
export default { 'design-requests': requests, documents }
