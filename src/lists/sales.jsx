// Sales tables. Columns follow the original Sales portals; all figures come from the records.
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog, infoDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile, pickAndUpload, printPage, kv, tableHtml, esc } from '../lib/files.js'
import { dmy, dmyt, inr, short, num, uniq, toISO, todayISO } from '../lib/format.js'
import { getSalesRole } from '../lib/role.js'
import { LEAD_STATUS, SOURCES, DESIGN_REQ } from '../forms/sales.js'
import { useApi } from '../live/useLive.js'
import { HandoverSignIn } from '../components/PortalLogin.jsx'
import OrderDepartments, { sendHandover, sendToDesign, wantsDesign } from '../components/OrderDepartments.jsx'
import { connected } from '../lib/department.js'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { viewOnly } from '../lib/viewing.js'
import { sameText as same } from '../components/ListPage.jsx'

const unassigned = (m) => !m || /unassigned/i.test(m)
const sum = (rows, k) => rows.reduce((s, r) => s + num(r[k]), 0)
const pick = (label, get) => ({ label, options: (recs) => uniq(recs.map(get)), match: (r, v) => same(get(r), v) })
const CLOSED = ['ORDER CONFIRMED', 'PAYMENT COLLECTION', 'COMPLETED', 'JUNK', 'LOST']
const url = (p, id) => `${p}/${encodeURIComponent(id)}`

// Where a lead's follow-up stands: a lead without a date counts as overdue, as in the original portals.
const followState = (l) => (l.followUpDone ? 'completed' : !toISO(l.followUp) || new Date(l.followUp).getTime() < Date.now() ? 'overdue' : 'upcoming')
export function followUpDialog(lead) {
  formDialog({
    title: `${followState(lead) === 'completed' ? 'New follow-up' : 'Follow-up'}: ${lead.name}`, submitLabel: 'Save Follow-up',
    fields: [
      { k: 'remark', label: "Remarks (client's response / discussion outcome)", type: 'textarea', required: true, wide: true, placeholder: 'e.g., Talked to client, they requested pricing details...' },
      { k: 'none', label: 'No further follow-up required, mark as Completed', type: 'check', wide: true },
      { k: 'date', label: 'Follow-up Date', type: 'date', required: true, min: todayISO(), minMessage: 'The date cannot be in the past', show: (v) => !v.none },
      { k: 'time', label: 'Time', type: 'time', required: true, show: (v) => !v.none },
    ],
    onSubmit: async (v) => {
      await api.post(`${url('/sales/leads', lead.id)}/follow-up`, { remark: v.remark, none: !!v.none, next: v.none ? '' : `${v.date}T${v.time}` })
      saved(v.none ? 'Follow-up marked as completed' : 'Follow-up saved')
    },
  })
}

// A call that has fallen due is announced once per lead while the tab is open.
const reminded = new Set()
function remindCalls(leads) {
  const due = leads.filter((l) => l.status !== 'JUNK' && !theirs(l) && followState(l) === 'overdue' && !reminded.has(l.id))
  if (!due.length) return
  due.forEach((l) => reminded.add(l.id))
  toast(`Follow-up call due: ${due.slice(0, 3).map((l) => l.name || 'Lead').join(', ')}${due.length > 3 ? ` +${due.length - 3} more` : ''}`, 'info')
}
// A Sales Manager also sees the leads nobody has yet, but only the office can work on them.
const isManager = () => getSalesRole() === 'Sales Manager'
const theirs = (l) => isManager() && unassigned(l.manager)

function notesDialog(l) {
  formDialog({
    title: l.notes ? 'Edit remarks' : 'Add remarks', submitLabel: 'Save', message: `${l.name} (${l.id})`, values: { notes: l.notes },
    fields: [{ k: 'notes', label: 'Remarks', type: 'textarea', wide: true, placeholder: 'Type the complete remarks here…' }],
    onSubmit: async (v) => { await api.edit(url('/sales/leads', l.id), l, { notes: v.notes || '' }); saved('Remarks saved') },
  })
}
const viewNotes = (l) => infoDialog({
  title: `Remarks: ${l.name}`, body: <><p style={{ whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.6 }}>{l.notes}</p>{l.notesAt && <p className="cell-sub" style={{ marginTop: 12 }}>Last updated by {l.notesBy}, {dmyt(l.notesAt)}</p>}</>,
  foot: <button data-edit className="btn pri" onClick={() => notesDialog(l)}>Edit</button>,
})

