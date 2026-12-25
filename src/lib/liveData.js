// Maps live backend data onto the compact row/cell format the generic ListPage
// renders. When the backend is unreachable, callers fall back to static sample data,
// so the UI always works. Add a module/section entry here to make a list page live.
import { api } from './api.js'

const LEAD_COLOR = { 'new lead': 'teal', hot: 'red', warm: 'amber', cold: 'blue', 'quotation send': 'violet', 'order confirmed': 'green', junk: 'gray', lost: 'red' }
const leadColor = (s) => LEAD_COLOR[String(s || '').toLowerCase()] || 'gray'

function mapLead(l, i) {
  const assign = (!l.manager || /unassigned/i.test(l.manager)) ? { tag: 'UNASSIGNED', k: 'gray' } : { av: l.manager }
  return [
    String(i + 1), l.date || '', l.id, { av: l.name }, l.workType || '', l.location || '', l.services || '',
    l.projectValue || '—', l.phone || '—', l.email || '—', l.city || '', l.expectedStart || '—', l.area || '—',
    { tag: String(l.status || '').toUpperCase(), k: leadColor(l.status) },
    { tag: l.designReq || 'No', k: l.designReq === 'Yes' ? 'green' : 'gray' },
    assign, l.followUp || '—', { link: 'View · Edit' }, l.notes || '—',
  ]
}

const APPROVAL_COLOR = { pending: 'amber', approved: 'green', rejected: 'red' }
function mapQuotation(q) {
  const money = (v) => (v ? '₹' + Number(v).toLocaleString('en-IN') : '—')
  return [
    q.description || q.project || '—', money(q.amount), q.leadId || '', { av: q.client },
    { tag: q.approvalStatus || 'Pending', k: APPROVAL_COLOR[String(q.approvalStatus || '').toLowerCase()] || 'amber' },
    { tag: q.quotationStatus || 'In Preparation', k: /prepared|sent/i.test(q.quotationStatus) ? 'green' : 'amber' },
    q.fileName ? { link: q.fileName } : '—', { link: 'View' },
  ]
}

const money = (v) => (v === 0 || v ? '₹' + Number(v || 0).toLocaleString('en-IN') : '—')

const STAGE_COLOR = { qualified: 'blue', proposal: 'violet', negotiation: 'amber', won: 'green', lost: 'red' }
function mapPipeline(p) {
  return [
    p.leadId || p.id, { av: p.customer }, p.service || '', { tag: p.stage || 'Qualified', k: STAGE_COLOR[String(p.stage || '').toLowerCase()] || 'gray' },
    { av: p.assignedTo }, p.expectedClose || '—', money(p.value), p.lastActivity || '—', p.followUp || '—',
  ]
}
function mapOrder(o) {
  return [o.leadId || o.id, { av: o.client }, o.type || '', o.location || '', { av: o.salesperson }, money(o.value), { link: 'Edit' }]
}
function mapPayment(p) {
  return [
    p.leadId || p.id, { av: p.customer }, money(p.orderValue), money(p.amountCollected), money(p.pendingPayments),
    money(p.upcomingDues), money(p.overduePayments), money(p.invoiceValue), p.method || '—', p.dueDate || '—', { link: 'View' },
  ]
}

// --- Execution ---
const HANDOVER_COLOR = { pending: 'amber', accepted: 'green', assigned: 'blue', received: 'green' }
const MAT_COLOR = { 'pending approval': 'amber', pending: 'amber', approved: 'green', rejected: 'red', 'po created': 'blue' }
function mapHandover(h) {
  return [h.ref, h.projectName || '', { av: h.clientName }, money(h.value), { av: h.salespersonName }, { tag: h.status || 'Pending', k: HANDOVER_COLOR[String(h.status || '').toLowerCase()] || 'amber' }, h.received || '—', { link: 'Review' }]
}
function mapMaterial(m) {
  return [m.ref, m.projectName || '', m.category || '—', m.material || '', m.qty || '', m.boq || '—', { two: m.requestedDate || '', sub: m.requestedBy || '' }, { tag: m.status || 'Pending Approval', k: MAT_COLOR[String(m.status || '').toLowerCase()] || 'amber' }, '—', { link: 'View' }]
}
function mapReport(r) {
  return [{ av: r.engineerName }, r.siteName || '', r.clientName || '—', (r.todaysWork || []).join(', ') || '—', (r.tomorrowPlan || []).join(', ') || '—', '—', { tag: r.status || 'Submitted', k: 'blue' }, '—']
}

