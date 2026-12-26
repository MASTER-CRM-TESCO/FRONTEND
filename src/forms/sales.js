// Sales forms. Fields, options and rules follow the original Sales Coordinator / Manager / Head portals.
import { todayISO, num, inr, dmy } from '../lib/format.js'
import { pref } from '../lib/prefs.js'

export const SERVICES = ['PEB Building', 'Tensile', 'Other Roofing', '2D Design', '3D Design', 'Other Service']
export const LEAD_STATUS = [['NEW LEAD', 'teal'], ['HOT', 'red'], ['WARM', 'amber'], ['COLD', 'blue'], ['APPT FIXED', 'green'], ['QUOTATION SEND', 'violet'], ['NEGOTIATION', 'amber'], ['ORDER CONFIRMED', 'green'], ['PAYMENT COLLECTION', 'blue'], ['COMPLETED', 'green'], ['JUNK', 'gray'], ['LOST', 'red']]
const TIMELINE = ['Immediately', 'Within 1 Month', 'Within 3 Months', 'Just Planning', 'Other']
const TERMS = [['Advance with PO', 10], ['After Drawing Approval', 30], ['After Structure Work Complete', 40], ['After Completion', 20]]
const terms = (total) => TERMS.map(([term, percentage]) => ({ term, percentage, value: total ? Math.round(total * percentage) / 100 : '' }))
const reprice = (list, total) => (list || []).map((t) => ({ ...t, value: total ? Math.round(total * num(t.percentage)) / 100 : '' }))

const managers = (ctx) => (ctx.team || []).filter((u) => u.role === 'Sales Manager').map((u) => u.name)
const managerOptions = (vals, ctx) => {
  const list = managers(ctx)
  const own = ctx.user.access.some((a) => a.module === 'sales' && a.role === 'Sales Manager') && !ctx.user.access.some((a) => a.module === 'sales' && a.role !== 'Sales Manager')
  if (own) return [ctx.user.name]
  if (vals.manager && !list.includes(vals.manager)) list.unshift(vals.manager)
  return list
}
const myself = (ctx) => (managerOptions({}, ctx).length === 1 && managerOptions({}, ctx)[0] === ctx.user.name ? ctx.user.name : '')
const leadOptions = (vals, ctx) => ctx.leads.map((l) => [l.id, `${l.id} · ${l.name}${l.location ? ` · ${l.location}` : ''}`])
const leadOf = (id, ctx) => ctx.leads.find((l) => l.id === id)
const team = '/team/sales/names'
const okPhone = (p) => (/^[\d\s()+\-/.,]+$/.test(p || '') ? p : '')
const days = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) : NaN)
const leadTime = (vals) => { const d = days(vals.startDate, vals.completionDate); return Number.isNaN(d) || d < 0 ? '' : `${d} days` }
const DECLARE = 'I confirm that all details communicated to the client and project team are accurate and have been agreed upon. I also acknowledge that the project will commence once the design has been confirmed.'

