// Execution tables: handovers, material requests, daily reports and design requests, with the
// dialogs and details that other Execution pages share.
import { useState } from 'react'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, infoDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile, printPage, kv, tableHtml, esc } from '../lib/files.js'
import { dmy, dmyt, inr, toISO, uniq } from '../lib/format.js'
import { connected, personIn } from '../lib/department.js'
import { getExecRole } from '../lib/role.js'
import { useInbox } from '../lib/inbox.js'
import { viewOnly } from '../lib/viewing.js'
import { useApi } from '../live/useLive.js'
import { Bar, Tag } from '../lib/ui.jsx'
import Photos from '../components/Photos.jsx'
import { PRIORITY as D_PRIORITY, statusTag, headRemark, tag } from './design.jsx'

export { tag }
export const PRIORITY = D_PRIORITY.filter(([p]) => p !== 'Normal').reverse() // Low … Urgent
export const isHead = () => getExecRole() === 'Execution Head'
export const X_STATUS = [['Not Started', 'gray'], ['Work In Progress', 'blue'], ['On Hold', 'amber'], ['Material Pending', 'amber'], ['Completed', 'green'], ['Delayed', 'red']]
export const MAT_STATUS = [['Required', 'red'], ['Ordered', 'amber'], ['Delivered', 'green']]
export const MR_STATUS = [['Pending Head Approval', 'amber'], ['Pending Approval', 'blue'], ['Approved', 'green'], ['PO Created', 'violet'], ['Rejected', 'red']]
const waiting = (h) => ['Submitted', 'Under Review'].includes(h.status)
const HO_STATUS = [['Submitted', 'amber'], ['Under Review', 'blue'], ['Accepted', 'green'], ['Rejected', 'red']]
export const CATEGORIES = ['Sheet Material', 'Steel Material', 'Civil Material']
// How far a request has come: approval first, then the delivery stage Procurement records.
const STAGE = { 'Pending Head Approval': 0, 'Pending Approval': 10, Approved: 30, 'PO Created': 40, Ordered: 50, Processing: 60, Dispatched: 70, 'In Transit': 80, 'Reached Site': 100 }
export const deliveryPct = (m) => (m.status === 'Rejected' ? 0 : STAGE[m.deliveryStage] || STAGE[m.status] || 0)

const kindOf = (s) => tag(X_STATUS, s).k
export const StatusCell = ({ p }) => <span style={{ display: 'inline-flex', gap: 6 }}><Tag text={p.status} kind={kindOf(p.status)} />{p.overdue && p.status !== 'Delayed' && <Tag text="Delayed (overdue)" kind="red" />}</span>
export const LastUpdate = ({ p }) => (p.updatedToday ? <span style={{ color: '#16a34a', fontWeight: 700 }}>Today</span> : dmy(p.lastUpdate))

export const Notice = ({ children, action, onAction }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: '#fffbeb', color: '#854d0e', border: '1px solid #fde68a', borderRadius: 12, padding: '12px 16px', marginBottom: 16, fontSize: 13.5, fontWeight: 600 }}>
    <span>{children}</span><button data-edit className="btn sm" onClick={onAction}>{action}</button>
  </div>
)