// --- Generic status→color + small formatters (shared by the modules below) ---
function gtag(s) {
  const t = String(s || '').toLowerCase()
  let k = 'gray'
  if (/approved|active|received|complet|processed|present|won|resolved|closed/.test(t)) k = 'green'
  else if (/pending|await|revision|draft|in[- ]?progress|ongoing|half|permission/.test(t)) k = 'amber'
  else if (/reject|absent|delay|overdue|lost|critical|terminated/.test(t)) k = 'red'
  else if (/assign|review|po created|late|open|new|waiting/.test(t)) k = 'blue'
  return { tag: s || '—', k }
}
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—')

// --- Procurement ---
function mapVendor(v) { return [v.vid, v.name || '', v.contact || v.mobile || '—', v.material || '—', money(v.creditLimit), v.terms || '—', gtag(v.status)] }
function mapFabricator(v) { return [v.vid, v.name || '', v.contact || v.mobile || '—', v.material || '—', gtag(v.status)] }
function mapProcProject(p) { return [p.name || '', p.code || '—', p.client || '—', money(p.budget), fmtDate(p.createdAt), gtag(p.status)] }
function groupPOs(lines) {
  const byPo = new Map()
  for (const l of lines) {
    const g = byPo.get(l.po) || { po: l.po, vid: l.vid, project: l.project, items: 0, value: 0, paid: 0, expDate: l.expDate }
    g.items += 1; g.value += (Number(l.qty) || 0) * (Number(l.rate) || 0); g.paid += Number(l.paid) || 0
    byPo.set(l.po, g)
  }
  return [...byPo.values()].map((g) => [g.po, g.vid || '—', g.project || '—', `${g.items} item${g.items > 1 ? 's' : ''}`, money(g.value), money(g.value - g.paid), g.expDate || '—'])
}
function mapProcMaterial(m) { return [m.ref, m.projectName || '', m.material || '', `${m.qty || 0} ${m.unit || ''}`.trim(), m.requestedBy || '—', gtag(m.status), { link: 'Review' }] }
function mapChallan(c) { const mat = (c.items && c.items[0] && c.items[0].material) || '—'; return [c.id, c.vid || '—', c.project || '—', c.po || '—', c.items && c.items.length > 1 ? `${mat} +${c.items.length - 1}` : mat, money(c.value), gtag(c.status)] }
function mapClientPayment(p) {
  const total = Number(p.totalOrderValue) || 0, got = Number(p.collectionSoFar) || 0
  const pct = total ? Math.round((got / total) * 100) : 0
  return [p.project || '—', p.clientName || p.customerName || '—', money(total), `${pct}%`, money(got), money(total - got), gtag(p.condition)]
}

// --- Design ---
function mapDesignRequest(r) { return [r.id, { two: r.projectName || '—', sub: r.clientName || '' }, r.leadId || '—', r.projectType || '—', r.designType || '—', gtag(r.status)] }
function mapDesigner(d) { return [{ av: d.name }, d.role || '—', d.currentTasks || 0, d.pendingReview || 0, d.revisions || 0, d.completed || 0, { link: 'View' }] }
function mapDocument(d) { return [d.name || '', d.projectName || '—', d.uploadedBy || '—', d.version || 'v1', d.uploadDate || fmtDate(d.createdAt), { link: 'Download' }] }

// --- HRMS ---
function mapEmployee(e) {
  const name = (e.fullName || `${e.firstName || ''} ${e.lastName || ''}`).trim()
  const deptRole = [e.departmentName, e.designationTitle].filter(Boolean).join(' · ') || '—'
  return [{ av: name }, e.employeeId || '—', deptRole, e.assignedTo ? { av: e.assignedTo } : '—', gtag(e.status), { link: 'Details · Edit' }]
}
function mapHrAttendance(a) { return [{ av: a.employeeName }, '—', a.checkIn || '--:--', a.checkOut || '--:--', a.workHours || '--', gtag(a.status)] }
function mapAnnouncement(a) { return [a.title || '', a.audience || 'All', fmtDate(a.publishDate || a.createdAt), a.postedBy || a.createdByName || 'HR'] }