const product = (v, a, b) => (num(v[a]) && num(v[b]) ? String(+(num(v[a]) * num(v[b])).toFixed(2)) : '')
// Design Requirement Form of the original Sales Head portal; opens after a design type is chosen.
export function designDialog(l) {
  const len = (k, label, step = 0) => ({ k, label, type: 'amount', money: false, suffix: 'ft', step, placeholder: /length/i.test(label) ? 'Enter length' : 'Enter width' })
  const one = (k, label, options) => ({ k, label, type: 'select', options, step: 1, placeholder: 'Select...' })
  formDialog({
    title: 'Design Requirement Form', message: `${l.designReq || 'Design'} for ${l.name} (${l.id})`, steps: ['Site Dimensions', 'Technical Details'], submitLabel: 'Save Details',
    values: { structureGrade: 'Standard', gutterProvision: 'No', ...l.designDetails },
    fields: [
      { type: 'head', k: 'h1', label: 'Overall site' }, len('plotLength', 'Plot Length'), len('plotWidth', 'Plot Width'),
      { k: 'totalArea', label: 'Total Area', type: 'readonly', suffix: 'sqft', placeholder: 'Auto-calculated', value: (v) => product(v, 'plotLength', 'plotWidth') },
      { type: 'head', k: 'h2', label: 'Building area' }, len('buildingLength', 'Building Length'), len('buildingWidth', 'Building Width'),
      { k: 'buildingArea', label: 'Building Area', type: 'readonly', suffix: 'sqft', placeholder: 'Auto-calculated', value: (v) => product(v, 'buildingLength', 'buildingWidth') },
      { k: 'roofSlope', label: 'Roof Slope', placeholder: 'e.g. 1:10' },
      { type: 'head', k: 'h3', label: 'Section 1: Structural specifications', step: 1 }, one('structureGrade', 'Structure Grade', ['Standard', 'Premium']), one('purlinType', 'Purlin Type', ['Z Purlin', 'C Purlin']),
      { k: 'windSpeed', label: 'Wind Speed', type: 'amount', money: false, suffix: 'm/s', step: 1, placeholder: 'Enter speed' }, { k: 'snowLoad', label: 'Snow Load', type: 'amount', money: false, suffix: 'kN/m²', step: 1, placeholder: 'Enter load' },
      { type: 'head', k: 'h4', label: 'Section 2: Roofing & cladding', step: 1 }, one('sheetType', 'Roofing Sheet Type', ['Bare Galvalume', 'Color Coated']), one('sheetThickness', 'Roofing Sheet Thickness', ['0.47mm', '0.50mm']),
      one('wallCladding', 'Wall Cladding', ['Included', 'Excluded']), { k: 'gutterProvision', label: 'Gutter Provision', type: 'toggle', options: ['Yes', 'No'], step: 1 },
      { type: 'head', k: 'h5', label: 'Section 3: Doors & windows', step: 1 }, { k: 'doorsWindows', label: 'Doors & Windows', type: 'textarea', wide: true, step: 1, placeholder: 'No doors or windows specified yet.' },
    ],
    onSubmit: async (v) => {
      await api.edit(url('/sales/leads', l.id), l, { designDetails: { ...v, totalArea: product(v, 'plotLength', 'plotWidth'), buildingArea: product(v, 'buildingLength', 'buildingWidth') } })
      saved('Design requirements saved')
    },
  })
}
const DESIGN_ROWS = [['plotLength', 'Plot length', 'ft'], ['plotWidth', 'Plot width', 'ft'], ['totalArea', 'Total area', 'sqft'], ['buildingLength', 'Building length', 'ft'], ['buildingWidth', 'Building width', 'ft'], ['buildingArea', 'Building area', 'sqft'], ['roofSlope', 'Roof slope', ''], ['structureGrade', 'Structure grade', ''], ['purlinType', 'Purlin type', ''], ['windSpeed', 'Wind speed', 'm/s'], ['snowLoad', 'Snow load', 'kN/m²'], ['sheetType', 'Roofing sheet type', ''], ['sheetThickness', 'Roofing sheet thickness', ''], ['wallCladding', 'Wall cladding', ''], ['gutterProvision', 'Gutter provision', ''], ['doorsWindows', 'Doors & windows', '']]
const designRows = (d) => (d ? DESIGN_ROWS.filter(([k]) => d[k]).map(([k, label, unit]) => [label, `${d[k]} ${unit}`.trim()]) : [])

// The original leaves out four digits of the phone number on the printed lead.
const mask = (p) => String(p || '').replace(/\d{4}(?=\d{2}\D*$)/, 'XXXX')
export function printLead(l) {
  const w = l.wizard || {}
  printPage(`Lead ${l.id}`, `<h2>Client details</h2>${kv([['Customer', l.name], ['Company', l.company], ['Phone', mask(l.phone)], ['Email', l.email], ['Location', l.location], ['Lead source', l.source], ['Status', l.status], ['Assigned manager', l.manager]])}
  <h2>Project details</h2>${kv([['Service', l.services], ['Project type', l.projectType], ['Structure type', w.structureType], ['Site condition', w.siteCondition], ['Soil test', w.soilTest], ['Approximate area', l.area && `${l.area} sq.ft`], ['Expected start', dmy(l.expectedStart, '')], ['Design requirement', l.designReq], ['Project value', num(l.projectValue) ? inr(l.projectValue) : ''], ['Next follow-up', dmyt(l.followUp, '')]])}
  ${l.notes ? `<h2>Notes</h2><p>${esc(l.notes)}</p>` : ''}${l.history?.length ? `<h2>Activity</h2>${tableHtml(['When', 'Activity', 'By'], l.history.map((h) => [h.timestamp, [h.message, h.remark].filter(Boolean).join('. '), h.by]))}` : ''}`)
}
async function toJunk(l) {
  if (await confirmDialog({ title: 'Move lead to Junk?', message: `This will move ${l.name || 'this lead'} to Junk. The lead is not permanently deleted. You can still view it with the Junk filter.`, confirmLabel: 'Move to Junk', danger: true })) act(() => api.edit(url('/sales/leads', l.id), l, { status: 'JUNK', remark: 'Lead moved to Junk' }), 'Lead moved to Junk')
}

function History({ items, title = 'History', empty }) {
  if (!items?.length) return empty ? <p className="mut">{empty}</p> : null
  return (
    <div style={{ padding: '14px 0' }}>
      <div className="drawer-eyebrow">{title}</div>
      {[...items].reverse().map((h, i) => (
        <div key={i} style={{ padding: '9px 0', borderBottom: '1px solid var(--line2)', fontSize: 13 }}>
          <div style={{ fontWeight: 600 }}>{h.message}</div>
          {h.remark && <div style={{ color: 'var(--mut)' }}>{h.remark}</div>}
          <div style={{ color: 'var(--faint)', fontSize: 11.5 }}>{h.timestamp}{h.by ? ` · ${h.by}` : ''}</div>
        </div>
      ))}
    </div>
  )
}
const files = (list) => (list || []).map((f) => ['Attachment', { file: f, open: () => openFile(f) }])

