// Sales forms. Fields, options and rules follow the original Sales Coordinator / Manager / Head portals.
import { todayISO, num, inr, dmy } from '../lib/format.js'
import { pref } from '../lib/prefs.js'
import { HandoverSignIn } from '../components/PortalLogin.jsx'

export const SERVICES = ['PEB Building', 'Tensile', 'Other Roofing', '2D Design', '3D Design', 'Other Service']
export const LEAD_STATUS = [['NEW LEAD', 'teal'], ['HOT', 'red'], ['WARM', 'amber'], ['COLD', 'blue'], ['APPT FIXED', 'green'], ['QUOTATION SEND', 'violet'], ['NEGOTIATION', 'amber'], ['ORDER CONFIRMED', 'green'], ['PAYMENT COLLECTION', 'blue'], ['COMPLETED', 'green'], ['JUNK', 'gray'], ['LOST', 'red']]
export const SOURCES = ['WEBSITE ENQUIRY', 'REFERRAL', 'COLD CALLING', 'META LEADS', 'GOOGLE ADS', 'LINKEDIN LEADS', 'ORGANIC LEADS', 'WALK-IN', 'OTHER']
export const DESIGN_REQ = ['2D Design', '3D Design', 'Both']
const TIMELINE = ['Immediately', 'Within 1 Month', 'Within 3 Months', 'Within 6 Months', 'Just Planning']
const START = ['Immediately', 'Within 1 Month', 'Within 3 Months', 'Just Planning', 'Other']
const ROOFING = ['Tensile Roofing', 'UPVC Roofing', 'Polycarbonate Roofing', 'Glass Roofing', 'Mangalore Tile Roofing', 'Shingles Roofing', 'GI Roofing', 'Retractable Roofing', 'Metal Roofing', 'Other']
const TERMS = [['10% Advance with PO', 10], ['30% after Drawing Approval', 30], ['40% after Structure Work Complete', 40], ['20% after Completion', 20]]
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
    { k: 'client', label: 'Client Name', required: need, placeholder: 'Enter client name' }, { k: 'orderLocation', label: 'Project Location', required: need, placeholder: 'e.g. Hosur' },
    { k: 'contact', label: 'Contact Details (Phone/Email)', placeholder: 'Enter phone / email' }, { k: 'billingName', label: 'Billing Name', placeholder: 'Enter billing name' },
    { k: 'mobile', label: 'Mobile Number', type: 'phone', required: need, placeholder: 'e.g. 9876543210' }, { k: 'altMobile', label: 'Alternate Mobile Number', type: 'phone', placeholder: 'e.g. Alternate phone' },
    { k: 'siteAddress', label: 'Site Address', type: 'textarea', required: need, placeholder: 'Enter site address' }, { k: 'billingAddress', label: 'Billing Address', type: 'textarea', placeholder: 'Enter billing address if different' },
    { k: 'gst', label: 'GST Number', placeholder: 'Enter GST number' }, { k: 'emailWhatsapp', label: 'Email ID / WhatsApp Number', placeholder: 'Enter WhatsApp / email' },
    { k: 'salesperson', label: 'Salesperson Name', required: need }, { k: 'dateOfOrder', label: 'Date of Order', type: 'date', required: need },
    { k: 'proposalRef', label: 'Proposal Ref No', required: need, placeholder: 'e.g. TES/ENT/176-R1' },
  ] },
  { title: '2. Scope of Work', icon: 'clip', fields: [
    { k: 'orderType', label: 'Type of Project', required: need }, { k: 'size', label: 'Project Size/Area', required: need, placeholder: 'e.g. 760 Sqft.' },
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
    { k: 'value', label: 'Quoted Price', placeholder: '₹ Amount', type: 'amount', positive: true, required: need },
    { k: 'paymentTerms', label: 'Payment Terms Schedule', type: 'milestone', of: 'value', wide: true },
  ] },
  { title: '5 & 6. Confirmations & Declarations', icon: 'shield', fields: [
    { k: 'siteEngineerVisit', label: '5. Site Engineer Visit Completed', type: 'check', text: '5. Site Engineer Visit Completed', wide: true },
    { k: 'declaration', label: '6. Salesperson Declaration', type: 'check', text: DECLARE, wide: true, required: need },
    { k: 'signature', label: 'Signature of Salesperson', type: 'sign', wide: true },
  ] },
]
const checkTerms = (list) => {
  if (!list?.length) return ''
  if (list.some((t) => !String(t.term || '').trim() || num(t.percentage) <= 0)) return 'Every payment term needs a name and a percentage.'
  const sum = list.reduce((s, t) => s + num(t.percentage), 0)
  return Math.abs(sum - 100) > 0.01 ? `Payment terms must add up to 100%. They add up to ${+sum.toFixed(2)}%.` : ''
}

