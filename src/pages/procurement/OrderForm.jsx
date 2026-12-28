// The three purchase order forms: simple, detailed and fabricator work order.
import { useState } from 'react'
import { api } from '../../lib/api.js'
import { useApi } from '../../live/useLive.js'
import { todayISO, num, dmy } from '../../lib/format.js'
import { FormDrawer, Rows, Fields, UNITS, METHODS, money, amountInWords, isAdmin } from './kit.jsx'
import { MATERIALS } from './Vendors.jsx'
import { totalRows } from './orderPrint.js'

const FAB_WORKS = [['Fabrication of structural steel', 'Kg'], ['Erection of fabricated structure', 'Kg'], ['Painting – 1 coat primer + 2 coats enamel', 'Sq.ft'], ['Roof / wall sheet laying with fixing', 'Sq.ft']]
const FAB_TERMS = [
  'Scope of Tesco Structures: Supply of all structural steel, roofing sheets, paint and drawings at site/yard. Crane / hydra for erection, if required, will be arranged by us unless stated otherwise.',
  "Scope of Fabricator: Skilled labour, welding machines, cutting & grinding tools, scaffolding, ropes and all hand tools. Welding rods and grinding/cutting wheels are in the fabricator's scope unless stated otherwise.",
  "Workmanship: Work to be done strictly as per approved drawings and site engineer's instructions. Rejected or faulty work to be rectified at fabricator's cost.",
  'Measurement: Fabrication & erection on weight basis (kg) as per drawing / actual weighment. Painting and sheet laying on area basis (sq.ft) as per actual measurement at site.',
  'Safety: Fabricator to ensure all workers use PPE (helmet, safety belt, shoes, gloves, goggles). Fabricator is fully responsible for the safety, insurance and wages of his workers.',
  'Material Care: Fabricator is responsible for material handed over. Any loss or damage due to negligence will be deducted from the bill. Excess material / scrap to be returned to us.',
  'Completion: Work to be completed within the agreed number of days from the date of this PO. Delay without valid reason may attract deduction as decided by management.',
  'Payment: Running bills on work progress, verified by our site engineer. 5% retention released after final completion & handover. TDS deducted as applicable.',
  'Termination: Tesco Structures may cancel this PO for poor quality, slow progress or unsafe working, and pay only for work completed and verified.',
].map((t, i) => `${i + 1}. ${t}`).join('\n')

const blank = (rows = []) => ({ material: '', unit: rows.at(-1)?.unit || 'MT', gstPct: rows.at(-1)?.gstPct ?? 0, qty: '', rate: '', received: '', project: rows.at(-1)?.project || '' })

// The same sum the server saves, shown while typing.
function preview(v) {
  const rates = {}, add = (r, a) => { if (a) (rates[r] ||= { rate: r, gst: 0 }).gst += a * r / 100 }
  const taxed = v.transportGst !== 'no', loading = num(v.loading), transport = num(v.transport)
  const sub = v.items.reduce((s, i) => { const a = num(i.qty) * num(i.rate); add(num(i.gstPct), a); return s + a }, 0)
  add(num(v.chargesGstPct), loading + (taxed ? transport : 0))
  const byRate = Object.values(rates).sort((a, b) => a.rate - b.rate), gst = byRate.reduce((s, r) => s + r.gst, 0), exact = sub + loading + transport + gst, grand = Math.round(exact)
  return { sub, gst, taxable: sub + loading + (taxed ? transport : 0), loading, transport, transportGst: taxed, byRate, igst: v.taxType === 'igst', roundOff: grand - exact, grand }
}
const Totals = ({ t }) => <div className="p-rows full p-sum">{totalRows(t).map(([k, x], i, a) => <div key={k} className={i === a.length - 1 ? 't' : ''}><span>{k}</span><span>{x}</span></div>)}<div><small>{amountInWords(t.grand)}</small></div></div>