const leads = (nav) => {
  const setStatus = (l, status) => new Promise((resolve) => {
    formDialog({
      title: 'Status Update Remark', submitLabel: 'Change Status', message: `${l.name} (${l.id}): ${l.status} to ${status}.`,
      fields: [{ k: 'remark', label: 'Add a Remark / Note for this transition', type: 'textarea', wide: true, required: true, placeholder: 'Enter details or reason for this status change...' }], resolve,
      onSubmit: async (v) => {
        await api.edit(url('/sales/leads', l.id), l, { status, remark: v.remark })
        saved('Status updated')
        // These two statuses continue with their own form, as in the original portal.
        if (status === 'APPT FIXED') nav(`/sales/schedule-appointment?lead=${l.id}`)
        if (status === 'QUOTATION SEND') nav(`/sales/quotation-form?lead=${l.id}`)
      },
    })
  })
  const cfg = {
    title: 'Lead Management', sub: 'All leads across sources, services and owners', path: '/sales/leads?unassigned=1', remind: remindCalls, figures: (f) => `/sales/dashboard?from=${f.From || ''}&to=${f.To || ''}`, lookup: '/team/sales/names?role=Sales Manager',
    name: (l) => l.name, newLabel: 'Add New Lead', newTo: '/sales/add-lead', editTo: (l) => (theirs(l) ? null : `/sales/add-lead?id=${l.id}`), canDelete: (l) => !theirs(l),
    empty: 'No leads yet. Click Add New Lead to create one.',
    hidden: (l, f) => ((l.status === 'JUNK' || (isManager() && l.status === 'LOST')) && f['STATUS (ALL)'] !== l.status) || (theirs(l) && f['ASSIGN TO (ALL)'] !== 'Unassigned'), dateOf: (l) => toISO(l.date || l.createdAt),
    tiles: (r, f) => [
      ['Total Leads', 'All time leads', 'indigo', 'people', (l) => l.status !== 'JUNK'], ['Unassigned', 'Needs a manager', 'amber', 'userx', (l) => unassigned(l.manager)], ['New Leads', 'Freshly received', 'blue', 'sparkles', (l) => l.status === 'NEW LEAD'],
      ['Hot Leads', 'High conversion chance', 'red', 'flame', (l) => l.status === 'HOT'], ['Warm Leads', 'Nurturing in progress', 'amber', 'thermo', (l) => l.status === 'WARM'], ['Cold Leads', 'Need re-engagement', 'cyan', 'snow', (l) => l.status === 'COLD'],
      ['Appt. Fixed', 'Meetings scheduled', 'green', 'calcheck', (l) => l.status === 'APPT FIXED'], ['Quotation Send', 'Awaiting response', 'violet', 'send', (l) => l.status === 'QUOTATION SEND'], ['Order Confirmed', 'Successfully closed', 'green', 'checkcircle', (l) => l.status === 'ORDER CONFIRMED'],
      ['Junk', 'Unqualified leads', 'slate', 'trash', (l) => l.status === 'JUNK'], ['Overdue', 'Follow-up passed', 'red', 'clock', (l) => l.status !== 'JUNK' && followState(l) === 'overdue'],
    ].map(([label, sub, color, icon, test]) => {
      const day = (l) => toISO(l.date || l.createdAt), own = (l) => (label === 'Unassigned' || !theirs(l)) && (!f.From || day(l) >= f.From) && (!f.To || day(l) <= f.To)
      // These three count the meetings, quotations and orders themselves, not the leads in that status.
      const key = { 'Appt. Fixed': 'apptFixed', 'Quotation Send': 'quotationSend', 'Order Confirmed': 'orderConfirmed' }[label]
      return [label, key ? cfg.figs?.leads[key] ?? '…' : r.filter((l) => own(l) && test(l)).length, sub, color, icon, (l) => own(l) && test(l)]
    }),
    filters: [
      'From', 'To', { label: 'STATUS (ALL)', options: () => LEAD_STATUS.map((s) => s[0]), match: (r, v) => r.status === v },
      { label: 'LEAD SOURCE (ALL)', options: (recs) => uniq([...SOURCES, ...recs.map((l) => l.source)]), match: (r, v) => same(r.source, v) }, pick('SERVICES (ALL)', (l) => l.services),
      { label: 'DESIGN REQ (ALL)', options: () => [...DESIGN_REQ, 'None'], match: (r, v) => (v === 'None' ? !DESIGN_REQ.includes(r.designReq) : r.designReq === v) },
      { label: 'ASSIGN TO (ALL)', options: (recs) => uniq(['Unassigned', ...recs.map((l) => (unassigned(l.manager) ? 'Unassigned' : l.manager))]), match: (r, v) => (v === 'Unassigned' ? unassigned(r.manager) : same(r.manager, v)) },
    ],
    cols: ['S.No.', 'Date', 'Lead ID', 'Customer Name', 'Work Type', 'Project Location', 'Services', 'Project Value', 'Phone Number', 'Email', 'City', 'Expected Start', 'Area (sq ft)', 'Lead Source', 'Status', 'Design Req', 'Assign To', 'Follow-up', 'Actions', 'Notes'],
    row: (l, i) => {
      const f = followState(l), look = theirs(l)
      const own = (o) => { if (look) delete o.save; return o }
      return [
        String(i + 1), dmy(l.date || l.createdAt), l.id, { av: l.name || '—' }, l.workType, l.location, l.services, num(l.projectValue) ? inr(l.projectValue) : '', l.phone ? { tel: l.phone } : '', l.email, l.city, dmy(l.expectedStart, ''), l.area,
        own({ sel: l.source || '', opts: SOURCES.map((s) => [s, 'gray']), save: (v) => act(() => api.edit(url('/sales/leads', l.id), l, { source: v }), 'Lead source updated') }),
        own({ sel: l.status, opts: LEAD_STATUS, save: (v) => setStatus(l, v) }),
        own({ sel: DESIGN_REQ.includes(l.designReq) ? l.designReq : '', opts: [['', 'gray'], ...DESIGN_REQ.map((d) => [d, 'violet'])], save: async (v) => { if (await act(() => api.edit(url('/sales/leads', l.id), l, { designReq: v }), 'Design requirement updated') && v && getSalesRole() === 'Sales Head') designDialog({ ...l, designReq: v }) } }),
        getSalesRole() === 'Sales Manager' ? (unassigned(l.manager) ? { tag: 'UNASSIGNED', k: 'gray' } : { av: l.manager })
          : { sel: unassigned(l.manager) ? 'Unassigned' : l.manager, opts: [['Unassigned', 'gray'], ...cfg.look.map((u) => [u.name, 'blue'])], save: (v) => act(() => api.edit(url('/sales/leads', l.id), l, { manager: v }), v === 'Unassigned' ? 'Lead unassigned' : `Assigned to ${v}`) },
        { stack: [dmyt(l.followUp, ''), f === 'overdue' ? { tag: 'Overdue', k: 'red' } : f === 'completed' && { tag: 'Completed', k: 'green' }, !look && { btn: f === 'completed' ? 'New follow-up' : toISO(l.followUp) ? 'Log call' : 'Schedule', title: 'Enter the remarks of the call', run: () => followUpDialog(l) }] },
        { acts: [['timeline', () => cfg.open(l)], !look && ['edit', () => nav(cfg.editTo(l))], ['download', () => printLead(l), 'Download'], !look && l.status !== 'JUNK' && ['junk', () => toJunk(l)]] },
        look ? l.notes : { note: l.notes, edit: () => notesDialog(l), view: () => viewNotes(l) },
      ]
    },
    panes: (l) => {
      const w = l.wizard || {}
      return [
        ['Lead Specifications', [
          ['Lead ID', l.id], ['Date', dmy(l.date || l.createdAt)], ['Company name', l.company], ['Phone number', l.phone ? { tel: l.phone } : ''], ['Email address', l.email], ['Service', l.services], ['Lead source', l.source], ['Assigned manager', unassigned(l.manager) ? 'Unassigned' : l.manager], ['Project location', l.location], ['Priority level', l.priority], ['Current status', { sel: l.status, opts: LEAD_STATUS }],
          ['Project type', l.projectType], ['Structure type', w.structureType], ['Site condition', w.siteCondition], ['Soil test', w.soilTest], ['Site visit required', w.siteVisit], ['Area', l.area ? `${l.area} sq.ft` : ''], ['Design requirement', l.designReq], ...designRows(l.designDetails),
          ['Budget range', l.budget], ['Project value', num(l.projectValue) ? inr(l.projectValue) : ''], ['Expected timeline', w.timeline], ['Expected start', dmy(l.expectedStart, '')], ['Next follow-up', dmyt(l.followUp, '')], ['Notes', l.notes],
          ...(l.attachments?.length ? files(l.attachments) : [['Attached files', 'No files attached to this lead']]),
        ]],
        [`Activity Timeline (${l.history?.length || 0})`, <History key="h" title="Activity" items={l.history} empty="No activity recorded yet" />],
      ]
    },
    actions: (l) => (theirs(l) ? [{ label: 'Print / PDF', run: () => printLead(l) }] : [
      { label: 'Follow-up', run: () => followUpDialog(l) }, { label: 'Remarks', run: () => notesDialog(l) }, DESIGN_REQ.includes(l.designReq) && { label: 'Design form', run: () => designDialog(l) },
      { label: 'Appointment', run: () => nav(`/sales/schedule-appointment?lead=${l.id}`) },
      { label: 'Quotation', run: () => nav(`/sales/quotation-form?lead=${l.id}`) }, { label: 'Print / PDF', run: () => printLead(l) },
    ]),
  }
  return cfg
}