// The handover form is used on its own and, without required fields, inside the lead wizard.
const orderGroups = (need) => [
  { title: '1. Client & Project Details', icon: 'id', fields: [
    { k: 'client', label: 'Client Name', required: need }, { k: 'orderLocation', label: 'Project Location', required: need },
    { k: 'contact', label: 'Contact Details (Phone/Email)' }, { k: 'billingName', label: 'Billing Name' },
    { k: 'mobile', label: 'Mobile Number', type: 'phone', required: need }, { k: 'altMobile', label: 'Alternate Mobile Number', type: 'phone' },
    { k: 'siteAddress', label: 'Site Address', type: 'textarea', required: need }, { k: 'billingAddress', label: 'Billing Address', type: 'textarea' },
    { k: 'gst', label: 'GST Number' }, { k: 'emailWhatsapp', label: 'Email ID / WhatsApp Number' },
    { k: 'salesperson', label: 'Salesperson Name', required: need }, { k: 'dateOfOrder', label: 'Date of Order', type: 'date', required: need },
    { k: 'proposalRef', label: 'Proposal Ref No', required: need },
  ] },
  { title: '2. Scope of Work', icon: 'clip', fields: [
    { k: 'orderType', label: 'Type of Project', required: need }, { k: 'size', label: 'Project Size/Area', required: need },
    { k: 'design3d', label: '3D Design', type: 'check' }, { k: 'design2d', label: '2D Design', type: 'check' },
    { k: 'transportClientScope', label: 'Transportation Client Scope', type: 'toggle', options: ['Yes', 'No'] },
    { k: 'scaffoldingClientScope', label: 'Scaffolding Client Scope', type: 'toggle', options: ['Yes', 'No'] },
  ] },
  { title: '3. Timeline & Delivery Commitment', icon: 'cal', fields: [
    { k: 'startDate', label: 'Tentative Start Date', type: 'date', required: need },
    { k: 'completionDate', label: 'Tentative Completion Date', type: 'date', required: need, min: (v) => v.startDate, minMessage: 'Completion cannot be before the start date' },
    { k: 'leadTime', label: 'Lead Time Promised', type: 'readonly', value: leadTime, placeholder: 'Auto-calculated' },
  ] },
  { title: '4. Pricing & Payment Terms', icon: 'wallet', fields: [
    { k: 'value', label: 'Quoted Price', type: 'amount', positive: true, required: need },
    { k: 'paymentTerms', label: 'Payment Terms Schedule', type: 'milestone', of: 'value', wide: true },
  ] },
  { title: '5. Confirmations & Declarations', icon: 'shield', fields: [
    { k: 'declaration', label: 'Salesperson Declaration', type: 'check', text: DECLARE, wide: true, required: need },
    { k: 'signature', label: 'Signature of Salesperson', type: 'sign', wide: true },
  ] },
]
const checkTerms = (list) => {
  if (!list?.length) return ''
  if (list.some((t) => !String(t.term || '').trim() || num(t.percentage) <= 0)) return 'Every payment term needs a name and a percentage.'
  const sum = list.reduce((s, t) => s + num(t.percentage), 0)
  return Math.abs(sum - 100) > 0.01 ? `Payment terms must add up to 100%. They add up to ${+sum.toFixed(2)}%.` : ''
}

const WIZARD = ['serviceDetail', 'projectType', 'structureType', 'siteCondition', 'soilTest', 'area', 'siteVisit', 'startWhen', 'quotationType', 'projectValue', 'quotationFile',
  ...orderGroups(false).flatMap((g) => g.fields.map((f) => f.k)).filter((k) => k !== 'leadTime')]