const line = { padding: '9px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }
export function Block({ title, children }) { return <div style={{ padding: '14px 0 0' }}><div className="drawer-eyebrow">{title}</div>{children}</div> }
export const Log = ({ items }) => items.map((x, i) => <div key={i} style={line}><div style={{ fontWeight: 600 }}>{x.title}</div>{x.text && <div style={{ color: 'var(--mut)', whiteSpace: 'pre-wrap' }}>{x.text}</div>}<div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{x.by} · {dmyt(x.at)}</div></div>)
export const FileLine = ({ f }) => (
  <div style={{ ...line, display: 'flex', gap: 10, alignItems: 'center' }}>
    <div style={{ flex: 1, minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{f.name || f}</div>
    {f.id && <><button className="btn sm" onClick={() => openFile(f)}>Open</button><button className="btn sm" onClick={() => downloadFile(f)}>Download</button></>}
  </div>
)
export function Comment({ path, extra, label = 'Write a comment…' }) {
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
      <div data-edit className="field" style={{ marginTop: 10 }}><textarea rows={2} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <button data-edit className="btn sm" style={{ marginTop: 8 }} disabled={busy || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Send'}</button>
    </>
  )
}

/* ---- handovers from Sales ---- */
const clean = (rows) => rows.filter(([, v]) => v !== '' && v != null && v !== '—' && v !== false)
const all = (rows) => rows.map(([k, v]) => [k, v === '' || v == null || v === false ? '—' : v])
export function handoverSections(h) {
  const d = h.details || {}
  return [
    ['1. Client & Project Details', all([['Lead ID', h.leadId], ['Client Name', h.clientName], ['Project Location', h.location], ['Contact Details', d.contact], ['Billing Name', d.billingName], ['Mobile Number', d.mobile], ['Alternate Mobile', d.altMobile], ['GST Number', d.gst], ['Email / WhatsApp', d.emailWhatsapp],
      ['Salesperson', h.salespersonName], ['Sales Manager', h.salesManager], ['Date of Order', dmy(d.dateOfOrder)], ['Proposal Ref No', d.proposalRef], ['Site Address', d.siteAddress], ['Billing Address', d.billingAddress], ...(d.mapLink ? [['Location Map', <a key="m" className="link" href={/^https?:/i.test(d.mapLink) ? d.mapLink : undefined} target="_blank" rel="noreferrer">Open map</a>]] : [])])],
    ['2. Scope of Work', all([['Type of Project', d.type], ['Project Size / Area', d.size], ...(Number(d.length) ? [['Length x Width', `${d.length} x ${d.width || '-'} ${d.unit || 'ft'}`]] : []), ['Design', [d.design3d && '3D', d.design2d && '2D'].filter(Boolean).join(' + ') || 'None'], ['Transportation: Client Scope', d.transportClientScope], ['Scaffolding: Client Scope', d.scaffoldingClientScope]])],
    ['3. Timeline & Delivery', all([['Tentative Start', dmy(d.startDate)], ['Tentative Completion', dmy(d.completionDate)], ['Lead Time Promised', d.leadTime], ...(h.priority || d.priority ? [['Priority', h.priority || d.priority]] : [])])],
    ['4. Pricing & Payment Terms', [['Quoted Price', inr(h.value)], ...(d.paymentTerms || []).map((m) => [m.term || 'Milestone', `${m.percentage || 0}% · ${inr(m.value)}`])]],
    ['5 & 6. Confirmations', all([['Site Engineer Visit', d.siteEngineerVisit ? 'Completed' : 'Not completed'], ['Salesperson Declaration', d.declaration ? 'Confirmed' : 'Not confirmed'], ['Signed By', d.signature]])],
  ]
}
export function HandoverBody({ h, comment }) {
  return (
    <>
      {handoverSections(h).map(([t, rows]) => <Block key={t} title={t}>{rows.map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v">{v}</span></div>)}</Block>)}
      <Block title={`Attachments (${h.attachments?.length || 0})`}>{h.attachments?.length ? h.attachments.map((f, i) => <FileLine key={f.id || i} f={f} />) : <p className="page-sub">No attachments.</p>}</Block>
      {h.activity?.length > 0 && <Block title="Activity"><Log items={[...h.activity].reverse()} /></Block>}
      {comment && <Block title="Comment to Sales"><Comment path={`/execution/handovers/${h.ref}/comments`} label="Write to the salesperson…" /></Block>}
    </>
  )
}
export const handoverDialog = (h) => infoDialog({ title: `${h.ref} · ${h.projectName || ''}`, width: 720, body: <div style={{ maxHeight: '62vh', overflow: 'auto' }}><HandoverBody h={h} /></div>, foot: <button className="btn" onClick={() => printHandover(h)}>Print / PDF</button> })
// The list of the Execution Portal leaves out the history and what Sales wrote.
function WholeHandover({ h }) {
  const { data } = useApi(`/execution/handovers/${encodeURIComponent(h.ref)}`)
  return <HandoverBody h={data || h} comment />
}
const printHandover = (h) => printPage(`Handover ${h.ref}`, handoverSections(h).map(([t, r]) => `<h2>${esc(t)}</h2>${kv(r.map(([k, v]) => [k, v?.props ? v.props.href : v]))}`).join(''))

const handovers = (nav) => {
  const accept = (h) => act(() => api.post(`/execution/handovers/${h.ref}/review`, { decision: 'Accepted' }), 'Handover accepted. Assign an engineer to the new project.').then((r) => r && nav(`/execution/projects?open=${r.projectId}`))
  const reject = (h) => formDialog({
    title: `Reject ${h.ref}`, submitLabel: 'Reject handover', danger: true, message: `${h.clientName}. Sales is told the reason and can correct the order.`,
    fields: [{ k: 'reason', label: 'Reason', type: 'textarea', placeholder: 'Add a note for the Sales team', required: true, wide: true }],
    onSubmit: async (v) => { await api.post(`/execution/handovers/${h.ref}/review`, { decision: 'Rejected', reason: v.reason }); saved('Handover rejected') },
  })
  const cfg = {
    title: 'Handovers', sub: (l) => { const n = l.filter(waiting).length; return `Project handovers received from the Sales team${n ? ` · ${n} pending` : ''}` }, path: '/execution/handovers', name: (h) => h.clientName || h.ref, empty: 'No handovers from Sales yet.',
    tabs: [['All'], ...HO_STATUS.map(([s]) => [s === 'Submitted' ? 'Pending' : s, (h) => h.status === s])].filter(([l]) => l !== 'Under Review' || connected('execution')),
    cols: ['Reference', 'Project', 'Client', 'Value', 'From (Sales)', 'Status', 'Received', 'Action'], dateOf: (h) => toISO(h.received || h.createdAt), filters: ['From', 'To'],
    row: (h) => [{ two: h.ref, sub: (h.attachmentCount ?? h.attachments?.length) ? `📎 ${h.attachmentCount ?? h.attachments.length}` : '' }, { two: h.projectName || '—', sub: h.location }, h.clientName, inr(h.value), h.salespersonName && { av: h.salespersonName }, tag(HO_STATUS, h.status), dmyt(h.createdAt),
      { links: [[waiting(h) ? 'Review' : 'View', () => cfg.open(h)], ...(h.projectId ? [['Project', () => nav(`/execution/projects?open=${h.projectId}`)]] : [])] }],
    details: (h) => clean([['Reference', h.ref], ['Status', tag(HO_STATUS, h.status)], ['Received', dmyt(h.createdAt)], ['Reviewed By', h.reviewedBy && `${h.reviewedBy} · ${dmyt(h.reviewedAt)}`], ['Reason', h.rejectReason]]),
    extra: (h) => <WholeHandover h={h} />,
    actions: (h) => [
      { label: 'Print / PDF', run: () => printHandover(h) }, waiting(h) && { label: 'Reject', kind: 'danger-btn', run: () => reject(h) },
      waiting(h) && { label: 'Accept & create project', kind: 'pri', run: () => accept(h) },
      h.projectId && { label: 'Open project', kind: 'pri', run: () => nav(`/execution/projects?open=${h.projectId}`) },
    ],
  }
  return cfg
}

/* ---- material requests ---- */
const mUrl = (m, step) => `/execution/materials/${m.ref}${step ? `/${step}` : ''}`
const qtyOf = (m) => (m.qty ? `${m.qty} ${m.unit || ''}`.trim() : '')
export const materialFields = [
  { k: 'category', label: 'Category', type: 'select', options: CATEGORIES }, { k: 'material', label: 'Material / item', required: true, placeholder: 'e.g. PU insulated roof sheet' }, { k: 'spec', label: 'Specification', placeholder: 'e.g. 40mm, Blue' },
  { k: 'qty', label: 'Quantity', type: 'amount' }, { k: 'unit', label: 'Unit', placeholder: 'nos / sqft' }, { k: 'neededBy', label: 'Needed by', type: 'date' },
  { k: 'notes', label: 'Notes', type: 'textarea', wide: true, placeholder: 'Any detail for the purchase team' }, { k: 'boq', label: 'BOQ (Excel / PDF)', type: 'files', wide: true, accept: '.xls,.xlsx,.pdf' },
]
const matVals = (m) => ({ ...Object.fromEntries(materialFields.map((f) => [f.k, m[f.k] ?? ''])), qty: m.qty || '', boq: m.boq || [], neededBy: toISO(m.neededBy) })
const approveMaterial = (m) => formDialog({
  title: `Review request · ${m.ref}`, submitLabel: 'Approve & forward', module: 'execution', width: 720, message: `${m.projectName} · requested by ${m.requestedBy}. You can correct the details before approving.`,
  fields: materialFields, values: matVals(m), onSubmit: async (v) => { await api.post(mUrl(m, 'decision'), { ...v, decision: 'Approved', _was: matVals(m) }); saved('Approved and sent to Procurement') },
})
const rejectMaterial = (m) => formDialog({
  title: `Reject ${m.ref}`, submitLabel: 'Confirm reject', danger: true, message: `${m.material} · ${m.projectName}`, fields: [{ k: 'reason', label: 'Reason for rejection', type: 'textarea', placeholder: 'Why is this request rejected?', required: true, wide: true }],
  onSubmit: async (v) => { await api.post(mUrl(m, 'decision'), { decision: 'Rejected', reason: v.reason }); saved('Request rejected') },
})
export const mrTag = (m) => ({ tag: m.status === 'Pending Head Approval' ? 'Awaiting approval' : m.deliveryStage || m.status, k: tag(MR_STATUS, m.status).k })
export const mrProgress = (m) => (['Rejected', 'Pending Head Approval'].includes(m.status) ? '' : `${deliveryPct(m)}%${m.deliveryStage === 'Reached Site' ? ' · reached site' : ''}`)
export const materialDetails = (m) => clean([
  ['Request', m.ref], ['Project', m.projectName], ['Handover Ref', m.handoverRef], ['Category', m.category], ['Material', m.material], ['Specification', m.spec], ['Quantity', qtyOf(m)], ['Needed By', dmy(m.neededBy)],
  ['Requested By', `${m.requestedBy || ''} · ${dmy(m.requestedDate)}`], ['Status', mrTag(m)], ['Reason', m.rejectReason], ['Purchase Order', m.poRef], ['Delivery Stage', m.deliveryStage], ['Notes', m.notes],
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
    title: 'Material Requests', sub: 'Review team requests, then approve and forward to Procurement, or reject',
    notice: (l, show) => { const n = l.filter((m) => m.status === 'Pending Head Approval').length; return n > 0 && <Notice action="Review now" onAction={() => show(1)}>{n} request{n > 1 ? 's' : ''} from your team awaiting your approval</Notice> }, path: '/execution/materials', name: (m) => m.material, empty: 'No material requests yet.',
    tabs: [['All'], ['To Approve', (m) => m.status === 'Pending Head Approval'], ...MR_STATUS.slice(1).map(([s]) => [s, (m) => m.status === s])],
    filters: [{ label: 'All projects', options: (l) => uniq(l.map((m) => m.projectName)), match: (m, v) => m.projectName === v }, { label: 'All categories', options: () => CATEGORIES, match: (m, v) => m.category === v }],
    cols: ['Ref', 'Project', 'Category', 'Material', 'Qty', 'BOQ', 'Requested', 'Status', 'PO', 'Action'],
    row: (m) => [m.ref, { two: m.projectName, sub: m.handoverRef }, m.category, { two: m.material, sub: [m.spec, m.status === 'Rejected' && m.rejectReason && `Rejected: ${m.rejectReason}`].filter(Boolean).join(' · ') }, qtyOf(m), m.boq?.length ? { file: m.boq[0], open: () => openFile(m.boq[0]) } : '', { two: dmy(m.requestedDate), sub: m.requestedBy }, { stack: [mrTag(m), mrProgress(m)] }, m.poRef,
      { links: [[m.status === 'Pending Head Approval' ? 'Review' : 'History', () => cfg.open(m)]] }],
    status: mrTag, details: materialDetails, extra: (m) => <MaterialExtra m={m} />,
    canDelete: (m) => ['Pending Head Approval', 'Pending Approval'].includes(m.status),
    actions: (m) => (m.status === 'Pending Head Approval' ? [{ label: 'Reject', kind: 'danger-btn', run: () => rejectMaterial(m) }, { label: 'Review & approve', kind: 'pri', run: () => approveMaterial(m) }] : []),
  }
  return cfg
}

/* ---- daily site updates ---- */
export const workOf = (r) => [(r.todaysWork || []).join(', '), r.notes].filter(Boolean).join(' — ') || r.workCompleted || ''
export const planOf = (r) => [(r.tomorrowPlan || []).join(', '), r.tomorrowNotes].filter(Boolean).join(' — ')
export const reportDetails = (r) => clean([
  ['Site', r.projectName], ['Client', r.clientName], ['Location', r.location], ['Engineer', r.engineerName], ['Date', dmyt(r.createdAt)], ['Project Status', tag(X_STATUS, r.status)],
  ["Today's Work", workOf(r)], ['Work Completed Today', r.workCompleted], ["Tomorrow's Work Plan", planOf(r)], ['Material Required', r.materialRequired], ['Material Status', r.materialRequired && tag(MAT_STATUS, r.materialStatus)], ['Issues or Challenges', r.issues], ['Additional Remarks', r.remarks],
])
const plainOf = (v) => v?.tag || v
export const printReports = (title, info, list) => printPage(title, `${info ? kv(info) : ''}${list.map((r) => `<h2>${esc(dmyt(r.createdAt))} · ${esc(r.engineerName)}</h2>${tableHtml(['', ''], reportDetails(r).filter(([k]) => !['Site', 'Client', 'Location', 'Engineer', 'Date'].includes(k)).map(([k, v]) => [k, plainOf(v)]))}`).join('') || '<p>No updates yet.</p>'}`)
const ROWS = [["Today's Work Progress", workOf], ['Work Completed Today', (r) => r.workCompleted], ["Tomorrow's Work Plan", planOf], ['Material Required', (r) => (r.materialRequired ? `${r.materialRequired} (${r.materialStatus})` : '')], ['Issues or Challenges', (r) => r.issues], ['Additional Remarks', (r) => r.remarks], ['Status', (r) => r.status]]
function Compare({ r, prev }) {
  const cell = { padding: '8px 10px', fontSize: 13, verticalAlign: 'top', whiteSpace: 'pre-wrap', borderBottom: '1px solid var(--line2)' }
  return (
    <>
      <div className="tbl-wrap" style={{ marginTop: 10 }}><table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['', `Previous · ${dmy(prev.date)}`, `This update · ${dmy(r.date)}`].map((h) => <th key={h} style={{ ...cell, textAlign: 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{ROWS.map(([k, f]) => <tr key={k}><td style={{ ...cell, fontWeight: 700 }}>{k}</td><td style={cell}>{f(prev) || '—'}</td><td style={cell}>{f(r) || '—'}</td></tr>)}</tbody>
      </table></div>
      {prev.photos?.length > 0 && <Block title={`Previous update photos (${dmy(prev.date)})`}><Photos list={prev.photos} /></Block>}
    </>
  )
}
export function ReportExtra({ r }) {
  const { project, reports = [] } = useApi(`/execution/projects/${r.projectId}`).data || {}
  const [compare, setCompare] = useState(false)
  const prev = reports.filter((x) => x.id !== r.id && new Date(x.createdAt) < new Date(r.createdAt))[0]
  const said = (project?.comments || []).filter((c) => c.reportId === r.id)
  return (
    <>
      {prev && <label className="chk" style={{ marginTop: 14 }}><input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} /> <span>Compare with previous update ({dmy(prev.date)})</span></label>}
      {compare && prev && <Compare r={r} prev={prev} />}
      {r.photos?.length > 0 && <Block title={`Site visit photos (${r.photos.length})`}><Photos list={r.photos} /></Block>}
      {r.materialHistory?.length > 0 && <Block title="Material log"><Log items={r.materialHistory.map((h) => ({ title: `${h.from} → ${h.to}`, by: h.by, at: h.at }))} /></Block>}
      {project && <Block title="Comments & Instructions">{!said.length && <p className="page-sub">No comments on this update yet.</p>}<Log items={said.map((c) => ({ title: c.text, by: c.by, at: c.at }))} /><Comment path={`/execution/projects/${r.projectId}/comments`} extra={{ reportId: r.id }} label={isHead() ? 'Add an instruction for the engineer…' : 'Reply to the Execution Head…'} /></Block>}
    </>
  )
}
export const reportActions = (nav) => (r) => [
  { label: 'Download PDF', run: () => printReports(`Daily update ${dmy(r.date)}`, [['Project', r.projectName], ['Client', r.clientName], ['Location', r.location], ['Engineer', r.engineerName]], [r]) },
  ...(isHead() && r.materialRequired ? MAT_STATUS.filter(([s]) => s !== r.materialStatus).map(([s]) => ({ label: `Mark ${s}`, run: () => act(() => api.post(`/execution/daily-reports/${r.id}/material`, { status: s }), `Material marked ${s.toLowerCase()}`) })) : []),
  { label: 'Full site history', run: () => nav(`/execution/${isHead() ? 'projects' : 'my-sites'}?open=${r.projectId}`) },
]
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
const outcome = (r) => (['Rejected', 'Revision'].includes(r.status) && headRemark(r) ? `${r.status === 'Rejected' ? 'Rejected' : 'Changes requested'}: ${headRemark(r)}` : '')
// What the Design team did since this person last looked.
function DesignNews() {
  const { items, markOne } = useInbox(viewOnly() && connected('execution') ? null : 'execution')
  const news = items.filter((n) => !n.read && /design-requests/.test(n.link || ''))
  return news.length > 0 && <Notice action="Mark read" onAction={() => news.forEach(markOne)}>{news.length} design update(s) from the Design team: {news.slice(0, 2).map((n) => n.title).join(', ')}</Notice>
}
const designRequests = () => {
  const cfg = {
    title: 'Design Requests', sub: 'Raise design requirements to the Design team and track approvals', path: '/execution/design-requests', newLabel: 'New Design Request', newTo: '/execution/new-design-request', notice: () => <DesignNews />, name: (r) => r.projectName, empty: 'No design requests yet. Raise one: it goes straight to the Design Head.',
    tabs: [['All'], ['Pending', (r) => !['Approved', 'Completed', 'Rejected'].includes(r.status)], ['Approved', (r) => ['Approved', 'Completed'].includes(r.status)]],
    cols: ['Request ID', 'Project', 'Project Type', 'Design Requirement', 'Priority', 'Due', 'Assigned Designer', 'Requested', 'Status', 'Action'],
    row: (r) => [{ two: r.id, sub: r.handoverRef }, { two: r.projectName, sub: r.clientName }, r.projectType, { two: r.designType, sub: outcome(r) }, tag(D_PRIORITY, r.priority), dmy(r.dueDate), r.assignedDesigner || 'Unassigned', { two: dmy(r.createdAt), sub: r.requestedBy }, statusTag(r),
      { links: [['View', () => cfg.open(r)], ...(r.approvedFiles?.[0]?.id ? [['Download', () => downloadFile(r.approvedFiles[0])]] : [])] }],
    status: statusTag,
    details: (r) => clean([['Request ID', r.id], ['Client / Customer', r.clientName], ['Project Type', r.projectType], ['Design Requirement', r.designType], ['Additional Details', r.description || r.notes], ['Priority', tag(D_PRIORITY, r.priority)], ['Status', statusTag(r)], [r.status === 'Rejected' ? 'Rejected' : 'Changes Requested', outcome(r) && headRemark(r)], ['Assigned Designer', r.assignedDesigner || 'Unassigned'], ['Due Date', dmy(r.dueDate)], ['Handover / Project Ref', r.handoverRef],
      ['Requested', `${r.requestedBy} · ${dmyt(r.createdAt)}`], ['Approved By', ['Approved', 'Completed'].includes(r.status) && `${r.approvedBy || 'Design Head'}${r.approvedDate ? ` on ${dmy(r.approvedDate)}` : ''}`]]),
    extra: (r) => <DesignFiles r={r} />,
  }
  return cfg
}
export const mine = (name) => name === personIn('execution')?.name
export default { handovers, 'material-requests': materials, 'design-requests': designRequests }