const STAGES = [['New', 'teal'], ['Hot', 'red'], ['Warm', 'amber'], ['Cold', 'blue'], ['Appointment Fixed', 'green'], ['Lost', 'gray']]
const pipeline = (nav) => {
  const patch = (p, body) => act(() => api.edit(url('/sales/pipeline', p.id), p, body), 'Updated')
  const edit = (p) => formDialog({
    title: `Edit opportunity: ${p.customer}`,
    fields: [
      { k: 'customer', label: 'Customer', required: true }, { k: 'company', label: 'Company' }, { k: 'service', label: 'Service' }, ...(getSalesRole() === 'Sales Manager' ? [] : [{ k: 'manager', label: 'Assigned to', type: 'select', options: uniq([p.assignedTo, ...cfg.look.map((u) => u.name)]) }]),
      { k: 'value', label: 'Project value (₹)', type: 'amount', positive: true, required: true }, { k: 'stage', label: 'Stage', type: 'select', options: STAGES.map((s) => s[0]) },
      { k: 'expectedClose', label: 'Expected close', type: 'date' }, { k: 'followUp', label: 'Follow-up', type: 'date' },
    ],
    values: { customer: p.customer, company: p.company, service: p.service, manager: p.assignedTo, value: String(p.value || ''), stage: p.stage, expectedClose: toISO(p.expectedClose), followUp: toISO(p.followUp) },
    onSubmit: async (v) => { await api.edit(url('/sales/pipeline', p.id), p, { ...v, value: num(v.value) }); saved('Opportunity updated') },
  })
  const cfg = {
    title: 'Sales Pipeline', sub: 'Open opportunities by stage', path: '/sales/pipeline', lookup: '/team/sales/names?role=Sales Manager', name: (p) => p.customer, canDelete: () => true,
    empty: 'No opportunities yet. A lead appears here once it has a project value.',
    tiles: (r) => {
      const of = (s) => r.filter((p) => p.stage === s)
      return [['Total Pipeline', of('Lost').length ? r.length - of('Lost').length : r.length, 'All open deals', 'indigo', 'filter'], ['Hot', short(sum(of('Hot'), 'value')), 'Total value · high probability', 'red', 'flame'],
        ['Warm', short(sum(of('Warm'), 'value')), 'Total value · medium probability', 'amber', 'activity'], ['Cold', short(sum(of('Cold'), 'value')), 'Total value · low probability', 'cyan', 'snow'], ['Lost', of('Lost').length, 'Closed deals', 'red', 'xcircle']]
    },
    filters: [{ label: 'Filter by Stage', options: () => STAGES.map((s) => s[0]), match: (r, v) => r.stage === v }, pick('Filter by Sales Executive', (p) => p.assignedTo), pick('Filter by Service', (p) => p.service)],
    cols: ['Lead id', 'Customer', 'Company', 'Service', 'Stage', 'Assigned to', 'Expected close', 'Project value', 'Last activity', 'Follow-up', 'Actions'],
    row: (p) => [p.leadId || p.id, { av: p.customer || '—' }, p.company, p.service, { sel: p.stage, opts: STAGES, save: (v) => patch(p, { stage: v }) }, p.assignedTo ? { av: p.assignedTo } : '',
      { date: p.expectedClose, save: (v) => patch(p, { expectedClose: v }) }, inr(p.value), p.lastActivity, { date: p.followUp, save: (v) => patch(p, { followUp: v }) }, { acts: [['view', () => cfg.open(p)], ['edit', () => edit(p)], ['delete', () => cfg.remove(p)]] }],
    actions: (p) => [{ label: 'Edit', kind: 'pri', run: () => edit(p) }, p.leadId && { label: 'Open lead', run: () => nav(`/sales/lead-management?open=${p.leadId}`) }],
  }
  return cfg
}