const addLead = {
  title: 'Add New Lead', editTitle: 'Edit Lead', sub: 'Lead details, project, quotation and order information', submitLabel: 'Submit Lead',
  module: 'sales', path: '/sales/leads', back: '/sales/lead-management', review: true, sources: { team },
  steps: ['Basic Info', 'Project Details', 'Quotations', 'Order Confirm', 'Review'],
  stepGroups: [
    [{ title: 'Basic Information', icon: 'lead', fields: [
      { k: 'name', label: 'Customer Name', required: true }, { k: 'company', label: 'Company Name' },
      { k: 'phone', label: 'Phone Number', type: 'phone', required: true }, { k: 'email', label: 'Email Address', type: 'email' },
      { k: 'source', label: 'Lead Source', type: 'select', required: true, options: ['WEBSITE ENQUIRY', 'REFERRAL', 'META LEADS', 'GOOGLE ADS', 'WALK-IN', 'OTHER'] },
      { k: 'services', label: 'Service', type: 'select', required: true, options: SERVICES },
      { k: 'otherService', label: 'Specify Service', required: true, show: (v) => v.services === 'Other Service' },
      { k: 'location', label: 'Project Location' },
      { k: 'manager', label: 'Assigned Manager', type: 'select', placeholder: 'Select Manager', options: (v, ctx) => (myself(ctx) ? [ctx.user.name] : ['Unassigned', ...managerOptions(v, ctx)]), required: true },
      { k: 'expectedStart', label: 'Expected Timeline', type: 'select', placeholder: 'Select Expected Timeline', options: TIMELINE },
      { k: 'followUp', label: 'Next Follow-up Date & Time', type: 'datetime' },
      { k: 'status', label: 'Status', type: 'select', required: true, options: LEAD_STATUS.map((s) => s[0]) },
    ] }],
    [
      { title: 'Project Details', icon: 'build', fields: [
        { k: 'serviceDetail', label: 'Service Category', type: 'chips', wide: true, options: ['PEB Building', 'Tensile', 'Other roofing', 'Other Service'] },
        { k: 'projectType', label: 'Project Type', type: 'chips', wide: true, options: ['Industrial', 'Warehouse', 'Commercial', 'Cold Storage', 'Institutional', 'Other'] },
        { k: 'structureType', label: 'Structure Type', type: 'chips', wide: true, options: ['Clear Span', 'Multi-span', 'Mezzanine', 'Multi-storey', 'Other'] },
        { k: 'siteCondition', label: 'Site Condition', type: 'chips', wide: true, options: ['Flat', 'Slope', 'Filled', 'Rock', 'Other'] },
        { k: 'soilTest', label: 'Soil Test Done?', type: 'toggle', options: ['Done', 'Not Done'] },
        { k: 'designReq', label: 'Design Required?', type: 'toggle', options: ['Yes', 'No'] },
      ] },
      { title: 'Final Project Details', icon: 'doc', fields: [
        { k: 'area', label: 'Approximate Area' }, { k: 'siteVisit', label: 'Site Visit Required?', type: 'toggle', options: ['Yes', 'No'] },
        { k: 'startWhen', label: 'Expected Start Date', type: 'chips', wide: true, options: TIMELINE },
        { k: 'notes', label: 'Notes', type: 'textarea', wide: true },
      ] },
    ],
    [{ title: 'Quotation', icon: 'quote', fields: [
      { k: 'leadId', label: 'Lead ID', type: 'readonly', value: (v, ctx) => ctx.rec?.id || 'Pending Generation' },
      { k: 'client', label: 'Client Name' },
      { k: 'quoteService', label: 'Services', type: 'select', wide: true, options: SERVICES },
      { k: 'quotationType', label: 'Quotation Type', type: 'select', options: ['Initial Quotation', 'Revised Quotation', 'Final Quotation'] },
      { k: 'projectValue', label: 'Project Value (₹)', type: 'amount' },
      { k: 'quotationFile', label: 'Upload File (PDF)', type: 'file', accept: '.pdf' },
      { k: 'attachments', label: 'Attachments', type: 'files', wide: true },
    ] }],
    orderGroups(false),
    [{ title: 'Review & submit', icon: 'check', review: true, fields: [] }],
  ],
  init: (ctx) => ({ status: 'NEW LEAD', manager: myself(ctx), designReq: 'No', paymentTerms: terms(0), dateOfOrder: '' }),
  fromRec: (r) => ({
    ...(r.wizard || {}), ...Object.fromEntries(['name', 'company', 'phone', 'email', 'source', 'location', 'manager', 'expectedStart', 'status', 'projectType', 'area', 'designReq', 'notes', 'attachments'].map((k) => [k, r[k] ?? r.wizard?.[k] ?? ''])),
    services: SERVICES.includes(r.services) || !r.services ? r.services || '' : 'Other Service', otherService: SERVICES.includes(r.services) ? '' : r.services || '',
    followUp: /^\d{4}-\d{2}-\d{2}T/.test(r.followUp || '') ? r.followUp.slice(0, 16) : /^\d{4}-\d{2}-\d{2}$/.test(r.followUp || '') ? `${r.followUp}T10:00` : '',
    projectValue: r.projectValue ? String(num(r.projectValue)) : '', attachments: r.attachments || [],
    paymentTerms: r.wizard?.paymentTerms || terms(num(r.projectValue)),
  }),
  // Later steps start from what was already typed, until they are changed by hand.
  onChange(k, v, s) {
    const p = {}
    const follow = (from, to) => { if (k === from && (!s[to] || s[to] === s[from])) p[to] = v }
    follow('name', 'client'); follow('location', 'orderLocation'); follow('phone', 'mobile'); follow('manager', 'salesperson'); follow('services', 'orderType'); follow('services', 'quoteService'); follow('area', 'size'); follow('email', 'contact')
    if (k === 'services') p.serviceDetail = { 'Other Roofing': 'Other roofing' }[v] || (['PEB Building', 'Tensile', 'Other Service'].includes(v) ? v : s.serviceDetail)
    if (k === 'projectValue' && (!s.value || s.value === s.projectValue)) { p.value = v; p.paymentTerms = reprice(s.paymentTerms, num(v)) }
    if (k === 'value') p.paymentTerms = reprice(s.paymentTerms, num(v))
    return p
  },
  check: (v, step) => (step === 3 ? checkTerms(v.paymentTerms) : ''),
  toBody(v, ctx) {
    const service = v.services === 'Other Service' ? v.otherService : v.services
    return {
      name: v.name, company: v.company, phone: v.phone, email: v.email, source: v.source, services: service, workType: service,
      location: v.location, city: ctx.rec?.city || v.location, manager: v.manager || 'Unassigned', expectedStart: v.startWhen || v.expectedStart, followUp: v.followUp, status: v.status,
      projectType: v.projectType, area: v.area, designReq: v.designReq || 'No', notes: v.notes, priority: ctx.rec?.priority || pref('leadPriority').replace(' Priority', ''), projectValue: v.projectValue ? String(num(v.projectValue)) : '', attachments: v.attachments || [],
      wizard: Object.fromEntries(WIZARD.filter((k) => v[k] !== undefined && v[k] !== '').map((k) => [k, v[k]])), ...(ctx.rec ? { edited: true } : {}),
    }
  },
  saved: (r, ctx) => (ctx.rec ? `Lead ${r.id} updated` : `Lead ${r.id} created`),
}

