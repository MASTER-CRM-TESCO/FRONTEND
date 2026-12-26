// Sales tables. Columns follow the original Sales portals; all figures come from the records.
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile, pickAndUpload, printPage, kv, tableHtml } from '../lib/files.js'
import { dmy, dmyt, inr, short, num, uniq, toISO, todayISO } from '../lib/format.js'
import { getSalesRole } from '../lib/role.js'
import { LEAD_STATUS } from '../forms/sales.js'
import { sameText as same } from '../components/ListPage.jsx'

const unassigned = (m) => !m || /unassigned/i.test(m)
const sum = (rows, k) => rows.reduce((s, r) => s + num(r[k]), 0)
const pick = (label, get) => ({ label, options: (recs) => uniq(recs.map(get)), match: (r, v) => same(get(r), v) })
const CLOSED = ['ORDER CONFIRMED', 'PAYMENT COLLECTION', 'COMPLETED', 'JUNK', 'LOST']
const url = (p, id) => `${p}/${encodeURIComponent(id)}`

export function followUpDialog(lead) {
  formDialog({
    title: `Follow-up: ${lead.name}`, submitLabel: 'Save Follow-up',
    fields: [
      { k: 'remark', label: 'Remark', type: 'textarea', required: true, wide: true },
      { k: 'none', label: 'No further follow-up needed', type: 'check', wide: true },
      { k: 'date', label: 'Next follow-up date', type: 'date', required: true, min: todayISO(), minMessage: 'The date cannot be in the past', show: (v) => !v.none },
      { k: 'time', label: 'Time', type: 'time', required: true, show: (v) => !v.none },
    ],
    onSubmit: async (v) => {
      await api.post(`${url('/sales/leads', lead.id)}/follow-up`, { remark: v.remark, none: !!v.none, next: v.none ? '' : `${v.date}T${v.time}` })
      saved('Follow-up saved')
    },
  })
}

