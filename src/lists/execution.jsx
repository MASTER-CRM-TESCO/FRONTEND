// Execution tables: handovers, material requests, daily reports and design requests, with the
// dialogs and details that other Execution pages share.
import { useState } from 'react'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, infoDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile, printPage, kv, tableHtml, esc } from '../lib/files.js'
import { dmy, dmyt, inr, toISO, uniq } from '../lib/format.js'
import { getUser } from '../lib/auth.js'
import { getExecRole } from '../lib/role.js'
import { useApi } from '../live/useLive.js'
import { Bar } from '../lib/ui.jsx'
import Photos from '../components/Photos.jsx'
import { D_STATUS, PRIORITY, tag } from './design.jsx'

export { PRIORITY, tag }
export const isHead = () => getExecRole() === 'Execution Head'
export const X_STATUS = [['Not Started', 'gray'], ['Work In Progress', 'blue'], ['On Hold', 'amber'], ['Material Pending', 'amber'], ['Completed', 'green'], ['Delayed', 'red']]
export const MAT_STATUS = [['Required', 'red'], ['Ordered', 'amber'], ['Delivered', 'green']]
export const MR_STATUS = [['Pending Head Approval', 'amber'], ['Pending Approval', 'blue'], ['Approved', 'green'], ['PO Created', 'violet'], ['Rejected', 'red']]
const HO_STATUS = [['Submitted', 'amber'], ['Accepted', 'green'], ['Rejected', 'red']]
export const CATEGORIES = ['Sheet Material', 'Steel Material', 'Civil Material']
// How far a request has come: approval first, then the delivery stage Procurement records.
const STAGE = { 'Pending Head Approval': 5, 'Pending Approval': 10, Approved: 30, 'PO Created': 40, Ordered: 50, Processing: 60, Dispatched: 70, 'In Transit': 80, 'Reached Site': 100 }
export const deliveryPct = (m) => (m.status === 'Rejected' ? 0 : STAGE[m.deliveryStage] || STAGE[m.status] || 0)