const quotation = {
  title: 'Quotation', editTitle: 'Edit Quotation', sub: 'Prepare and upload a quotation', submitLabel: 'Submit Quotation',
  module: 'sales', path: '/sales/quotations', back: '/sales/quotations', sources: { leads: '/sales/leads' },
  groups: [{ title: 'Quotation', icon: 'quote', fields: [
    { k: 'leadId', label: 'Lead ID', type: 'picker', required: true, options: leadOptions, show: (v, ctx) => !ctx.rec },
    { k: 'leadShown', label: 'Lead ID', type: 'readonly', value: (v, ctx) => ctx.rec?.leadId, show: (v, ctx) => !!ctx.rec },
    { k: 'client', label: 'Client Name', required: true },
    { k: 'services', label: 'Services', type: 'select', wide: true, options: SERVICES },
    { k: 'quotationType', label: 'Quotation Type', type: 'select', options: ['Initial Quotation', 'Revised Quotation', 'Final Quotation'] },
    { k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] },
    { k: 'amount', label: 'Project Value (₹)', type: 'amount', positive: true, required: true },
    { k: 'gst', label: 'GST' },
    { k: 'file', label: 'Upload File (PDF)', type: 'file', accept: '.pdf', required: true, help: 'The Sales Head reviews this file.' },
    { k: 'attachments', label: 'Attachments', type: 'files', wide: true },
  ] }],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { quotationType: 'Initial Quotation', priority: 'Medium', ...(l ? this.onChange('leadId', l.id, {}, ctx) : {}), leadId: l?.id || '' } },
  fromRec: (r) => ({ ...r, amount: String(num(r.amount)) }),
  onChange(k, v, s, ctx) {
    const l = k === 'leadId' && leadOf(v, ctx)
    return l ? { client: l.name, services: l.services, amount: num(l.projectValue) ? String(num(l.projectValue)) : '', ...(l.wizard?.quotationFile && !s.file ? { file: l.wizard.quotationFile } : {}) } : {}
  },
  toBody: (v) => ({ leadId: v.leadId, client: v.client, services: v.services, quotationType: v.quotationType, priority: v.priority, amount: num(v.amount), gst: v.gst, file: v.file, attachments: v.attachments || [] }),
  saved: (r) => `Quotation ${r.id} saved. It is waiting for the Sales Head's approval.`,
}