const WIZARD = ['serviceDetail', 'projectType', 'structureType', 'siteCondition', 'soilTest', 'area', 'siteVisit', 'startWhen', 'timeline', 'roofingType', 'quotationType', 'projectValue', 'quotationFile',
  ...orderGroups(false).flatMap((g) => g.fields.map((f) => f.k)).filter((k) => k !== 'leadTime')]

const addLead = {
  title: 'Add New Lead', editTitle: 'Edit Lead', sub: 'Lead details, project, quotation and order information', submitLabel: 'Submit Lead', updateLabel: 'Update Lead',
  also: { label: 'Save & Create Quotation', next: (r) => `/sales/quotation-form?lead=${r.id}` },
  module: 'sales', path: '/sales/leads', back: '/sales/lead-management', review: true, sources: { team },
  steps: ['Basic Info', 'Project Details', 'Quotations', 'Order Confirm', 'Review'],
  stepGroups: [
    [{ title: 'Basic Information', icon: 'lead', fields: [
      { k: 'name', label: 'Customer Name', required: true, placeholder: 'Enter customer name' }, { k: 'company', label: 'Company Name', placeholder: 'Enter company name' },
      { k: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: 'Enter phone number' }, { k: 'email', label: 'Email Address', type: 'email', placeholder: 'Enter email address' },
      { k: 'source', label: 'Lead Source', type: 'select', required: true, options: SOURCES },
      { k: 'services', label: 'Service', type: 'select', required: true, options: SERVICES },
      { k: 'otherService', label: 'Specify Service', placeholder: 'Type the service name', required: true, show: (v) => v.services === 'Other Service' },
      { k: 'location', label: 'Project Location', placeholder: 'Enter project location' },
      { k: 'manager', label: 'Assigned Manager', type: 'select', placeholder: 'Select Manager', options: (v, ctx) => (myself(ctx) ? [ctx.user.name] : ['Unassigned', ...managerOptions(v, ctx)]), required: true },
      { k: 'timeline', label: 'Expected Timeline', type: 'select', placeholder: 'Select Expected Timeline', options: TIMELINE },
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
        { k: 'designReq', label: 'Design Requirement', type: 'select', placeholder: 'Select Design Requirement', options: [['', 'None'], ...DESIGN_REQ] },
      ] },
      { title: 'Final Project Details', icon: 'doc', fields: [
        { k: 'area', label: 'Approximate Area', placeholder: 'Enter Sq.ft', suffix: 'sq.ft' }, { k: 'siteVisit', label: 'Site Visit Required?', type: 'toggle', options: ['Yes', 'No'] },
        { k: 'startWhen', label: 'Expected Start Date', type: 'chips', wide: true, options: START },
        { k: 'budget', label: 'Budget Range', type: 'select', placeholder: 'Select Budget Range', options: ['5 - 10 Lakhs', '10 - 50 Lakhs'] },
        { k: 'priority', label: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'] },
        { k: 'notes', label: 'Notes', type: 'textarea', wide: true, placeholder: 'Enter client preferences...' },
      ] },
    ],
    [{ title: 'Quotation', icon: 'quote', fields: [
      { k: 'leadId', label: 'Lead ID', type: 'readonly', value: (v, ctx) => ctx.rec?.id || 'Pending Generation' },
      { k: 'client', label: 'Client Name', placeholder: 'e.g. Acme Corp' },
      { k: 'quoteService', label: 'Services', type: 'select', options: SERVICES },
      { k: 'roofingType', label: 'Select Roofing Type', type: 'select', placeholder: 'Select Roofing Type', options: ROOFING, show: (v) => v.quoteService === 'Other Roofing' },
      { k: 'quotationType', label: 'Quotation Type', type: 'select', options: ['Initial Quotation', 'Revised Quotation', 'Final Quotation'] },
      { k: 'projectValue', label: 'Project Value (₹)', type: 'amount', placeholder: 'Enter project value' },
      { k: 'quotationFile', label: 'Upload File (PDF)', type: 'file', accept: '.pdf' },
      { k: 'attachments', label: 'Attachments', type: 'files', wide: true },
    ] }],
    orderGroups(false),
    [{ title: 'Review & submit', icon: 'check', review: true, fields: [] }],
  ],
  init: (ctx) => ({
    status: 'NEW LEAD', manager: myself(ctx), source: 'WEBSITE ENQUIRY', services: 'PEB Building', serviceDetail: 'PEB Building', quoteService: 'PEB Building', orderType: 'PEB Building',
    projectType: 'Industrial', structureType: 'Clear Span', siteCondition: 'Flat', soilTest: 'Done', siteVisit: 'No', startWhen: 'Immediately', quotationType: 'Initial Quotation',
    designReq: '', priority: pref('leadPriority').replace(' Priority', ''), transportClientScope: 'No', scaffoldingClientScope: 'No', paymentTerms: terms(0), dateOfOrder: '',
  }),
  fromRec: (r) => ({
    ...(r.wizard || {}), ...Object.fromEntries(['name', 'company', 'phone', 'email', 'source', 'location', 'manager', 'status', 'projectType', 'area', 'budget', 'priority', 'notes', 'attachments'].map((k) => [k, r[k] ?? r.wizard?.[k] ?? ''])),
    timeline: r.wizard?.timeline || (r.wizard?.startWhen ? '' : r.expectedStart) || '', designReq: DESIGN_REQ.includes(r.designReq) ? r.designReq : '',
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
      location: v.location, city: ctx.rec?.city || v.location, manager: v.manager || 'Unassigned', expectedStart: v.timeline || v.startWhen, followUp: v.followUp, status: v.status,
      projectType: v.projectType, area: v.area, designReq: v.designReq || '', budget: v.budget, notes: v.notes, priority: v.priority, projectValue: v.projectValue ? String(num(v.projectValue)) : '', attachments: v.attachments || [],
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
    { k: 'client', label: 'Client Name', required: true, placeholder: 'e.g. Acme Corp' },
    { k: 'services', label: 'Services', type: 'select', options: SERVICES },
    { k: 'roofingType', label: 'Select Roofing Type', type: 'select', placeholder: 'Select Roofing Type', options: ROOFING, show: (v) => /^other roofing$/i.test(v.services || '') },
    { k: 'quotationType', label: 'Quotation Type', type: 'select', options: ['Initial Quotation', 'Revised Quotation', 'Final Quotation'] },
    { k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] },
    { k: 'amount', label: 'Project Value (₹)', type: 'amount', positive: true, required: true, placeholder: 'e.g. ₹100,000' },
    { k: 'gst', label: 'GST Amount', placeholder: 'e.g. ₹18,000' },
    { k: 'file', label: 'Upload File (PDF)', type: 'file', accept: '.pdf', required: true, help: 'The Sales Head reviews this file.' },
    { k: 'attachments', label: 'Attachments', type: 'files', wide: true },
  ] }],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { quotationType: 'Initial Quotation', priority: 'Medium', ...(l ? this.onChange('leadId', l.id, {}, ctx) : {}), leadId: l?.id || '' } },
  fromRec: (r) => ({ ...r, amount: String(num(r.amount)) }),
  onChange(k, v, s, ctx) {
    const l = k === 'leadId' && leadOf(v, ctx)
    return l ? { client: l.name, services: l.services, roofingType: l.wizard?.roofingType || '', amount: num(l.projectValue) ? String(num(l.projectValue)) : '', ...(l.wizard?.quotationFile && !s.file ? { file: l.wizard.quotationFile } : {}) } : {}
  },
  toBody: (v) => ({ leadId: v.leadId, client: v.client, services: v.services, roofingType: /^other roofing$/i.test(v.services || '') ? v.roofingType : '', quotationType: v.quotationType, priority: v.priority, amount: num(v.amount), gst: v.gst, file: v.file, attachments: v.attachments || [] }),
  saved: (r) => `Quotation ${r.id} saved. It is waiting for the Sales Head's approval.`,
}