const HEAD = ['poDate', 'vid', 'vendorName', 'loading', 'transport', 'transportGst', 'chargesGstPct', 'taxType', 'paymentMethod', 'terms', 'notes', 'deliveryDate', 'deliveryAddress', 'client', 'fabAddress', 'fabMobile', 'siteEngineer', 'siteMobile', 'siteAddress', 'projects', 'invoice', 'attachments']
const LINE = ['id', 'material', 'description', 'spec', 'hsn', 'make', 'weight', 'project', 'qty', 'unit', 'rate', 'gstPct', 'received', 'expDate', 'dueDate', 'paid']

// mode: simple / detailed / fabricator. `order` edits it, `from` copies it, `request` is the
// material request this order is for.
export default function OrderForm({ mode, order, from, request, next, onClose }) {
  const vendors = useApi('/procurement/vendors').data || [], projects = useApi('/procurement/projects').data || []
  const fab = mode === 'fabricator', simple = mode === 'simple', src = order || from
  const choices = vendors.filter((v) => /fabricator/i.test(v.type || '') === fab && (v.status !== 'Blocked' || v.vid === src?.vid))
  const base = { po: order?.po || next || '', poDate: todayISO(), projects: [], taxType: 'cgst_sgst', transportGst: true, chargesGstPct: 0, attachments: [], ...(fab ? { terms: FAB_TERMS } : {}) }
  const values = src ? {
    ...base, ...Object.fromEntries(HEAD.map((k) => [k, src[k] ?? base[k] ?? ''])), vid: src.vid || 'other',
    items: src.items.map((i) => Object.fromEntries(LINE.map((k) => [k, i[k] ?? '']))), ...(order ? {} : { poDate: todayISO(), invoice: null, attachments: [] }),
  } : { ...base, items: fab ? FAB_WORKS.map(([material, unit]) => ({ ...blank(), material, unit })) : [blank()] }
  if (!order && from) values.items = values.items.map(({ id, ...i }) => ({ ...i, received: '', expDate: '', dueDate: '', paid: '' }))
  if (fab) values.site = (values.projects || [])[0] || ''
  if (request) {
    const p = projects.find((x) => x.handoverRef && x.handoverRef === request.handoverRef) || projects.find((x) => x.name === request.projectName)
    Object.assign(values, { projects: [p ? p.name : request.projectName].filter(Boolean), material: `${request.material}${request.spec ? ` (${request.spec})` : ''}${request.qty ? ` — Qty ${request.qty} ${request.unit || ''}` : ''}`.trim(), deliveryDate: request.neededBy || '', notes: `Material request ${request.ref}` })
    values.items = [{ ...blank(), material: request.material, spec: request.spec || '', qty: request.qty || '', unit: UNITS.find((u) => u.toLowerCase() === String(request.unit || '').toLowerCase()) || request.unit || 'Nos', expDate: request.neededBy || '' }]
  }
  values.transportGst = values.transportGst === false ? 'no' : 'yes'
  const names = [...new Set([...projects.map((p) => p.name), ...(values.projects || [])])].map((n) => [n, n])
  const word = fab ? 'Fabricator' : 'Vendor'
  const head = [
    { k: 'po', label: 'PO Number', req: true, off: !!order, upper: true, ph: 'e.g. PO-001' },
    { k: 'poDate', label: 'PO Date', type: 'date', req: true },
    { k: 'vid', label: word, type: 'picker', req: true, full: true, ph: `Search ${word.toLowerCase()} by name or code…`, options: [...choices.map((v) => [v.vid, `${v.name} (${v.vid})`]), ['other', 'Other (type manually)']] },
    { k: 'vendorName', label: `${word} Name`, req: true, full: true, ph: fab ? 'Fabricator / subcontractor name' : 'Enter vendor name', show: (v) => v.vid === 'other' },
    ...(fab ? [] : [{ k: 'projects', label: 'Project Name(s)', type: 'projects', req: true, full: true, options: names }]),
  ]
  const files = [{ k: 'invoice', label: 'Invoice (PDF or photo, optional)', type: 'file', accept: '.pdf,image/*', full: true }, { k: 'attachments', label: 'Attachments / Documents', type: 'files', full: true }]
  const delivery = [{ k: 'deliveryDate', label: 'Delivery Date', type: 'date' }, { k: 'deliveryAddress', label: 'Delivery Address', type: 'textarea', rows: 2, full: true, ph: 'Complete delivery / site address for this order' }]
  const made = { k: 'made', label: 'PO Creation Date', type: 'show', text: () => (order ? dmy(order.createdAt) : 'Set automatically on save') }
  const fields = simple ? [...head, { k: 'material', label: 'Material Description', type: 'textarea', req: true, full: true, ph: 'What is being ordered' }, { k: 'value', label: 'PO Value (₹)', type: 'number', ph: 'Total order value (optional)' }, ...delivery, ...files.slice(0, 1)]
    : fab ? [...head, { k: 'fabMobile', label: 'Fabricator Mobile', type: 'tel', ph: 'Mobile number' }, { k: 'fabAddress', label: 'Fabricator Address', type: 'textarea', rows: 2, full: true, ph: 'Fabricator address' },
      { k: 'site', label: 'Project / Site', req: true, full: true, list: projects.map((p) => p.name), ph: 'Select or type a project / site' }, { k: 'client', label: 'Client', full: true, ph: 'Client / end customer' }, { head: 'Site contact' }, { k: 'siteEngineer', label: 'Site Engineer' }, { k: 'siteMobile', label: 'Mobile', type: 'tel' }, { k: 'siteAddress', label: 'Site Address', full: true }]
      : [head[0], head[1], made, ...head.slice(2), ...delivery]
  const cols = (v, set) => (fab ? [
    { k: 'material', label: 'Description of Work', full: true, req: true, type: 'other', options: FAB_WORKS.map((w) => w[0]), ph: 'Select work', otherPh: 'Enter scope of work', fill: (x) => { const w = FAB_WORKS.find((f) => f[0] === x); return w ? { unit: w[1] } : {} } },
  ] : [
    { k: 'material', label: 'Material', full: true, req: true, type: 'other', options: MATERIALS, ph: 'Select material' },
    ...((v.projects || []).length ? [{ k: 'project', label: 'Project', type: 'select', req: v.projects.length > 1, options: [['', '— Select project —'], ...v.projects] }] : []),
    { k: 'spec', label: 'Specification', ph: 'e.g. Fe 500D, 16mm' }, { k: 'make', label: 'Make', ph: 'e.g. MKK / MPL' }, { k: 'hsn', label: 'HSN Code' },
    { k: 'description', label: 'Description of goods', full: true, ph: 'Longer description as it should read on the order / invoice' },
  ]).concat([
    { k: 'qty', label: 'Qty', type: 'number', req: true }, { k: 'unit', label: fab ? 'Unit' : 'Unit (Per)', type: 'select', req: fab, options: UNITS }, { k: 'rate', label: 'Rate (₹)', type: 'number', req: true },
    ...(fab ? [] : [{ k: 'gstPct', label: 'GST %', type: 'gst', igst: v.taxType === 'igst', setIgst: (y) => set('taxType', y ? 'igst' : 'cgst_sgst') }]),
    { head: isAdmin() ? 'Delivery & payment tracking' : 'Delivery tracking' }, { k: 'received', label: 'Received Qty', type: 'number' }, { k: 'expDate', label: 'Expected Delivery', type: 'date' }, ...(isAdmin() ? [{ k: 'dueDate', label: 'Payment Due', type: 'date' }, { k: 'paid', label: 'Paid Amount (₹)', type: 'number' }] : []),
  ])
  const more = [
    { head: 'Charges & tax' }, { k: 'loading', label: 'Loading Charges (₹)', type: 'number' }, { k: 'transport', label: 'Transport Charge (₹)', type: 'number' }, { k: 'chargesGstPct', label: 'Charges GST %', type: 'number' },
    { k: 'transportGst', label: 'Transport GST', type: 'select', options: [['yes', 'With GST'], ['no', 'Without GST']] }, { k: 'taxType', label: 'Tax Type', type: 'select', options: [['cgst_sgst', 'CGST + SGST'], ['igst', 'IGST']] }, { k: 'paymentMethod', label: 'Payment Method', type: 'select', options: [['', '— Select —'], ...METHODS] },
    { k: 'terms', label: 'Terms & Conditions', type: 'textarea', full: true, ph: 'Payment terms, delivery terms, warranty, penalties, or any conditions for this PO (shown on the details page and the PDF).' }, { k: 'notes', label: 'Notes / Remarks', type: 'textarea', full: true, ph: 'Terms, delivery instructions, or any remarks for this PO (shown on the details page and the PDF).' }, ...files,
  ]
  const [first] = useState(values) // what was on the screen at the start
  const bodyOf = (v) => {
    const { value, material, site, made: _, ...b } = v
    if (fab) { b.projects = [site]; b.items = b.items.filter((i) => num(i.qty) || num(i.rate) || !FAB_WORKS.some((w) => w[0] === i.material)) }
    b.transportGst = v.transportGst !== 'no'
    return {
      ...b, vid: b.vid === 'other' ? '' : b.vid, poType: fab ? 'fabricator' : '', quick: simple, mrRef: request?.ref,
      items: simple ? [{ material, qty: 1, unit: 'Lot', rate: num(value), gstPct: 0, expDate: b.deliveryDate, project: b.projects[0] }] : b.items,
    }
  }
  const save = (v) => {
    const body = bodyOf(v)
    if (!simple && !body.items.length) throw new Error(fab ? 'Add at least one work item with a description, quantity and rate.' : 'Add at least one material item.')
    if (!simple && body.items.some((i) => i.material === 'Other')) throw new Error(fab ? 'Enter the scope of work for the row marked Other.' : 'Enter the material for the item marked Other.')
    return order ? api.edit(`/procurement/orders/${encodeURIComponent(order.po)}`, bodyOf(first), body) : api.post('/procurement/orders', body)
  }
  const what = fab ? 'fabricator work order' : 'purchase order'
  return (
    <FormDrawer wide={!simple} fields={fields} values={values} onSave={save} onClose={onClose}
      title={order ? `Edit ${order.po}` : fab ? 'New fabricator work order' : simple ? 'New purchase order — Simple' : 'New purchase order'}
      hint={fab ? 'A labour work order (fabrication, erection, painting & sheet laying). No GST applies: the grand total is the sum of the work amounts.' : request ? `For material request ${request.ref} · ${request.projectName}` : simple ? 'A quick PO with just the essentials. Quantities, rates, tax and terms can be added later with Edit.' : 'Add every material as an item row with its own GST rate. Loading and transport are charged once to the whole PO.'}
      submitLabel={order ? 'Save changes' : fab ? 'Create work order' : simple ? 'Save PO' : 'Create PO'} done={(r) => (order ? `${order.po} saved` : `${r.data.po} created`)}
      change={(k, x) => { const v = k === 'vid' && vendors.find((y) => y.vid === x); return v && fab ? { fabMobile: v.mobile || '', fabAddress: v.address || '' } : k === 'site' && fab ? (projects.some((p) => p.name === x) ? { client: projects.find((p) => p.name === x).client || '' } : {}) : {} }}>
      {(v, set) => !simple && (
        <>
          <Rows title={fab ? 'Scope of work' : 'Materials & specification'} add={fab ? '+ Add work' : '+ Add item'} rows={v.items} cols={cols(v, set)} blank={blank} onChange={(x) => set('items', x)} note={(i) => money(num(i.qty) * num(i.rate))} />
          <Fields fields={fab ? [{ k: 'terms', label: 'Terms & Conditions', type: 'textarea', rows: 8, full: true, ph: 'Terms & conditions (shown on the PDF).' }, { k: 'notes', label: 'Notes', type: 'textarea', rows: 2, full: true }, ...files] : more} vals={v} set={set} />
          <Totals t={preview(fab ? { items: v.items.map((i) => ({ ...i, gstPct: 0 })) } : v)} />
        </>
      )}
    </FormDrawer>
  )
}