const [client, scope, timeline, pricing, declare] = orderGroups(true)
const order = {
  title: 'Order Confirmation', editTitle: 'Edit Order Confirmation', sub: 'Confirm order and hand over to projects', submitLabel: 'Confirm Order',
  module: 'sales', path: '/sales/orders', back: '/sales/order-confirmation', sources: { leads: '/sales/leads', orders: '/sales/orders' },
  steps: ['Client & Project', 'Scope & Timeline', 'Pricing & Declaration'],
  stepGroups: [
    [{ ...client, fields: [
      { k: 'leadId', label: 'Lead ID', type: 'picker', required: true, wide: true, show: (v, ctx) => !ctx.rec, options: (v, ctx) => leadOptions(v, ctx).filter(([id]) => !ctx.orders.some((o) => o.leadId === id)), help: 'Choosing a lead fills in the details below.' },
      ...client.fields] }],
    [scope, timeline], [pricing, declare],
  ],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { dateOfOrder: todayISO(), transportClientScope: 'No', scaffoldingClientScope: 'No', paymentTerms: terms(0), ...(l ? { leadId: l.id, ...this.onChange('leadId', l.id, { paymentTerms: terms(0) }, ctx) } : {}) } },
  fromRec: (r) => ({ ...r, orderLocation: r.location, orderType: r.type, value: String(r.value || ''), paymentTerms: r.paymentTerms?.length ? r.paymentTerms : terms(r.value) }),
  onChange(k, v, s, ctx) {
    if (k === 'value') return { paymentTerms: reprice(s.paymentTerms, num(v)) }
    const l = k === 'leadId' && leadOf(v, ctx)
    if (!l) return {}
    const w = l.wizard || {}, value = w.value || (num(l.projectValue) ? String(num(l.projectValue)) : '')
    return {
      ...w, client: w.client || l.name, orderLocation: w.orderLocation || l.location, mobile: w.mobile || okPhone(l.phone), contact: w.contact || l.email || okPhone(l.phone), emailWhatsapp: w.emailWhatsapp || l.email,
      salesperson: w.salesperson && !/unassigned/i.test(w.salesperson) ? w.salesperson : /unassigned/i.test(l.manager || 'unassigned') ? '' : l.manager,
      orderType: w.orderType || l.services, size: w.size || l.area, siteAddress: w.siteAddress || l.location, dateOfOrder: w.dateOfOrder || s.dateOfOrder || todayISO(),
      value, paymentTerms: reprice(w.paymentTerms?.length ? w.paymentTerms : s.paymentTerms, num(value)),
    }
  },
  check: (v, step) => (step === 2 ? (v.paymentTerms?.length ? checkTerms(v.paymentTerms) : 'Add the payment terms.') : ''),
  toBody: (v) => ({
    ...Object.fromEntries(['leadId', 'client', 'contact', 'billingName', 'mobile', 'altMobile', 'siteAddress', 'billingAddress', 'gst', 'emailWhatsapp', 'salesperson', 'dateOfOrder', 'proposalRef', 'size', 'design3d', 'design2d', 'transportClientScope', 'scaffoldingClientScope', 'startDate', 'completionDate', 'paymentTerms', 'declaration', 'signature'].map((k) => [k, v[k]])),
    location: v.orderLocation, type: v.orderType, value: num(v.value),
  }),
  saved: (r, ctx) => (ctx.rec ? `Order ${r.id} updated` : `Order ${r.id} confirmed`),
}

const appointment = {
  title: 'Schedule New Appointment', editTitle: 'Edit Appointment', sub: 'Book a client meeting or site visit', submitLabel: 'Schedule Appointment',
  module: 'sales', path: '/sales/appointments', back: '/sales/appointments', sources: { leads: '/sales/leads', team },
  groups: [{ title: 'Appointment', icon: 'cal', fields: [
    { k: 'title', label: 'Title', wide: true },
    { k: 'leadId', label: 'Lead (Customer)', type: 'picker', options: leadOptions, required: true, show: (v, ctx) => !ctx.rec },
    { k: 'customer', label: 'Customer', required: true, show: (v, ctx) => !!ctx.rec },
    { k: 'manager', label: 'Assign to Manager', type: 'select', placeholder: 'Select manager', options: managerOptions },
    { k: 'phone', label: 'Phone', type: 'phone' }, { k: 'location', label: 'Location' },
    { k: 'date', label: 'Date', type: 'date', required: true, min: (v) => (v._id ? undefined : todayISO()), minMessage: 'The date cannot be in the past' },
    { k: 'timeStart', label: 'Start Time', type: 'time', required: true },
    { k: 'timeEnd', label: 'End Time', type: 'time', required: true, check: (t, v) => (v.timeStart && t <= v.timeStart ? 'End time must be after the start time' : '') },
    { k: 'type', label: 'Type', type: 'select', options: ['Appointment', 'Site Visit'], required: true },
    { k: 'status', label: 'Status', type: 'readonly', value: (v, ctx) => (ctx.rec ? ctx.rec.status : v.manager ? 'Assigned' : 'Waiting') },
  ] }],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { type: ctx.params.get('type') === 'visit' ? 'Site Visit' : 'Appointment', date: todayISO(), manager: myself(ctx), ...(l ? { leadId: l.id, ...this.onChange('leadId', l.id, {}, ctx) } : {}) } },
  fromRec: (r) => ({ ...r, phone: okPhone(r.phone) }),
  onChange(k, v, s, ctx) {
    const l = k === 'leadId' && leadOf(v, ctx)
    return l ? { customer: l.name, phone: okPhone(l.phone), location: l.location, title: s.title || `${s.type || 'Appointment'} - ${l.name}`, ...(/unassigned/i.test(l.manager || 'unassigned') ? {} : { manager: l.manager }) } : {}
  },
  toBody: (v) => Object.fromEntries(['title', 'leadId', 'customer', 'manager', 'phone', 'location', 'date', 'timeStart', 'timeEnd', 'type'].map((k) => [k, v[k]])),
  saved: (r) => `${r.type} saved for ${dmy(r.date)}`,
}