const [client, scope, timeline, pricing, declare] = orderGroups(true)
// Fields of the Sales Portal's handover form, for the departments that receive the order.
const okMobile = (v) => (!v || /^(91|0)?[6-9]\d{9}$/.test(String(v).replace(/\D/g, '')) ? '' : 'Enter a valid 10-digit mobile number')
const designed = (v) => !!(v.design2d || v.design3d)
const clientFull = { ...client, fields: [...client.fields.map((f) => (['mobile', 'altMobile'].includes(f.k) ? { ...f, check: okMobile } : f)),
  { k: 'mapLink', label: 'Location Map Link', wide: true, placeholder: 'Paste the Google Maps link to the site', check: (v) => (!v || /^https?:\/\/\S+$/i.test(v.trim()) ? '' : 'Paste a link that starts with https://') }] }
const scopeFull = { ...scope, fields: [...scope.fields.slice(0, 4),
  { k: 'length', label: 'Length', type: 'amount', money: false, placeholder: 'e.g. 40' }, { k: 'width', label: 'Width', type: 'amount', money: false, placeholder: 'e.g. 19' }, { k: 'unit', label: 'Unit', type: 'select', options: [['ft', 'Feet (ft)'], ['m', 'Metres (m)']] },
  ...scope.fields.slice(4),
  { k: 'designDue', label: 'Design needed by', type: 'date', show: designed, help: 'The Design Head gets a design request when 2D or 3D design is ticked.' }, { k: 'designNote', label: 'Instructions for the Design team', type: 'textarea', wide: true, show: designed, placeholder: 'e.g. Structural drawings and 3D view' }] }