// --- ERM (employee self-service) ---
function mapErmAttendance(a) { return [a.date || '—', gtag(a.status), fmtTime(a.checkIn), fmtTime(a.checkOut), a.workedHours ? `${a.workedHours}h` : '—', { link: 'Request' }] }
function mapErmPayslip(p) { return [p.monthLabel || `${p.month}/${p.year}`, gtag(p.status), money(p.netPay), { link: 'View · Download' }] }

const SOURCES = {
  'sales/lead-management': { path: '/sales/leads', map: (d) => d.map(mapLead) },
  'sales/quotations': { path: '/sales/quotations', map: (d) => d.map(mapQuotation) },
  'sales/sales-pipeline': { path: '/sales/pipeline', map: (d) => d.map(mapPipeline) },
  'sales/order-confirmation': { path: '/sales/orders', map: (d) => d.map(mapOrder) },
  'sales/payment-collection': { path: '/sales/payments', map: (d) => d.map(mapPayment) },
  'execution/handovers': { path: '/execution/handovers', map: (d) => d.map(mapHandover) },
  'execution/material-requests': { path: '/execution/materials', map: (d) => d.map(mapMaterial) },
  'execution/daily-reports': { path: '/execution/daily-reports', map: (d) => d.map(mapReport) },
  // --- Procurement ---
  'procurement/vendors': { path: '/procurement/vendors?type=Supplier', map: (d) => d.map(mapVendor) },
  'procurement/fabricators': { path: '/procurement/vendors?type=Fabricator', map: (d) => d.map(mapFabricator) },
  'procurement/projects': { path: '/procurement/projects', map: (d) => d.map(mapProcProject) },
  'procurement/purchase-orders': { path: '/procurement/orders', map: groupPOs },
  'procurement/material-requests': { path: '/procurement/material-requests', map: (d) => d.map(mapProcMaterial) },
  'procurement/delivery-challan': { path: '/procurement/challans', map: (d) => d.map(mapChallan) },
  'procurement/payment-progress': { path: '/procurement/client-payments', map: (d) => d.map(mapClientPayment) },
  // --- Design ---
  'design/design-requests': { path: '/design/requests', map: (d) => d.map(mapDesignRequest) },
  'design/design-team': { path: '/design/designers', map: (d) => d.map(mapDesigner) },
  'design/documents': { path: '/design/documents', map: (d) => d.map(mapDocument) },
  // --- HRMS ---
  'hrms/employees': { path: '/hrms/employees', map: (d) => d.map(mapEmployee) },
  'hrms/attendance': { path: '/hrms/attendance', map: (d) => d.map(mapHrAttendance) },
  'hrms/announcements': { path: '/hrms/announcements', map: (d) => d.map(mapAnnouncement) },
  // --- ERM ---
  'erm/attendance': { path: '/erm/attendance', map: (d) => d.map(mapErmAttendance) },
  'erm/payslip': { path: '/erm/payslips', map: (d) => d.map(mapErmPayslip) },
}

export function hasLiveSource(moduleId, section) { return !!SOURCES[`${moduleId}/${section}`] }

// Returns mapped rows, or null if no source / backend unreachable (→ caller keeps static).
// Each returned row array also carries a non-enumerable _id / _key from its source record so
// list actions (delete / approve / inline edit) can address the right backend record.
export async function fetchLiveRows(moduleId, section) {
  const src = SOURCES[`${moduleId}/${section}`]
  if (!src) return null
  try {
    const r = await api.get(src.path)
    if (!r || !r.success || !Array.isArray(r.data)) return null
    const rows = src.map(r.data)
    // Attach ids when the mapping is 1:1 with the source records (grouped sources skip this).
    if (Array.isArray(rows) && rows.length === r.data.length) {
      rows.forEach((row, i) => {
        const rec = r.data[i] || {}
        try { Object.defineProperty(row, '_id', { value: rec.id ?? rec._id ?? rec.ref ?? null, enumerable: false }) } catch { /* frozen */ }
        try { Object.defineProperty(row, '_rec', { value: rec, enumerable: false }) } catch { /* ignore */ }
      })
    }
    return rows
  } catch { return null }
}