const payment = {
  title: 'Record Payment', editTitle: 'Edit Payment', sub: 'Log a collection against an order', submitLabel: 'Record Payment',
  module: 'sales', path: '/sales/payments', back: '/sales/payment-collection', sources: { leads: '/sales/leads', orders: '/sales/orders', team },
  groups: [{ title: 'Payment', icon: 'wallet', fields: [
    { k: 'leadId', label: 'Lead ID', type: 'picker', options: leadOptions, required: true, show: (v, ctx) => !ctx.rec },
    { k: 'leadShown', label: 'Lead ID', type: 'readonly', value: (v, ctx) => ctx.rec?.leadId, show: (v, ctx) => !!ctx.rec },
    { k: 'invoice', label: 'Invoice ID', type: 'readonly', value: (v, ctx) => ctx.rec?.id || 'Generated on save' },
    { k: 'customer', label: 'Customer', wide: true, required: true },
    { k: 'orderValue', label: 'Order value (₹)', type: 'amount', positive: true, required: true }, { k: 'invoiceValue', label: 'Invoice value (₹)', type: 'amount' },
    { k: 'amountCollected', label: 'Amount collected (₹)', type: 'amount', check: (a, v) => (num(a) > num(v.orderValue) ? 'Cannot be more than the order value' : '') },
    { k: 'pendingPayments', label: 'Pending payments (₹)', type: 'amount' },
    { k: 'upcomingDues', label: 'Upcoming dues (₹)', type: 'amount' }, { k: 'overduePayments', label: 'Overdue payments (₹)', type: 'amount' },
    { k: 'method', label: 'Payment Method', type: 'select', placeholder: 'Select Method', options: ['Bank Transfer', 'UPI', 'Cheque', 'Cash'], required: (v) => num(v.amountCollected) > 0 },
    { k: 'transactionId', label: 'Transaction ID / Cheque No.', show: (v) => v.method !== 'Cash' },
    { k: 'cashPaidBy', label: 'Cash Paid By', show: (v) => v.method === 'Cash' },
    { k: 'paymentDate', label: 'Payment Date', type: 'date' }, { k: 'dueDate', label: 'Due date', type: 'date' },
    { k: 'manager', label: 'Manager', type: 'select', placeholder: 'Select Manager', wide: true, options: managerOptions },
    { k: 'notes', label: 'Payment Notes & Remarks', type: 'textarea', wide: true },
    { k: 'invoiceFile', label: 'Invoice File', type: 'file', wide: true },
  ] }],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { paymentDate: todayISO(), manager: myself(ctx), ...(l ? { leadId: l.id, ...this.onChange('leadId', l.id, {}, ctx) } : {}) } },
  fromRec: (r) => ({ ...r, ...Object.fromEntries(['orderValue', 'invoiceValue', 'amountCollected', 'pendingPayments', 'upcomingDues', 'overduePayments'].map((k) => [k, String(r[k] ?? 0)])) }),
  onChange(k, v, s, ctx) {
    if (k === 'orderValue' || k === 'amountCollected') { const n = { ...s, [k]: v }; return { pendingPayments: String(Math.max(0, num(n.orderValue) - num(n.amountCollected))) } }
    const l = k === 'leadId' && leadOf(v, ctx)
    if (!l) return {}
    const o = ctx.orders.find((x) => x.leadId === l.id), value = String(o?.value || num(l.projectValue) || '')
    return { customer: o?.client || l.name, orderValue: value, invoiceValue: value, pendingPayments: String(Math.max(0, num(value) - num(s.amountCollected))), ...(/unassigned/i.test(l.manager || 'unassigned') ? {} : { manager: l.manager }) }
  },
  toBody: (v) => ({
    ...Object.fromEntries(['leadId', 'customer', 'method', 'transactionId', 'cashPaidBy', 'paymentDate', 'dueDate', 'manager', 'notes', 'invoiceFile'].map((k) => [k, v[k]])),
    ...Object.fromEntries(['orderValue', 'invoiceValue', 'amountCollected', 'pendingPayments', 'upcomingDues', 'overduePayments'].map((k) => [k, num(v[k])])),
  }),
  saved: (r) => `Payment ${r.id} saved. ${inr(r.pendingPayments)} pending.`,
}

export default { 'add-lead': addLead, 'quotation-form': quotation, 'order-confirm': order, 'schedule-appointment': appointment, 'record-payment': payment }