const orderFiles = { title: 'Attachments', icon: 'folder', fields: [{ k: 'attachments', label: 'Files for the departments', type: 'files', wide: true, help: 'Execution, Procurement and Design receive these files. PDF, Excel, Word, PowerPoint and pictures, up to 25 MB each.' }] }
const priority = { title: '7. Project Priority', icon: 'flag', fields: [{ k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'], required: true, help: 'Execution receives the project with this priority.' }] }
const order = {
  notice: HandoverSignIn, title: 'New Project File', editTitle: 'Edit Project File', sub: 'Sales to Project Handover Form', submitLabel: 'Submit Handover',
  module: 'sales', path: '/sales/orders', back: '/sales/order-confirmation', sources: { leads: '/sales/leads', orders: '/sales/orders' },
  steps: ['Client & Project', 'Scope & Timeline', 'Pricing & Declaration'],
  stepGroups: [
    [{ ...client, fields: [
      { k: 'leadId', label: 'Lead ID', type: 'picker', required: true, wide: true, show: (v, ctx) => !ctx.rec, options: (v, ctx) => leadOptions(v, ctx).filter(([id]) => !ctx.orders.some((o) => o.leadId === id)), help: 'Choosing a lead fills in the details below.' },
      ...clientFull.fields] }],
    [scopeFull, timeline], [pricing, orderFiles, declare, priority],
  ],
  init(ctx) { const l = leadOf(ctx.params.get('lead'), ctx); return { dateOfOrder: todayISO(), transportClientScope: 'No', scaffoldingClientScope: 'No', unit: 'ft', priority: 'Medium', attachments: [], paymentTerms: terms(0), ...(l ? { leadId: l.id, ...this.onChange('leadId', l.id, { paymentTerms: terms(0) }, ctx) } : {}) } },
  fromRec: (r) => ({ ...r, unit: r.unit || 'ft', priority: r.priority || 'Medium', attachments: r.attachments || [], orderLocation: r.location, orderType: r.type, value: String(r.value || ''), paymentTerms: r.paymentTerms?.length ? r.paymentTerms : terms(r.value) }),
  onChange(k, v, s, ctx) {
    if (k === 'value') return { paymentTerms: reprice(s.paymentTerms, num(v)) }
    const l = k === 'leadId' && leadOf(v, ctx)
    if (!l) return {}
    const w = l.wizard || {}, value = w.value || (num(l.projectValue) ? String(num(l.projectValue)) : '')
    return {
      ...w, client: w.client || l.name, orderLocation: w.orderLocation || l.location, mobile: w.mobile || okPhone(l.phone), contact: w.contact || l.email || okPhone(l.phone), emailWhatsapp: w.emailWhatsapp || l.email,
      salesperson: w.salesperson && !/unassigned/i.test(w.salesperson) ? w.salesperson : /unassigned/i.test(l.manager || 'unassigned') ? '' : l.manager,
      design2d: w.design2d ?? /2D|Both/.test(l.designReq || ''), design3d: w.design3d ?? /3D|Both/.test(l.designReq || ''), orderType: w.orderType || l.services, size: w.size || l.area, siteAddress: w.siteAddress || l.location, dateOfOrder: w.dateOfOrder || s.dateOfOrder || todayISO(),
      value, paymentTerms: reprice(w.paymentTerms?.length ? w.paymentTerms : s.paymentTerms, num(value)),
    }
  },
  check: (v, step) => (step === 2 ? (v.paymentTerms?.length ? checkTerms(v.paymentTerms) : 'Add the payment terms.') : ''),
  toBody: (v) => ({
    ...Object.fromEntries(['leadId', 'client', 'contact', 'billingName', 'mobile', 'altMobile', 'siteAddress', 'billingAddress', 'gst', 'emailWhatsapp', 'salesperson', 'dateOfOrder', 'proposalRef', 'size', 'design3d', 'design2d', 'transportClientScope', 'scaffoldingClientScope', 'startDate', 'completionDate', 'paymentTerms', 'siteEngineerVisit', 'declaration', 'signature', 'length', 'width', 'unit', 'priority', 'attachments'].map((k) => [k, v[k]])),
    mapLink: (v.mapLink || '').trim(), ...(designed(v) ? { designDue: v.designDue || '', designNote: v.designNote || '' } : {}), location: v.orderLocation, type: v.orderType, value: num(v.value),
  }),
  saved: (r, ctx) => (ctx.rec ? `Order ${r.id} updated` : `Order ${r.id} confirmed`),
}

const appointment = {
  title: 'Schedule New Appointment', editTitle: 'Edit Appointment', sub: 'Book a client meeting or site visit', submitLabel: 'Schedule Appointment',
  module: 'sales', path: '/sales/appointments', back: '/sales/appointments', sources: { leads: '/sales/leads', team },
  groups: [{ title: 'Appointment', icon: 'cal', fields: [
    { k: 'title', label: 'Title', required: true, wide: true, placeholder: 'Enter a title' },
    { k: 'leadId', label: 'Lead (Customer)', type: 'picker', options: leadOptions, required: true, show: (v, ctx) => !ctx.rec },
    { k: 'customer', label: 'Customer', required: true, show: (v, ctx) => !!ctx.rec },
    { k: 'manager', label: 'Assign to Manager', type: 'select', placeholder: 'Select manager', options: managerOptions },
    { k: 'phone', label: 'Phone', type: 'phone', required: true, placeholder: 'Enter phone number' }, { k: 'location', label: 'Location', required: true, placeholder: 'Enter site location or project address' },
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
    { k: 'invoice', label: 'Invoice ID', type: 'readonly', value: (v, ctx) => ctx.rec?.id, show: (v, ctx) => !!ctx.rec },
    { k: 'id', label: 'Invoice ID', placeholder: 'e.g. INV-1024', help: 'Leave empty to number it automatically.', show: (v, ctx) => !ctx.rec },
    { k: 'customer', label: 'Customer', wide: true, required: true, placeholder: 'Enter client\'s full name' },
    { k: 'orderValue', label: 'Order value (₹)', type: 'amount', positive: true, required: true, placeholder: 'e.g. 425000' }, { k: 'invoiceValue', label: 'Invoice value (₹)', type: 'amount', placeholder: 'e.g. 425000' },
    { k: 'amountCollected', label: 'Amount collected (₹)', type: 'amount', placeholder: 'e.g. 230000', check: (a, v) => (num(a) > num(v.orderValue) ? 'Cannot be more than the order value' : '') },
    { k: 'pendingPayments', label: 'Pending payments (₹)', type: 'amount', placeholder: 'e.g. 0' },
    { k: 'upcomingDues', label: 'Upcoming dues (₹)', type: 'amount', placeholder: 'e.g. 0' }, { k: 'overduePayments', label: 'Overdue payments (₹)', type: 'amount', placeholder: 'e.g. 0' },
    { k: 'method', label: 'Payment Method', type: 'select', placeholder: 'Select Method', options: ['Bank Transfer', 'UPI', 'Cheque', 'Cash'], required: (v) => num(v.amountCollected) > 0 },
    { k: 'transactionId', label: 'Transaction ID / Cheque No.', placeholder: 'e.g. TXN123456 / CHQ-0012' },
    { k: 'cashPaidBy', label: 'Cash Received From (Paid By)', placeholder: 'Name of the person who paid the cash', show: (v) => v.method === 'Cash' },
    { k: 'paymentDate', label: 'Payment Date', type: 'date' }, { k: 'dueDate', label: 'Due date', type: 'date' },
    { k: 'manager', label: 'Manager', type: 'select', placeholder: 'Select Manager', wide: true, options: managerOptions },
    { k: 'notes', label: 'Payment Notes & Remarks', type: 'textarea', wide: true, placeholder: 'Any notes or remarks about this payment' },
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
  toBody: (v, ctx) => ({
    ...(ctx.rec ? {} : { id: String(v.id || '').trim() }), ...Object.fromEntries(['leadId', 'customer', 'method', 'transactionId', 'cashPaidBy', 'paymentDate', 'dueDate', 'manager', 'notes', 'invoiceFile'].map((k) => [k, v[k]])),
    ...Object.fromEntries(['orderValue', 'invoiceValue', 'amountCollected', 'pendingPayments', 'upcomingDues', 'overduePayments'].map((k) => [k, num(v[k])])),
  }),
  saved: (r) => `Payment ${r.id} saved. ${inr(r.pendingPayments)} pending.`,
}

export default { 'add-lead': addLead, 'quotation-form': quotation, 'order-confirm': order, 'schedule-appointment': appointment, 'record-payment': payment }