const APPROVAL = [['Pending', 'amber'], ['Approved', 'green'], ['Rejected', 'red'], ['Changes Requested', 'amber']]
const QSTATUS = [['In Preparation', 'amber'], ['Prepared', 'green'], ['Sent', 'blue']]
// Asks for the reason where one is needed, then records the Sales Head's decision.
export function decideQuotation(q, decision, after) {
  const send = async (reason) => { await api.post(url('/sales/approvals', q.id), { decision, reason }); saved(`Quotation ${decision.toLowerCase()}`); after?.() }
  if (decision === 'Approved') return confirmDialog({ title: 'Approve this quotation?', message: `${q.client}, ${inr(q.amount)}. The lead moves to Order Confirmed.`, confirmLabel: 'Approve' }).then((ok) => ok && act(() => send(), ''))
  return formDialog({ title: decision === 'Rejected' ? 'Reject quotation' : 'Request changes', submitLabel: decision === 'Rejected' ? 'Reject' : 'Send Back', danger: decision === 'Rejected', fields: [{ k: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true }], onSubmit: (v) => send(v.reason) })
}
const quotations = (nav) => {
  const upload = async (q) => { const f = await pickAndUpload('sales', { accept: '.pdf' }); if (f) act(() => api.edit(url('/sales/quotations', q.id), q, { file: f }), 'Quotation uploaded. Waiting for approval.') }
  const locked = (q) => q.approvalStatus === 'Approved'
  const cfg = {
    title: 'Quotations', sub: 'Prepared and sent quotations', path: '/sales/quotations', name: (q) => q.client,
    newLabel: 'Upload Quotation', newTo: '/sales/quotation-form', editTo: (q) => (locked(q) ? null : `/sales/quotation-form?id=${q.id}`), canDelete: (q) => !locked(q) || getSalesRole() !== 'Sales Manager',
    empty: 'No quotations yet. Click Upload Quotation to add one.',
    tiles: (r) => [['Requested Quotations', r.length, 'All quotation requests', 'blue', 'doc'], ['Pending Quotations', r.filter((q) => (isManager() ? q.approvalStatus !== 'Approved' : q.approvalStatus === 'Pending')).length, 'Awaiting approval', 'amber', 'clock'],
      ['Completed Quotations', r.filter((q) => ['Prepared', 'Sent'].includes(q.quotationStatus)).length, 'Prepared & sent to clients', 'blue', 'send'], ['Approved Quotations', r.filter(locked).length, 'Accepted quotations', 'green', 'thumbup']],
    filters: [{ label: 'Approval Status', options: () => APPROVAL.map((a) => a[0]), match: (r, v) => r.approvalStatus === v }],
    cols: ['Description', 'Amount', 'Lead ID', 'Customer Name', 'Approval Status', 'Quotations Status', 'Upload Quotation', 'Action'],
    row: (q) => [q.description || q.project, inr(q.amount), q.leadId, { av: q.client || '—', sub: q.services || q.project }, q.rejectionReason && q.approvalStatus !== 'Approved' ? { stack: [{ sel: q.approvalStatus, opts: APPROVAL }, `Reason: ${q.rejectionReason}`] } : { sel: q.approvalStatus, opts: APPROVAL },
      { sel: q.quotationStatus, opts: QSTATUS, save: locked(q) ? undefined : (v) => act(() => api.edit(url('/sales/quotations', q.id), q, { quotationStatus: v }), 'Updated') },
      q.file ? { file: q.file, open: () => openFile(q.file) } : q.fileName ? q.fileName : { upload: () => upload(q) },
      { acts: [['view', () => cfg.open(q)], q.file && ['download', () => downloadFile(q.file)], !locked(q) && ['edit', () => nav(cfg.editTo(q))], !locked(q) && q.file && ['upload', () => upload(q), 'Replace file'], cfg.canDelete(q) && ['delete', () => cfg.remove(q)]] }],
    details: (q) => [['Quotation', q.id], ['Lead ID', q.leadId], ['Service', q.services || q.project], ['Type', q.quotationType], ['Amount', inr(q.amount)], ['GST', q.gst], ['Priority', q.priority], ['Revision', q.revision], ['Manager', q.manager],
      ['Approval', { sel: q.approvalStatus, opts: APPROVAL }], ['Status', { sel: q.quotationStatus, opts: QSTATUS }], q.rejectionReason && ['Reason', q.rejectionReason], q.reviewedBy && ['Reviewed', `${q.reviewedBy}, ${dmyt(q.reviewedAt)}`],
      ['File', q.file ? { file: q.file, open: () => openFile(q.file) } : ''], ...files(q.attachments)].filter(Boolean),
    actions: (q) => (getSalesRole() === 'Sales Head' && q.approvalStatus === 'Pending' && q.quotationStatus !== 'In Preparation'
      ? [{ label: 'Reject', kind: 'danger-btn', run: () => decideQuotation(q, 'Rejected') }, { label: 'Request changes', run: () => decideQuotation(q, 'Changes Requested') }, { label: 'Approve', kind: 'ok-btn', run: () => decideQuotation(q, 'Approved') }]
      : [locked(q) && { label: 'Confirm order', kind: 'ok-btn', run: () => nav(`/sales/order-confirm?lead=${q.leadId}`) }]),
  }
  return cfg
}