function History({ items }) {
  if (!items?.length) return null
  return (
    <div style={{ padding: '14px 0' }}>
      <div className="drawer-eyebrow">History</div>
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
      title: `Change status to ${status}`, submitLabel: 'Change Status', message: `${l.name} (${l.id}) is now ${l.status}.`,
      fields: [{ k: 'remark', label: 'Remark (optional)', type: 'textarea', wide: true }], resolve,
      onSubmit: async (v) => {
        await api.patch(url('/sales/leads', l.id), { status, remark: v.remark })
        saved('Status updated')
        // These two statuses continue with their own form, as in the original portal.
        if (status === 'APPT FIXED') nav(`/sales/schedule-appointment?lead=${l.id}`)
        if (status === 'QUOTATION SEND') nav(`/sales/quotation-form?lead=${l.id}`)
      },
    })
  })
  const cfg = {
    title: 'Lead Management', sub: 'All leads across sources, services and owners', path: '/sales/leads', lookup: '/team/sales/names?role=Sales Manager',
    name: (l) => l.name, newLabel: 'Add New Lead', newTo: '/sales/add-lead', editTo: (l) => `/sales/add-lead?id=${l.id}`, canDelete: () => true,
    empty: 'No leads yet. Click Add New Lead to create one.',
    tiles: (r) => [
      ['Total Leads', r.length], ['Unassigned', r.filter((l) => unassigned(l.manager)).length], ['New Lead', r.filter((l) => l.status === 'NEW LEAD').length],
      ['Follow-up Due', r.filter((l) => toISO(l.followUp) && toISO(l.followUp) <= todayISO() && !CLOSED.includes(l.status)).length],
    ],
    filters: [
      { label: 'STATUS (ALL)', options: () => LEAD_STATUS.map((s) => s[0]), match: (r, v) => r.status === v },
      pick('LEAD SOURCE (ALL)', (l) => l.source), pick('SERVICES (ALL)', (l) => l.services), pick('ASSIGN TO (ALL)', (l) => (unassigned(l.manager) ? 'Unassigned' : l.manager)),
    ],
    cols: ['S.No.', 'Date', 'Lead ID', 'Customer Name', 'Work Type', 'Project Location', 'Services', 'Project Value', 'Phone Number', 'Email', 'City', 'Expected Start', 'Area (sq ft)', 'Status', 'Design Req', 'Assign To', 'Follow-up', 'Actions', 'Notes'],
    row: (l, i) => [
      String(i + 1), dmy(l.date || l.createdAt), l.id, { av: l.name || '—' }, l.workType, l.location, l.services, num(l.projectValue) ? inr(l.projectValue) : '', l.phone, l.email, l.city, dmy(l.expectedStart, ''), l.area,
      { sel: l.status, opts: LEAD_STATUS, save: (v) => setStatus(l, v) },
      { sel: l.designReq || 'No', opts: [['Yes', 'green'], ['No', 'gray']], save: (v) => act(() => api.patch(url('/sales/leads', l.id), { designReq: v }), 'Updated') },
      getSalesRole() === 'Sales Manager' ? (unassigned(l.manager) ? { tag: 'UNASSIGNED', k: 'gray' } : { av: l.manager })
        : { sel: unassigned(l.manager) ? 'Unassigned' : l.manager, opts: [['Unassigned', 'gray'], ...cfg.look.map((u) => [u.name, 'blue'])], save: (v) => act(() => api.patch(url('/sales/leads', l.id), { manager: v }), v === 'Unassigned' ? 'Lead unassigned' : `Assigned to ${v}`) },
      dmyt(l.followUp, ''), { links: [['View', () => cfg.open(l)], ['Edit', () => nav(cfg.editTo(l))], ['Follow-up', () => followUpDialog(l)]] }, l.notes,
    ],
    details: (l) => [
      ['Lead ID', l.id], ['Date', dmy(l.date || l.createdAt)], ['Company', l.company], ['Phone', l.phone], ['Email', l.email], ['Source', l.source], ['Service', l.services], ['Location', l.location],
      ['Project type', l.projectType], ['Area', l.area], ['Project value', num(l.projectValue) ? inr(l.projectValue) : ''], ['Expected start', dmy(l.expectedStart, '')], ['Design required', l.designReq],
      ['Assigned to', unassigned(l.manager) ? 'Unassigned' : l.manager], ['Next follow-up', dmyt(l.followUp, '')], ['Notes', l.notes], ...files(l.attachments),
    ],
    extra: (l) => <History items={l.history} />,
    actions: (l) => [
      { label: 'Follow-up', run: () => followUpDialog(l) },
      { label: 'Appointment', run: () => nav(`/sales/schedule-appointment?lead=${l.id}`) },
      { label: 'Quotation', run: () => nav(`/sales/quotation-form?lead=${l.id}`) },
    ],
  }
  return cfg
}