const line = { padding: '9px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }
export function Block({ title, children }) { return <div style={{ padding: '14px 0 0' }}><div className="drawer-eyebrow">{title}</div>{children}</div> }
export const Log = ({ items }) => items.map((x, i) => <div key={i} style={line}><div style={{ fontWeight: 600 }}>{x.title}</div>{x.text && <div style={{ color: 'var(--mut)', whiteSpace: 'pre-wrap' }}>{x.text}</div>}<div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{x.by} · {dmyt(x.at)}</div></div>)
export const FileLine = ({ f }) => (
  <div style={{ ...line, display: 'flex', gap: 10, alignItems: 'center' }}>
    <div style={{ flex: 1, minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{f.name || f}</div>
    {f.id && <><button className="btn sm" onClick={() => openFile(f)}>Open</button><button className="btn sm" onClick={() => downloadFile(f)}>Download</button></>}
  </div>
)
function Comment({ path, extra, label = 'Write a comment…' }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    if (!text.trim() || busy) return
    setBusy(true)
    if (await act(() => api.post(path, { text, ...extra }), 'Comment sent')) setText('')
    setBusy(false)
  }
  return (
    <>
      <div className="field" style={{ marginTop: 10 }}><textarea rows={2} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <button className="btn sm" style={{ marginTop: 8 }} disabled={busy || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Send'}</button>
    </>
  )
}

/* ---- handovers from Sales ---- */
const clean = (rows) => rows.filter(([, v]) => v !== '' && v != null && v !== '—' && v !== false)
export function handoverSections(h) {
  const d = h.details || {}
  return [
    ['Client', clean([['Client', h.clientName], ['Contact', d.contact], ['Mobile', d.mobile], ['Alternate Mobile', d.altMobile], ['Email / WhatsApp', d.emailWhatsapp], ['Location', h.location], ['Site Address', d.siteAddress], ['Billing Name', d.billingName], ['Billing Address', d.billingAddress], ['GST Number', d.gst]])],
    ['Project', clean([['Type of Project', d.type], ['Size / Area', d.size], ['Design', [d.design3d && '3D', d.design2d && '2D'].filter(Boolean).join(' + ')], ['Transportation Client Scope', d.transportClientScope], ['Scaffolding Client Scope', d.scaffoldingClientScope], ['Lead Time', d.leadTime], ['Start Date', dmy(d.startDate)], ['Completion Date', dmy(d.completionDate)]])],
    ['Order', clean([['Order Value', inr(h.value)], ['Salesperson', h.salespersonName], ['Sales Manager', h.salesManager], ['Date of Order', dmy(d.dateOfOrder)], ['Proposal Ref', d.proposalRef], ['Lead ID', h.leadId], ['Signed By', d.signature]])],
  ].filter(([, r]) => r.length)
}
export function HandoverBody({ h, comment }) {
  return (
    <>
      {handoverSections(h).map(([t, rows]) => <Block key={t} title={t}>{rows.map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v">{v}</span></div>)}</Block>)}
      {h.attachments?.length > 0 && <Block title="Attachments">{h.attachments.map((f, i) => <FileLine key={f.id || i} f={f} />)}</Block>}
      {h.activity?.length > 0 && <Block title="Activity"><Log items={[...h.activity].reverse()} /></Block>}
      {comment && <Block title="Comment to Sales"><Comment path={`/execution/handovers/${h.ref}/comments`} label="Write to the salesperson…" /></Block>}
    </>
  )
}
export const handoverDialog = (h) => infoDialog({ title: `Handover ${h.ref}`, width: 720, body: <div style={{ maxHeight: '62vh', overflow: 'auto' }}><HandoverBody h={h} /></div>, foot: <button className="btn" onClick={() => printHandover(h)}>Print / PDF</button> })
const printHandover = (h) => printPage(`Handover ${h.ref}`, handoverSections(h).map(([t, r]) => `<h2>${esc(t)}</h2>${kv(r)}`).join(''))

const handovers = (nav) => {
  const accept = (h) => act(() => api.post(`/execution/handovers/${h.ref}/review`, { decision: 'Accepted' }), 'Handover accepted. Assign a team member to the new project.').then((r) => r && nav(`/execution/projects?open=${r.projectId}`))
  const reject = (h) => formDialog({
    title: `Reject ${h.ref}`, submitLabel: 'Reject handover', danger: true, message: `${h.clientName}. Sales is told the reason and can correct the order.`,
    fields: [{ k: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true }],
    onSubmit: async (v) => { await api.post(`/execution/handovers/${h.ref}/review`, { decision: 'Rejected', reason: v.reason }); saved('Handover rejected') },
  })
  const cfg = {
    title: 'Handovers', sub: 'Confirmed orders sent by Sales. Accept one to create its project.', path: '/execution/handovers', name: (h) => h.clientName || h.ref, empty: 'No handovers from Sales yet.',
    tabs: [['All'], ...HO_STATUS.map(([s]) => [s === 'Submitted' ? 'Pending' : s, (h) => h.status === s])],
    cols: ['Reference', 'Project', 'Client', 'Value', 'From (Sales)', 'Status', 'Received', 'Action'], dateOf: (h) => toISO(h.received || h.createdAt), filters: ['From', 'To'],
    row: (h) => [h.ref, { two: h.projectName || '—', sub: h.location }, h.clientName, inr(h.value), h.salespersonName && { av: h.salespersonName }, tag(HO_STATUS, h.status), dmyt(h.createdAt),
      { links: [[h.status === 'Submitted' ? 'Review' : 'View', () => cfg.open(h)], ...(h.projectId ? [['Project', () => nav(`/execution/projects?open=${h.projectId}`)]] : [])] }],
    details: (h) => clean([['Reference', h.ref], ['Status', tag(HO_STATUS, h.status)], ['Received', dmyt(h.createdAt)], ['Reviewed By', h.reviewedBy && `${h.reviewedBy} · ${dmyt(h.reviewedAt)}`], ['Reason', h.rejectReason]]),
    extra: (h) => <HandoverBody h={h} comment />,
    actions: (h) => [
      { label: 'Print / PDF', run: () => printHandover(h) }, h.status === 'Submitted' && { label: 'Reject', kind: 'danger-btn', run: () => reject(h) },
      h.status === 'Submitted' && { label: 'Accept & create project', kind: 'pri', run: () => accept(h) },
      h.projectId && { label: 'Open project', kind: 'pri', run: () => nav(`/execution/projects?open=${h.projectId}`) },
    ],
  }
  return cfg
}

/* ---- material requests ---- */
const mUrl = (m, step) => `/execution/materials/${m.ref}${step ? `/${step}` : ''}`
const qtyOf = (m) => (m.qty ? `${m.qty} ${m.unit || ''}`.trim() : '')
export const materialFields = [
  { k: 'category', label: 'Category', type: 'select', options: CATEGORIES }, { k: 'material', label: 'Material / item', required: true }, { k: 'spec', label: 'Specification' },
  { k: 'qty', label: 'Quantity', type: 'amount' }, { k: 'unit', label: 'Unit', placeholder: 'nos / sqft' }, { k: 'neededBy', label: 'Needed by', type: 'date' },
  { k: 'notes', label: 'Notes', type: 'textarea', wide: true }, { k: 'boq', label: 'BOQ files', type: 'files', wide: true },
]
const matVals = (m) => ({ ...Object.fromEntries(materialFields.map((f) => [f.k, m[f.k] ?? ''])), qty: m.qty || '', boq: m.boq || [], neededBy: toISO(m.neededBy) })
const approveMaterial = (m) => formDialog({
  title: `Approve ${m.ref}`, submitLabel: 'Approve & send to Procurement', module: 'execution', width: 720, message: `${m.projectName} · requested by ${m.requestedBy}. You can correct the details before approving.`,
  fields: materialFields, values: matVals(m), onSubmit: async (v) => { await api.post(mUrl(m, 'decision'), { ...v, decision: 'Approved' }); saved('Approved and sent to Procurement') },
})
const rejectMaterial = (m) => formDialog({
  title: `Reject ${m.ref}`, submitLabel: 'Reject request', danger: true, message: `${m.material} · ${m.projectName}`, fields: [{ k: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true }],
  onSubmit: async (v) => { await api.post(mUrl(m, 'decision'), { decision: 'Rejected', reason: v.reason }); saved('Request rejected') },
})
export const boqDialog = (m) => formDialog({
  title: `BOQ for ${m.ref}`, submitLabel: 'Save BOQ', module: 'execution', message: m.material, fields: [{ k: 'boq', label: 'BOQ files', type: 'files', wide: true }], values: { boq: m.boq || [] },
  onSubmit: async (v) => { await api.patch(mUrl(m), { boq: v.boq || [] }); saved('BOQ saved') },
})
export const materialDetails = (m) => clean([
  ['Request', m.ref], ['Project', m.projectName], ['Handover Ref', m.handoverRef], ['Category', m.category], ['Material', m.material], ['Specification', m.spec], ['Quantity', qtyOf(m)], ['Needed By', dmy(m.neededBy)],
  ['Requested By', `${m.requestedBy || ''} · ${dmy(m.requestedDate)}`], ['Status', tag(MR_STATUS, m.status)], ['Reason', m.rejectReason], ['Purchase Order', m.poRef], ['Delivery Stage', m.deliveryStage], ['Notes', m.notes],
])
export const MaterialExtra = ({ m }) => (
  <>
    {m.status !== 'Rejected' && <Block title="Delivery progress"><Bar pct={deliveryPct(m)} color={deliveryPct(m) === 100 ? '#16a34a' : '#2563eb'} /></Block>}
    {m.boq?.length > 0 && <Block title="BOQ">{m.boq.map((f) => <FileLine key={f.id} f={f} />)}</Block>}
    <Block title="History"><Log items={[...(m.statusLog || [])].reverse().map((s) => ({ title: s.to, text: s.note, by: s.by, at: s.at }))} /></Block>
  </>
)
const materials = () => {
  const cfg = {
    title: 'Material Requests', sub: 'Requests from site. Approve them to send them to Procurement.', path: '/execution/materials', name: (m) => m.material, empty: 'No material requests yet.',
    tabs: [['All'], ['To Approve', (m) => m.status === 'Pending Head Approval'], ...MR_STATUS.slice(1).map(([s]) => [s, (m) => m.status === s])],
    filters: [{ label: 'All projects', options: (l) => uniq(l.map((m) => m.projectName)), match: (m, v) => m.projectName === v }, { label: 'All categories', options: () => CATEGORIES, match: (m, v) => m.category === v }],
    cols: ['Ref', 'Project', 'Category', 'Material', 'Qty', 'BOQ', 'Requested', 'Status', 'PO', 'Action'],
    row: (m) => [m.ref, m.projectName, m.category, { two: m.material, sub: m.spec }, qtyOf(m), m.boq?.length ? { file: m.boq[0], open: () => openFile(m.boq[0]) } : '', { two: m.requestedBy || '—', sub: dmy(m.requestedDate) }, tag(MR_STATUS, m.status), m.poRef,
      { links: [[m.status === 'Pending Head Approval' ? 'Review' : 'History', () => cfg.open(m)]] }],
    details: materialDetails, extra: (m) => <MaterialExtra m={m} />,
    canDelete: (m) => ['Pending Head Approval', 'Pending Approval'].includes(m.status),
    actions: (m) => (m.status === 'Pending Head Approval' ? [{ label: 'Reject', kind: 'danger-btn', run: () => rejectMaterial(m) }, { label: 'Edit & Approve', kind: 'pri', run: () => approveMaterial(m) }] : []),
  }
  return cfg
}

/* ---- daily site updates ---- */
export const workOf = (r) => [(r.todaysWork || []).join(', '), r.notes].filter(Boolean).join(' — ') || r.workCompleted || ''
export const planOf = (r) => [(r.tomorrowPlan || []).join(', '), r.tomorrowNotes].filter(Boolean).join(' — ')
export const reportDetails = (r) => clean([
  ['Site', r.projectName], ['Client', r.clientName], ['Location', r.location], ['Engineer', r.engineerName], ['Date', dmyt(r.createdAt)], ['Project Status', tag(X_STATUS, r.status)],
  ["Today's Work", workOf(r)], ['Work Completed', r.workCompleted], ["Tomorrow's Plan", planOf(r)], ['Material Required', r.materialRequired], ['Material Status', r.materialRequired && tag(MAT_STATUS, r.materialStatus)], ['Issues', r.issues], ['Remarks', r.remarks],
])
const plainOf = (v) => v?.tag || v
export const printReports = (title, info, list) => printPage(title, `${info ? kv(info) : ''}${list.map((r) => `<h2>${esc(dmyt(r.createdAt))} · ${esc(r.engineerName)}</h2>${tableHtml(['', ''], reportDetails(r).filter(([k]) => !['Site', 'Client', 'Location', 'Engineer', 'Date'].includes(k)).map(([k, v]) => [k, plainOf(v)]))}`).join('') || '<p>No updates yet.</p>'}`)
export function ReportExtra({ r }) {
  const project = useApi(`/execution/projects/${r.projectId}`).data?.project
  const said = (project?.comments || []).filter((c) => c.reportId === r.id)
  return (
    <>
      {r.photos?.length > 0 && <Block title={`Site visit photos (${r.photos.length})`}><Photos list={r.photos} /></Block>}
      {r.materialHistory?.length > 0 && <Block title="Material log"><Log items={r.materialHistory.map((h) => ({ title: `${h.from} → ${h.to}`, by: h.by, at: h.at }))} /></Block>}
      {project && <Block title="Comments & instructions"><Log items={said.map((c) => ({ title: c.text, by: c.by, at: c.at }))} /><Comment path={`/execution/projects/${r.projectId}/comments`} extra={{ reportId: r.id }} label={isHead() ? 'Add an instruction for the engineer…' : 'Reply to the Execution Head…'} /></Block>}
    </>
  )
}
export const reportActions = (nav) => (r) => [
  { label: 'Download PDF', run: () => printReports(`Daily update ${dmy(r.date)}`, [['Project', r.projectName], ['Client', r.clientName], ['Location', r.location], ['Engineer', r.engineerName]], [r]) },
  ...(isHead() && r.materialRequired ? MAT_STATUS.filter(([s]) => s !== r.materialStatus).map(([s]) => ({ label: `Mark ${s}`, run: () => act(() => api.post(`/execution/daily-reports/${r.id}/material`, { status: s }), `Material marked ${s.toLowerCase()}`) })) : []),
  { label: 'Full site history', run: () => nav(`/execution/${isHead() ? 'projects' : 'my-sites'}?open=${r.projectId}`) },
]
const dailyReports = (nav) => ({
  title: 'Daily Reports', sub: 'Updates submitted from every site', path: '/execution/daily-reports', name: (r) => r.projectName, empty: 'No daily updates have been submitted yet.', canDelete: () => true,
  filters: [
    { label: 'All engineers', options: (l) => uniq(l.map((r) => r.engineerName)), match: (r, v) => r.engineerName === v }, { label: 'All sites', options: (l) => uniq(l.map((r) => r.projectName)), match: (r, v) => r.projectName === v },
    { label: 'All statuses', options: () => X_STATUS.map((s) => s[0]), match: (r, v) => r.status === v }, 'From', 'To',
  ],
  dateOf: (r) => toISO(r.date), cols: ['Date', 'Site', 'Engineer', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'],
  row: (r) => [dmyt(r.createdAt), { two: r.projectName, sub: r.location }, r.engineerName && { av: r.engineerName }, workOf(r), planOf(r), r.materialRequired ? tag(MAT_STATUS.map(([s, k]) => [`${r.materialRequired}: ${s}`, k]), `${r.materialRequired}: ${r.materialStatus}`) : '', tag(X_STATUS, r.status), r.photos?.length ? String(r.photos.length) : ''],
  details: reportDetails, extra: (r) => <ReportExtra r={r} />, actions: reportActions(nav),
})

/* ---- design requests raised by Execution ---- */
function DesignFiles({ r }) {
  const list = (useApi(`/execution/design-requests/${r.id}/files`).data || []).filter((s) => s.file)
  const done = ['Approved', 'Completed'].includes(r.status)
  return (
    <>
      {r.attachments?.length > 0 && <Block title="Reference files">{r.attachments.map((f) => <FileLine key={f.id} f={f} />)}</Block>}
      {done && r.approvedFiles?.length > 0 && <Block title="Approved design files">{r.approvedFiles.map((f) => <FileLine key={f.id} f={f} />)}</Block>}
      {!done && list.length > 0 && <Block title="Files under review">{list.map((s) => <FileLine key={s.id} f={s.file} />)}</Block>}
      <Block title="History"><Log items={[...(r.history || [])].reverse().map((h) => ({ ...h, text: h.desc }))} /></Block>
    </>
  )
}
const designRequests = () => {
  const cfg = {
    title: 'Design Requests', sub: 'Drawings requested from the Design Team', path: '/execution/design-requests', newLabel: 'New Design Request', newTo: '/execution/new-design-request', name: (r) => r.projectName, empty: 'No design requests yet.',
    tabs: [['All'], ['Pending', (r) => !['Approved', 'Completed', 'Rejected'].includes(r.status)], ['Approved', (r) => ['Approved', 'Completed'].includes(r.status)]],
    cols: ['Request ID', 'Handover Ref', 'Project', 'Scope', 'Raised', 'Status', 'Action'],
    row: (r) => [r.id, r.handoverRef, { two: r.projectName, sub: r.clientName }, r.designType, { two: r.requestedBy || '—', sub: dmy(r.createdAt) }, tag(D_STATUS, r.status), { links: [['View', () => cfg.open(r)]] }],
    details: (r) => clean([['Request ID', r.id], ['Client', r.clientName], ['Project Type', r.projectType], ['Design Requirement', r.designType], ['Additional Details', r.notes], ['Priority', tag(PRIORITY, r.priority)], ['Status', tag(D_STATUS, r.status)], ['Designer', r.assignedDesigner], ['Due Date', dmy(r.dueDate)], ['Handover / Project Ref', r.handoverRef], ['Raised By', `${r.requestedBy} · ${dmyt(r.createdAt)}`]]),
    extra: (r) => <DesignFiles r={r} />,
  }
  return cfg
}
export const mine = (name) => name === getUser()?.name
export default { handovers, 'material-requests': materials, 'daily-reports': dailyReports, 'design-requests': designRequests }