export function printOrder(o) {
  printPage(`Order Confirmation ${o.id}`, `<h2>Client &amp; project</h2>${kv([['Lead ID', o.leadId], ['Client', o.client], ['Location', o.location], ['Mobile', o.mobile], ['Billing name', o.billingName], ['GST', o.gst], ['Site address', o.siteAddress], ['Billing address', o.billingAddress], ['Salesperson', o.salesperson], ['Date of order', dmy(o.dateOfOrder)], ['Proposal ref', o.proposalRef], ['Site engineer visit', o.siteEngineerVisit ? 'Completed' : 'Not completed']])}
  <h2>Scope &amp; timeline</h2>${kv([['Type of project', o.type], ['Size / area', o.size], ['Length x width', o.length && `${o.length} x ${o.width || '-'} ${o.unit || 'ft'}`], ['Priority', o.priority], ['3D design', o.design3d ? 'Yes' : 'No'], ['2D design', o.design2d ? 'Yes' : 'No'], ['Transport in client scope', o.transportClientScope], ['Scaffolding in client scope', o.scaffoldingClientScope], ['Start', dmy(o.startDate)], ['Completion', dmy(o.completionDate)], ['Lead time', o.leadTime]])}
  <h2>Pricing</h2>${kv([['Quoted price', inr(o.value)]])}${tableHtml(['Payment term', '%', 'Amount'], (o.paymentTerms || []).map((t) => [t.term, `${t.percentage}%`, inr(t.value)]))}<p>Signature: ${String(o.signature || '').replace(/[<>&]/g, '')}</p>`)
}
const orders = (nav) => {
  const cfg = {
    title: 'Order Confirm', sub: 'Manage all sales to project handovers.', notice: () => !viewOnly() && <HandoverSignIn />, path: '/sales/orders', name: (o) => o.client, dateOf: (o) => toISO(o.dateOfOrder || o.createdAt),
    newLabel: 'New Handover Form', newTo: '/sales/order-confirm', editTo: (o) => `/sales/order-confirm?id=${o.id}`, canDelete: () => getSalesRole() !== 'Sales Manager',
    filters: ['From', 'To', pick('All Managers', (o) => o.manager || o.salesperson)], empty: 'No orders yet. Click New Handover Form to confirm one.',
    cols: ['Lead id', 'Client name', 'Project type', 'Location', 'Salesperson', 'Value', 'Actions'],
    row: (o) => [{ two: o.leadId || '—', sub: o.id }, { av: o.client || '—' }, o.type, o.location, { av: o.salesperson || '—' }, short(o.value), { acts: [['view', () => cfg.open(o)], ['edit', () => nav(cfg.editTo(o))], ['print', () => printOrder(o), 'Print / PDF'], cfg.canDelete(o) && ['delete', () => cfg.remove(o)]] }],
    panes: (o) => [['Payment Collection', <OrderProgress key="p" o={o} />], ...(connected('sales') ? [] : [['Departments', <OrderDepartments key="d" o={o} />]]), ['Handover Form', [['Order', o.id], ['Lead ID', o.leadId], ['Mobile', o.mobile], ['Site address', o.siteAddress], ['GST', o.gst], ['Salesperson', o.salesperson], ['Date of order', dmy(o.dateOfOrder)], ['Proposal ref', o.proposalRef], ['Project type', o.type], ['Size / area', o.size], o.length && ['Length x width', `${o.length} x ${o.width || '-'} ${o.unit || 'ft'}`], o.mapLink && ['Location map', { file: { name: 'Open map', url: o.mapLink }, open: () => window.open(o.mapLink, '_blank', 'noopener') }], ['Priority', o.priority], ['Start', dmy(o.startDate)], ['Completion', dmy(o.completionDate)], ['Lead time', o.leadTime], ['Quoted price', inr(o.value)],
      ['3D design', o.design3d ? 'Yes' : 'No'], ['2D design', o.design2d ? 'Yes' : 'No'], ['Transportation client scope', o.transportClientScope], ['Scaffolding client scope', o.scaffoldingClientScope], ['Site engineer visit', o.siteEngineerVisit ? 'Completed' : 'Not completed'], ['Billing name', o.billingName], ['Billing address', o.billingAddress],
      ...(o.designDue ? [['Design needed by', dmy(o.designDue)]] : []), ...(o.designNote ? [['Instructions for Design', o.designNote]] : []),
      ...(o.paymentTerms || []).map((t) => [t.term, `${t.percentage}% · ${inr(t.value)}`]), ...files(o.attachments)].filter(Boolean)], ['Lead & Activity', <LeadActivity key="l" id={o.leadId} />]],
    actions: (o) => [{ label: 'Print / PDF', run: () => printOrder(o) }, !connected('sales') && connected('handover') && !o.handoverRef && { label: 'Send handover', run: () => sendHandover(o) }, !connected('sales') && wantsDesign(o) && !o.designId && { label: 'Send to Design', run: () => sendToDesign(o) }, { label: 'Record payment', kind: 'ok-btn', run: () => nav(`/sales/record-payment?lead=${o.leadId}`) }],
  }
  return cfg
}

