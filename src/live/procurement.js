// Adapters: backend records → the exact array-row shapes ProcurementPages.jsx renders.
// Connects to the existing Master CRM backend APIs without changing them.
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-GB').replace(/\//g, '-') : '—')

// Vendors: [vid, name, contact, mobile, email, gst, material, '₹creditLimit', terms, status]
export const vendorsRows = (d) => d.map((v) => [
  v.vid, v.name || '', v.contact || '—', v.mobile || '—', v.email || '—', v.gst || '—',
  v.material || '—', inr(v.creditLimit), v.terms || '—', v.status || 'Active',
])
// Fabricators: [vid, name, contact, mobile, service, status]
export const fabricatorsRows = (d) => d.map((v) => [v.vid, v.name || '', v.contact || '—', v.mobile || '—', v.material || '—', v.status || 'Active'])
// Projects: [name, code, client, budget(number), created, status] (+ non-enumerable _id for delete)
export const projectsRows = (d) => d.map((p) => {
  const row = [p.name || '', p.code || '—', p.client || '—', Number(p.budget) || 0, fmt(p.createdAt), p.status || 'Active']
  try { Object.defineProperty(row, '_id', { value: p.id ?? p._id ?? null, enumerable: false }) } catch { /* ignore */ }
  return row
})
// Purchase orders: group flat lines by `po` → [po, date, created, vendor, project, items, value, value, received, pending, exp, status]
export function poRows(d) {
  const by = new Map()
  for (const l of d) {
    const g = by.get(l.po) || { po: l.po, date: l.poDate, vid: l.vid, project: l.project, items: 0, value: 0, paid: 0, exp: l.expDate }
    g.items += 1; g.value += (Number(l.qty) || 0) * (Number(l.rate) || 0); g.paid += Number(l.paid) || 0
    by.set(l.po, g)
  }
  return [...by.values()].map((g) => [
    g.po, fmt(g.date), fmt(g.date), g.vid || '—', g.project || '—', g.items,
    g.value, g.value, g.paid, g.value - g.paid, fmt(g.exp), g.paid >= g.value ? 'Approved' : 'Pending Approval',
  ])
}
// Material requests: [ref, project, category, material, qty, boq, neededBy, requested, status, po]
export const materialRows = (d) => d.map((m) => [
  m.ref, m.projectName || '—', m.category || 'Material', m.material || '', `${m.qty || 0} ${m.unit || ''}`.trim(),
  m.boq || '—', fmt(m.neededBy), fmt(m.createdAt), m.status || 'Pending Approval', m.poRef || '—',
])
// Delivery challan: [dc, date, vendor, project, po, material, qty, value, status]
export const challanRows = (d) => d.map((c) => {
  const it = (c.items && c.items[0]) || {}
  return [c.id, fmt(c.date), c.vid || '—', c.project || '—', c.po || '—', it.material || '—', it.qty ? `${it.qty} ${it.unit || ''}`.trim() : '—', Number(c.value) || 0, c.status || 'Received']
})
// Client payments: [project, client, orderValue, paid%, received, lastPayment, outstanding, status, receipts]
export const clientPayRows = (d) => d.map((p) => {
  const tot = Number(p.totalOrderValue) || 0, got = Number(p.collectionSoFar) || 0
  const last = (p.payments && p.payments.length) ? p.payments[p.payments.length - 1].date : p.dueDate
  return [p.project || '—', p.clientName || p.customerName || '—', tot, tot ? Math.round((got / tot) * 100) : 0, got, fmt(last), tot - got, p.condition || 'Payment Pending', (p.payments || []).length]
})
// Vendor payments: [po, vendor, project, poValue, paid, outstanding, status]
export const vendorPayRows = (d) => d.map((p) => {
  const amt = Number(p.amount) || 0
  return [p.po || '—', p.vid || '—', p.project || '—', amt, amt, 0, 'Paid']
})
