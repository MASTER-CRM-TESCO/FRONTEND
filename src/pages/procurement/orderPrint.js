// Printed purchase orders, work orders and delivery challans.
import { printPage, esc, tableHtml, kv } from '../../lib/files.js'
import { dmy, num } from '../../lib/format.js'
import { COMPANY, money, qty, amountInWords } from './kit.jsx'

export const company = `<p class="mut"><b>${COMPANY.name}</b><br>${COMPANY.address}<br>GSTIN: ${COMPANY.gst}</p>`
export const right = (rows) => `<table style="width:55%;margin-left:auto">${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td style="text-align:right"><b>${esc(v)}</b></td></tr>`).join('')}</table>`
const sign = '<table style="margin-top:44px;border:0"><tr><td style="border:0">Prepared by</td><td style="border:0;text-align:right">For TESCO STRUCTURES LLP<br><br><br>Authorised Signatory</td></tr></table>'
export const pct = (r) => `${+(r).toFixed(2)}%`

// Sub total, charges, tax and grand total as label / amount pairs.
export function totalRows(t) {
  return [
    ['Sub Total (materials)', money(t.sub)], t.loading && ['Loading Charges', money(t.loading)], t.transport && t.transportGst && ['Transport Charge', money(t.transport)], t.gst > 0.004 && t.taxable > 0 && ['Taxable Value', money(t.taxable)],
    ...t.byRate.filter((r) => r.gst).flatMap((r) => (t.igst ? [[`IGST @ ${pct(r.rate)}`, money(r.gst)]] : [[`CGST @ ${pct(r.rate / 2)}`, money(r.gst / 2)], [`SGST @ ${pct(r.rate / 2)}`, money(r.gst / 2)]])),
    t.transport && !t.transportGst && ['Transport Charge (no GST)', money(t.transport)], t.gst > 0.004 && ['Total GST', money(t.gst)],
    Math.abs(t.roundOff) >= 0.005 && ['Round Off', `${t.roundOff > 0 ? '+' : '−'}₹${Math.abs(t.roundOff).toFixed(2)}`],
    ['Grand Total', money(t.grand)],
  ].filter(Boolean)
}

export function printOrder(g, vendor = {}) {
  const fab = g.poType === 'fabricator', v = vendor || {}
  printPage(`${fab ? 'Work Order' : 'Purchase Order'} ${g.po}`, `${company}
    ${kv([['PO Number', g.po], ['PO Date', dmy(g.poDate)], [fab ? 'Fabricator' : 'Vendor', g.vendorName], ['Mobile', v.mobile || g.fabMobile], ['Address', v.address || g.fabAddress], [fab ? 'Client' : 'Vendor GSTIN', fab ? g.client : v.gst], ['Project', g.projects.join(', ')], fab ? ['Site Engineer', [g.siteEngineer, g.siteMobile].filter(Boolean).join(' · ')] : ['Delivery Date', dmy(g.deliveryDate || g.expDate)], [fab ? 'Site Address' : 'Delivery Address', fab ? g.siteAddress : g.deliveryAddress], ...(fab ? [] : [['Payment Method', g.paymentMethod]])])}
    <h2>${fab ? 'Scope of work' : 'Materials'}</h2>
    ${tableHtml(['#', fab ? 'Description of Work' : 'Material', ...(fab ? [] : ['HSN', 'GST']), 'Qty', 'Unit', 'Rate', 'Amount'], g.items.map((i, n) => [n + 1, [i.material, i.spec, i.description, i.make && `Make: ${i.make}`].filter(Boolean).join(' · '), ...(fab ? [] : [i.hsn || '-', `${num(i.gstPct)}%`]), qty(i.qty), i.unit, money(i.rate), money(i.amount)]))}
    ${right(totalRows(g.totals))}<p><b>Amount in words:</b> ${esc(amountInWords(g.value))}</p>
    ${g.terms ? `<h2>Terms &amp; Conditions</h2><p>${esc(g.terms).replace(/\n/g, '<br>')}</p>` : ''}${g.notes ? `<h2>Notes</h2><p>${esc(g.notes).replace(/\n/g, '<br>')}</p>` : ''}${sign}`)
}

export function printChallan(c, vendorName) {
  printPage(`Delivery Challan ${c.id}`, `${company}
    ${kv([['DC Number', c.id], ['DC Date', dmy(c.date)], ['PO Reference', c.po], ['Supplier Ref', [vendorName, c.supplierRef].filter(Boolean).join(' – ')], ['Vehicle No.', c.vehicleNo], ['Driver', [c.driverName, c.driverMobile].filter(Boolean).join(' / ')], ['Consignee', c.consigneeName], ['Consignee Mobile', c.consigneeMobile], ['Delivery Address', c.consigneeAddress], ['Purpose', c.purpose], ['Project', c.project]])}
    <h2>Materials</h2>${tableHtml(['#', 'Material', 'Make', 'Unit', 'Qty', 'Wt (MT)', 'Remarks'], (c.items || []).map((i, n) => [n + 1, i.material, i.make || '-', i.unit, qty(i.qty), i.weight ? num(i.weight).toFixed(3) : '-', i.remarks || '-']))}
    ${c.notes ? `<p><b>Notes:</b> ${esc(c.notes)}</p>` : ''}<table style="margin-top:44px;border:0"><tr><td style="border:0">Received by (name, sign, date)</td><td style="border:0;text-align:right">For TESCO STRUCTURES LLP<br><br><br>Authorised Signatory</td></tr></table>`)
}