function OrderProgress({ o }) {
  const terms = o.paymentTerms || []
  const got = terms.filter((t) => t.collected).reduce((s, t) => s + num(t.value), 0)
  const pct = num(o.value) ? Math.round((got / num(o.value)) * 100) : 0
  return (
    <>
      <div className="drawer-row"><span className="dr-k">Payment Collection Progress</span><span className="dr-v">{pct}% Collected ({inr(got)})</span></div>
      <div style={{ height: 8, borderRadius: 99, background: 'var(--line)', overflow: 'hidden', margin: '10px 0 18px' }}><div style={{ height: '100%', width: `${Math.min(100, pct)}%`, background: '#16a34a' }} /></div>
      <div className="drawer-eyebrow">Payment Milestones</div>
      {!terms.length && <p className="mut">No payment terms on this order.</p>}
      {terms.map((t, i) => (
        <label key={i} className="drawer-row" style={{ cursor: 'pointer', alignItems: 'center' }}>
          <span className="dr-k" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><input type="checkbox" disabled={viewOnly()} checked={!!t.collected} onChange={() => act(() => api.post(`${url('/sales/orders', o.id)}/milestones/${i}`, { collected: !t.collected }), t.collected ? 'Marked as pending' : 'Marked as collected')} /> {t.term} ({t.percentage}%)</span>
          <span className="dr-v">{inr(t.value)} <Tag text={t.collected ? 'COLLECTED' : 'PENDING'} kind={t.collected ? 'green' : 'amber'} /></span>
        </label>
      ))}
    </>
  )
}
function LeadActivity({ id }) {
  const { data: l, loading, error } = useApi(id ? url('/sales/leads', id) : null)
  if (!l) return <p className="mut">{loading ? 'Loading…' : error || 'No lead is linked to this record.'}</p>
  return <>{[['Lead ID', l.id], ['Phone', l.phone], ['Lead source', l.source], ['Site area', l.area]].map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v">{v || '—'}</span></div>)}<History title="Activity Timeline" items={l.history} empty="No activity recorded yet" /></>
}

const PSTATUS = [['Paid', 'green'], ['Partial', 'amber'], ['Pending', 'amber'], ['Overdue', 'red']]
export function logPayment(p) {
  formDialog({
    title: `Log payment: ${p.customer}`, submitLabel: 'Log Payment', message: `${inr(p.pendingPayments)} is pending on ${p.id}.`, values: { date: todayISO() },
    fields: [{ k: 'amount', label: 'Amount (₹)', type: 'amount', positive: true, required: true, check: (a) => (num(a) > num(p.pendingPayments) ? `Only ${inr(p.pendingPayments)} is pending` : '') }, { k: 'date', label: 'Payment date', type: 'date', required: true },
      { k: 'method', label: 'Payment method', type: 'select', required: true, options: ['Bank Transfer', 'UPI', 'Cheque', 'Cash', 'Card', 'Other'] }, { k: 'transactionId', label: 'Transaction ID / Cheque No.', placeholder: 'e.g. TXN123456 / CHQ-0012' }, { k: 'cashPaidBy', label: 'Cash Received From (Paid By)', placeholder: 'Name of the person who paid the cash', show: (v) => v.method === 'Cash' },
      { k: 'note', label: 'Note', type: 'textarea', wide: true }],
    onSubmit: async (v) => { await api.post(`${url('/sales/payments', p.id)}/log`, { ...v, amount: num(v.amount) }); saved('Payment logged') },
  })
}
const BILLING = [['clientName', 'Client Name'], ['projectLocation', 'Project Location'], ['contactDetails', 'Contact Details'], ['billingName', 'Billing Name'], ['mobileNumber', 'Mobile Number'], ['altMobile', 'Alternate Mobile'], ['gstNumber', 'GST Number'], ['email', 'Email'], ['salesperson', 'Salesperson'], ['siteAddress', 'Site Address'], ['billingAddress', 'Billing Address']]
// Billing details not typed on the payment come from the order or the lead it belongs to.
function Billing({ p }) {
  const { data: b, error } = useApi(`${url('/sales/payments', p.id)}/billing`)
  if (!b) return <p className="mut">{error || 'Loading…'}</p>
  const edit = () => formDialog({
    title: `Billing details: ${p.id}`, values: b,
    fields: BILLING.map(([k, label]) => ({ k, label, type: /mobile/i.test(k) ? 'phone' : k === 'email' ? 'email' : /Address/.test(k) ? 'textarea' : undefined, wide: /Address/.test(k) })),
    onSubmit: async (v) => { await api.edit(url('/sales/payments', p.id), p, { billing: Object.fromEntries(BILLING.map(([k]) => [k, v[k] || ''])) }); saved('Billing details saved') },
  })
  return <><div className="drawer-eyebrow">Client &amp; Project Details</div>{BILLING.map(([k, l]) => <div className="drawer-row" key={k}><span className="dr-k">{l}</span><span className="dr-v">{b[k] || '—'}</span></div>)}<button data-edit className="btn sm" style={{ marginTop: 14 }} onClick={edit}>Edit billing details</button></>
}
const uploadInvoice = (p) => formDialog({
  title: 'Upload Invoice', submitLabel: 'Submit', module: 'sales', values: { invoiceValue: String(p.invoiceValue || ''), invoiceFile: p.invoiceFile },
  fields: [{ k: 'invoiceValue', label: 'Invoice Value (₹)', type: 'amount', placeholder: 'e.g. 425000' }, { k: 'invoiceFile', label: 'Upload Document', type: 'file', required: true, accept: '.pdf,.doc,.docx,.png,.jpg,.jpeg', wide: true }],
  onSubmit: async (v) => { await api.edit(url('/sales/payments', p.id), p, { invoiceValue: num(v.invoiceValue), invoiceFile: v.invoiceFile }); saved('Invoice uploaded') },
})
const addNote = (p) => formDialog({
  title: 'Add Note', submitLabel: 'Save Note', fields: [{ k: 'text', label: 'Add Note', type: 'textarea', required: true, wide: true, placeholder: 'Write a note…' }],
  onSubmit: async (v) => { await api.post(`${url('/sales/payments', p.id)}/note`, v); saved('Note saved') },
})
async function markCollected(p) {
  if (await confirmDialog({ title: 'Mark as fully collected?', message: `${inr(p.pendingPayments)} from ${p.customer} will be recorded as received on ${p.id}.`, confirmLabel: 'Mark collected' })) act(() => api.post(`${url('/sales/payments', p.id)}/collect`), `${p.id} marked as fully collected`)
}
const payEvents = (p) => [
  { message: `Payment record ${p.id} created`, timestamp: dmyt(p.createdAt), by: p.createdBy, at: p.createdAt },
  ...(p.log || []).map((l) => ({ message: `${inr(l.amount)} received${l.method ? ` by ${l.method}` : ''}`, remark: [l.transactionId, l.note].filter(Boolean).join(' · '), timestamp: dmy(l.at), by: l.by, at: l.at })),
  ...(p.reminderSentAt ? [{ message: 'Payment reminder sent', timestamp: dmyt(p.reminderSentAt), at: p.reminderSentAt }] : []), ...(p.dueDate ? [{ message: 'Due date', timestamp: dmy(p.dueDate), at: p.dueDate }] : []),
].sort((a, b) => String(a.at).localeCompare(String(b.at)))
const printInvoice = (p) => printPage(`Invoice ${p.id}`, `${kv([['Customer', p.customer], ['Lead ID', p.leadId], ['Due date', dmy(p.dueDate)], ['Manager', p.manager]])}
  <h2>Amounts</h2>${tableHtml(['Description', 'Amount'], [['Order value', inr(p.orderValue)], ['Invoice value', inr(p.invoiceValue)], ['Collected', inr(p.amountCollected)], ['Pending', inr(p.pendingPayments)]])}
  ${p.log?.length ? `<h2>Payments received</h2>${tableHtml(['Date', 'Amount', 'Method', 'Reference'], p.log.map((l) => [dmy(l.at), inr(l.amount), l.method, l.transactionId]))}` : ''}`)
const dueIn = (p, v) => {
  const d = toISO(p.dueDate), days = d ? Math.round((Date.parse(d) - Date.parse(todayISO())) / 86400000) : null
  return v === 'No due date' ? days === null : days !== null && num(p.pendingPayments) > 0 && (v === 'Past due' ? days < 0 : days >= 0 && days <= (v === 'Due in 7 days' ? 7 : 30))
}
const payments = (nav) => {
  const patch = (p, body, msg = 'Updated') => act(() => api.edit(url('/sales/payments', p.id), p, body), msg)
  const cfg = {
    title: 'Payment Collection', sub: 'Invoices, collections and dues', path: '/sales/payments', name: (p) => p.customer, dateOf: (p) => toISO(p.paymentDate || p.createdAt),
    newLabel: 'Record Payment', newTo: '/sales/record-payment', editTo: (p) => `/sales/record-payment?id=${p.id}`, canDelete: () => getSalesRole() !== 'Sales Manager',
    filters: ['From', 'To', { label: 'Filter by Status', options: () => PSTATUS.map((s) => s[0]), match: (p, v) => p.status === v }, { label: 'Due date (all)', options: () => ['Past due', 'Due in 7 days', 'Due in 30 days', 'No due date'], match: dueIn }, pick('All Managers', (p) => p.manager)], empty: 'No payments yet. Click Record Payment to add one.',
    tiles: (r) => [['Total Collected', short(sum(r, 'amountCollected')), 'Total Collected', 'green', 'checkcircle'], ['Upcoming Dues', short(sum(r, 'upcomingDues')), 'Upcoming Dues', 'blue', 'clock'], ['Pending Payments', short(sum(r, 'pendingPayments')), 'Pending Payments', 'amber', 'alert'], ['Overdue Payments', short(sum(r, 'overduePayments')), 'Overdue Payments', 'red', 'xcircle']],
    cols: ['Lead id', 'Customer', 'Order value', 'Amount collect', 'Pending payments', 'Upcoming dues', 'Overdue payments', 'Invoice value', 'Method', 'Due date', 'Status', 'Actions'],
    row: (p) => [{ two: p.leadId || '—', sub: p.id }, { av: p.customer || '—' }, inr(p.orderValue), inr(p.amountCollected), inr(p.pendingPayments), inr(p.upcomingDues), inr(p.overduePayments), inr(p.invoiceValue), p.method, { date: p.dueDate, save: (v) => patch(p, { dueDate: v }, 'Due date saved') }, { sel: p.status, opts: PSTATUS },
      { acts: [['view', () => cfg.open(p)], ['edit', () => nav(cfg.editTo(p))], num(p.pendingPayments) > 0 && ['money', () => logPayment(p)], num(p.pendingPayments) > 0 && ['check', () => markCollected(p), 'Mark collected'], ['download', () => (p.invoiceFile ? downloadFile(p.invoiceFile) : printInvoice(p)), 'Download invoice'], cfg.canDelete(p) && ['delete', () => cfg.remove(p)]] }],
    panes: (p) => [
      ['Payment Overview', [['Invoice ID', p.id], ['Lead ID', p.leadId], ['Order Value', inr(p.orderValue)], ['Amount Collected', inr(p.amountCollected)], ['Upcoming Dues', inr(p.upcomingDues)], ['Pending Payments', inr(p.pendingPayments)], ['Overdue Payments', inr(p.overduePayments)], ['Invoice Value', inr(p.invoiceValue)], ['Status', { sel: p.status, opts: PSTATUS }], ['Payment Method', p.method], ['Transaction ID / Cheque No.', p.transactionId], p.cashPaidBy && ['Cash Received From', p.cashPaidBy], ['Payment Date', dmy(p.paymentDate)], ['Due Date', dmy(p.dueDate)], ['Manager', p.manager]].filter(Boolean)],
      ['Billing Details', <Billing key="b" p={p} />],
      ['Upload Invoice', [['Invoice Value (₹)', inr(p.invoiceValue)], ['Document', p.invoiceFile ? { file: p.invoiceFile, open: () => openFile(p.invoiceFile) } : 'No file uploaded'], ['', { btn: p.invoiceFile ? 'Replace invoice' : 'Upload invoice', run: () => uploadInvoice(p) }]]],
      ['Timeline', <History key="t" title="Timeline" items={payEvents(p)} empty="No timeline events yet." />],
      ['Notes', <div key="n"><button data-edit className="btn sm" onClick={() => addNote(p)}>Add Note</button><History title="Notes" empty="No notes yet." items={[...(p.notes ? [{ message: p.notes, timestamp: 'Original payment note' }] : []), ...(p.notesLog || []).map((n) => ({ message: n.text, timestamp: dmyt(n.at), by: n.by }))]} /></div>],
    ],
    actions: (p) => [
      num(p.pendingPayments) > 0 && { label: 'Log payment', kind: 'ok-btn', run: () => logPayment(p) },
      num(p.pendingPayments) > 0 && { label: 'Remind', run: () => act(() => api.post(`${url('/sales/payments', p.id)}/reminder`), p.manager ? `Reminder sent to ${p.manager}` : 'Reminder sent') },
      { label: 'Upload invoice', run: () => uploadInvoice(p) }, { label: 'Print invoice', run: () => printInvoice(p) },
    ],
  }
  return cfg
}

export default { 'lead-management': leads, 'sales-pipeline': pipeline, quotations, 'order-confirmation': orders, 'payment-collection': payments }