const STAGES = [['New', 'teal'], ['Hot', 'red'], ['Warm', 'amber'], ['Cold', 'blue'], ['Appointment Fixed', 'green'], ['Lost', 'gray']]
const pipeline = (nav) => {
  const patch = (p, body) => act(() => api.patch(url('/sales/pipeline', p.id), body), 'Updated')
  const edit = (p) => formDialog({
    title: `Edit opportunity: ${p.customer}`,
    fields: [
      { k: 'value', label: 'Project value (₹)', type: 'amount', positive: true, required: true }, { k: 'stage', label: 'Stage', type: 'select', options: STAGES.map((s) => s[0]) },
      { k: 'expectedClose', label: 'Expected close', type: 'date' }, { k: 'followUp', label: 'Follow-up', type: 'date' },
    ],
    values: { value: String(p.value || ''), stage: p.stage, expectedClose: toISO(p.expectedClose), followUp: toISO(p.followUp) },
    onSubmit: async (v) => { await api.patch(url('/sales/pipeline', p.id), { ...v, value: num(v.value) }); saved('Opportunity updated') },
  })
  const cfg = {
    title: 'Sales Pipeline', sub: 'Open opportunities by stage', path: '/sales/pipeline', name: (p) => p.customer, canDelete: () => true,
    empty: 'No opportunities yet. A lead appears here once it has a project value.',
    tiles: (r) => {
      const of = (s) => r.filter((p) => p.stage === s)
      return [['Total Pipeline', of('Lost').length ? r.length - of('Lost').length : r.length, 'All open deals', 'indigo', 'filter'], ['Hot', short(sum(of('Hot'), 'value')), 'Total value · high probability', 'red', 'flame'],
        ['Warm', short(sum(of('Warm'), 'value')), 'Total value · medium probability', 'amber', 'activity'], ['Cold', short(sum(of('Cold'), 'value')), 'Total value · low probability', 'cyan', 'snow'], ['Lost', of('Lost').length, 'Closed deals', 'red', 'xcircle']]
    },
    filters: [{ label: 'Filter by Stage', options: () => STAGES.map((s) => s[0]), match: (r, v) => r.stage === v }, pick('Filter by Sales Executive', (p) => p.assignedTo), pick('Filter by Service', (p) => p.service)],
    cols: ['Lead id', 'Customer', 'Service', 'Stage', 'Assigned to', 'Expected close', 'Project value', 'Last activity', 'Follow-up', 'Actions'],
    row: (p) => [p.leadId || p.id, { av: p.customer || '—' }, p.service, { sel: p.stage, opts: STAGES, save: (v) => patch(p, { stage: v }) }, p.assignedTo ? { av: p.assignedTo } : '',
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
  const upload = async (q) => { const f = await pickAndUpload('sales', { accept: '.pdf' }); if (f) act(() => api.patch(url('/sales/quotations', q.id), { file: f }), 'Quotation uploaded. Waiting for approval.') }
  const locked = (q) => q.approvalStatus === 'Approved'
  const cfg = {
    title: 'Quotations', sub: 'Prepared and sent quotations', path: '/sales/quotations', name: (q) => q.client,
    newLabel: 'Upload Quotation', newTo: '/sales/quotation-form', editTo: (q) => (locked(q) ? null : `/sales/quotation-form?id=${q.id}`), canDelete: (q) => !locked(q) || getSalesRole() !== 'Sales Manager',
    empty: 'No quotations yet. Click Upload Quotation to add one.',
    tiles: (r) => [['Requested Quotations', r.length, 'All quotation requests', 'blue', 'doc'], ['Pending Quotations', r.filter((q) => q.approvalStatus === 'Pending').length, 'Awaiting approval', 'amber', 'clock'],
      ['Completed Quotations', r.filter((q) => ['Prepared', 'Sent'].includes(q.quotationStatus)).length, 'Prepared & sent to clients', 'blue', 'send'], ['Approved Quotations', r.filter(locked).length, 'Accepted quotations', 'green', 'thumbup']],
    filters: [{ label: 'Approval Status', options: () => APPROVAL.map((a) => a[0]), match: (r, v) => r.approvalStatus === v }],
    cols: ['Description', 'Amount', 'Lead ID', 'Customer Name', 'Approval Status', 'Quotations Status', 'Upload Quotation', 'Action'],
    row: (q) => [q.description || q.project, inr(q.amount), q.leadId, { av: q.client || '—', sub: q.services || q.project }, { sel: q.approvalStatus, opts: APPROVAL },
      { sel: q.quotationStatus, opts: QSTATUS, save: locked(q) ? undefined : (v) => act(() => api.patch(url('/sales/quotations', q.id), { quotationStatus: v }), 'Updated') },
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
  printPage(`Order Confirmation ${o.id}`, `<h2>Client &amp; project</h2>${kv([['Lead ID', o.leadId], ['Client', o.client], ['Location', o.location], ['Mobile', o.mobile], ['Billing name', o.billingName], ['GST', o.gst], ['Site address', o.siteAddress], ['Billing address', o.billingAddress], ['Salesperson', o.salesperson], ['Date of order', dmy(o.dateOfOrder)], ['Proposal ref', o.proposalRef]])}
  <h2>Scope &amp; timeline</h2>${kv([['Type of project', o.type], ['Size / area', o.size], ['3D design', o.design3d ? 'Yes' : 'No'], ['2D design', o.design2d ? 'Yes' : 'No'], ['Transport in client scope', o.transportClientScope], ['Scaffolding in client scope', o.scaffoldingClientScope], ['Start', dmy(o.startDate)], ['Completion', dmy(o.completionDate)], ['Lead time', o.leadTime]])}
  <h2>Pricing</h2>${kv([['Quoted price', inr(o.value)]])}${tableHtml(['Payment term', '%', 'Amount'], (o.paymentTerms || []).map((t) => [t.term, `${t.percentage}%`, inr(t.value)]))}<p>Signature: ${String(o.signature || '').replace(/[<>&]/g, '')}</p>`)
}
const orders = (nav) => {
  const cfg = {
    title: 'Order Confirm', sub: 'Manage all sales to project handovers.', path: '/sales/orders', name: (o) => o.client, dateOf: (o) => toISO(o.dateOfOrder || o.createdAt),
    newLabel: 'New Handover Form', newTo: '/sales/order-confirm', editTo: (o) => `/sales/order-confirm?id=${o.id}`, canDelete: () => getSalesRole() !== 'Sales Manager',
    filters: ['From', 'To', pick('All Managers', (o) => o.manager || o.salesperson)], empty: 'No orders yet. Click New Handover Form to confirm one.',
    cols: ['Lead id', 'Client name', 'Project type', 'Location', 'Salesperson', 'Value', 'Actions'],
    row: (o) => [{ two: o.leadId || '—', sub: o.id }, { av: o.client || '—' }, o.type, o.location, { av: o.salesperson || '—' }, short(o.value), { acts: [['view', () => cfg.open(o)], ['edit', () => nav(cfg.editTo(o))], ['print', () => printOrder(o), 'Print / PDF'], cfg.canDelete(o) && ['delete', () => cfg.remove(o)]] }],
    details: (o) => [['Order', o.id], ['Lead ID', o.leadId], ['Mobile', o.mobile], ['Site address', o.siteAddress], ['GST', o.gst], ['Salesperson', o.salesperson], ['Date of order', dmy(o.dateOfOrder)], ['Proposal ref', o.proposalRef], ['Project type', o.type], ['Size / area', o.size], ['Start', dmy(o.startDate)], ['Completion', dmy(o.completionDate)], ['Lead time', o.leadTime], ['Quoted price', inr(o.value)],
      ...(o.paymentTerms || []).map((t) => [t.term, `${t.percentage}% · ${inr(t.value)}`])],
    actions: (o) => [{ label: 'Print / PDF', run: () => printOrder(o) }, { label: 'Record payment', kind: 'ok-btn', run: () => nav(`/sales/record-payment?lead=${o.leadId}`) }],
  }
  return cfg
}

const PSTATUS = [['Paid', 'green'], ['Partial', 'amber'], ['Pending', 'amber'], ['Overdue', 'red']]
export function logPayment(p) {
  formDialog({
    title: `Log payment: ${p.customer}`, submitLabel: 'Log Payment', message: `${inr(p.pendingPayments)} is pending on ${p.id}.`, values: { date: todayISO() },
    fields: [{ k: 'amount', label: 'Amount (₹)', type: 'amount', positive: true, required: true, check: (a) => (num(a) > num(p.pendingPayments) ? `Only ${inr(p.pendingPayments)} is pending` : '') }, { k: 'date', label: 'Payment date', type: 'date', required: true },
      { k: 'method', label: 'Payment method', type: 'select', required: true, options: ['Bank Transfer', 'UPI', 'Cheque', 'Cash'] }, { k: 'transactionId', label: 'Transaction ID / Cheque No.', show: (v) => v.method !== 'Cash' }, { k: 'cashPaidBy', label: 'Cash paid by', show: (v) => v.method === 'Cash' },
      { k: 'note', label: 'Note', type: 'textarea', wide: true }],
    onSubmit: async (v) => { await api.post(`${url('/sales/payments', p.id)}/log`, { ...v, amount: num(v.amount) }); saved('Payment logged') },
  })
}
const printInvoice = (p) => printPage(`Invoice ${p.id}`, `${kv([['Customer', p.customer], ['Lead ID', p.leadId], ['Due date', dmy(p.dueDate)], ['Manager', p.manager]])}
  <h2>Amounts</h2>${tableHtml(['Description', 'Amount'], [['Order value', inr(p.orderValue)], ['Invoice value', inr(p.invoiceValue)], ['Collected', inr(p.amountCollected)], ['Pending', inr(p.pendingPayments)]])}
  ${p.log?.length ? `<h2>Payments received</h2>${tableHtml(['Date', 'Amount', 'Method', 'Reference'], p.log.map((l) => [dmy(l.at), inr(l.amount), l.method, l.transactionId]))}` : ''}`)
const payments = (nav) => {
  const patch = (p, body, msg = 'Updated') => act(() => api.patch(url('/sales/payments', p.id), body), msg)
  const cfg = {
    title: 'Payment Collection', sub: 'Invoices, collections and dues', path: '/sales/payments', name: (p) => p.customer, dateOf: (p) => toISO(p.paymentDate || p.createdAt),
    newLabel: 'Record Payment', newTo: '/sales/record-payment', editTo: (p) => `/sales/record-payment?id=${p.id}`, canDelete: () => getSalesRole() !== 'Sales Manager',
    filters: ['From', 'To', pick('All Managers', (p) => p.manager)], empty: 'No payments yet. Click Record Payment to add one.',
    tiles: (r) => [['Total Collected', short(sum(r, 'amountCollected')), 'Total Collected', 'green', 'checkcircle'], ['Upcoming Dues', short(sum(r, 'upcomingDues')), 'Upcoming Dues', 'blue', 'clock'], ['Pending Payments', short(sum(r, 'pendingPayments')), 'Pending Payments', 'amber', 'alert'], ['Overdue Payments', short(sum(r, 'overduePayments')), 'Overdue Payments', 'red', 'xcircle']],
    cols: ['Lead id', 'Customer', 'Order value', 'Amount collect', 'Pending payments', 'Upcoming dues', 'Overdue payments', 'Invoice value', 'Method', 'Due date', 'Status', 'Actions'],
    row: (p) => [{ two: p.leadId || '—', sub: p.id }, { av: p.customer || '—' }, inr(p.orderValue), inr(p.amountCollected), inr(p.pendingPayments), inr(p.upcomingDues), inr(p.overduePayments), inr(p.invoiceValue), p.method, { date: p.dueDate, save: (v) => patch(p, { dueDate: v }, 'Due date saved') }, { sel: p.status, opts: PSTATUS },
      { acts: [['view', () => cfg.open(p)], ['edit', () => nav(cfg.editTo(p))], num(p.pendingPayments) > 0 && ['money', () => logPayment(p)], ['download', () => (p.invoiceFile ? downloadFile(p.invoiceFile) : printInvoice(p)), 'Download invoice'], cfg.canDelete(p) && ['delete', () => cfg.remove(p)]] }],
    details: (p) => [['Invoice', p.id], ['Lead ID', p.leadId], ['Order value', inr(p.orderValue)], ['Invoice value', inr(p.invoiceValue)], ['Collected', inr(p.amountCollected)], ['Pending', inr(p.pendingPayments)], ['Upcoming dues', inr(p.upcomingDues)], ['Overdue', inr(p.overduePayments)], ['Method', p.method], ['Reference', p.transactionId || p.cashPaidBy], ['Payment date', dmy(p.paymentDate)], ['Due date', dmy(p.dueDate)], ['Manager', p.manager], ['Notes', p.notes], ['Last reminder', dmyt(p.reminderSentAt)], ['Invoice file', p.invoiceFile ? { file: p.invoiceFile, open: () => openFile(p.invoiceFile) } : '']],
    extra: (p) => <History items={(p.log || []).map((l) => ({ message: `${inr(l.amount)} received${l.method ? ` by ${l.method}` : ''}`, remark: [l.transactionId, l.note].filter(Boolean).join(' · '), timestamp: dmy(l.at), by: l.by }))} />,
    actions: (p) => [
      num(p.pendingPayments) > 0 && { label: 'Log payment', kind: 'ok-btn', run: () => logPayment(p) },
      num(p.pendingPayments) > 0 && { label: 'Remind', run: () => act(() => api.post(`${url('/sales/payments', p.id)}/reminder`), p.manager ? `Reminder sent to ${p.manager}` : 'Reminder sent') },
      { label: 'Upload invoice', run: async () => { const f = await pickAndUpload('sales'); if (f) patch(p, { invoiceFile: f }, 'Invoice uploaded') } }, { label: 'Print invoice', run: () => printInvoice(p) },
    ],
  }
  return cfg
}

export default { 'lead-management': leads, 'sales-pipeline': pipeline, quotations, 'order-confirmation': orders, 'payment-collection': payments }
