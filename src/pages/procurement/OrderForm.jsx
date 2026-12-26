// The three purchase order forms: simple, detailed and fabricator work order.
import { api } from '../../lib/api.js'
import { useApi } from '../../live/useLive.js'
import { todayISO, num } from '../../lib/format.js'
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

const blank = (rows = []) => ({ material: '', unit: rows.at(-1)?.unit || 'Nos', gstPct: rows.at(-1)?.gstPct ?? 18, qty: '', rate: '', received: '', project: rows.at(-1)?.project || '' })

// The same sum the server saves, shown while typing.
function preview(v) {
  const rates = {}, add = (r, a) => { if (a) (rates[r] ||= { rate: r, gst: 0 }).gst += a * r / 100 }
  const taxed = v.transportGst !== false, loading = num(v.loading), transport = num(v.transport)
  const sub = v.items.reduce((s, i) => { const a = num(i.qty) * num(i.rate); add(num(i.gstPct), a); return s + a }, 0)
  add(num(v.chargesGstPct), loading + (taxed ? transport : 0))
  const byRate = Object.values(rates).sort((a, b) => a.rate - b.rate), exact = sub + loading + transport + byRate.reduce((s, r) => s + r.gst, 0), grand = Math.round(exact)
  return { sub, loading, transport, transportGst: taxed, byRate, igst: v.taxType === 'igst', roundOff: grand - exact, grand }
}
const Totals = ({ t }) => <div className="p-rows full p-sum">{totalRows(t).map(([k, x], i, a) => <div key={k} className={i === a.length - 1 ? 't' : ''}><span>{k}</span><span>{x}</span></div>)}<div><small>{amountInWords(t.grand)}</small></div></div>

const HEAD = ['poDate', 'vid', 'vendorName', 'loading', 'transport', 'transportGst', 'chargesGstPct', 'taxType', 'paymentMethod', 'terms', 'notes', 'deliveryDate', 'deliveryAddress', 'client', 'fabAddress', 'fabMobile', 'siteEngineer', 'siteMobile', 'siteAddress', 'projects', 'invoice', 'attachments']
const LINE = ['id', 'material', 'description', 'spec', 'hsn', 'make', 'weight', 'project', 'qty', 'unit', 'rate', 'gstPct', 'received', 'expDate', 'dueDate']

// mode: simple / detailed / fabricator. `order` edits it, `from` copies it, `request` is the
// material request this order is for.
export default function OrderForm({ mode, order, from, request, next, onClose }) {
  const vendors = useApi('/procurement/vendors').data || [], projects = useApi('/procurement/projects').data || []
  const fab = mode === 'fabricator', simple = mode === 'simple', src = order || from
  const choices = vendors.filter((v) => /fabricator/i.test(v.type || '') === fab && (v.status !== 'Blocked' || v.vid === src?.vid))
  const base = { po: order?.po || next || '', poDate: todayISO(), projects: [], taxType: 'cgst_sgst', transportGst: true, chargesGstPct: 18, attachments: [], ...(fab ? { terms: FAB_TERMS } : {}) }
  const values = src ? {
    ...base, ...Object.fromEntries(HEAD.map((k) => [k, src[k] ?? base[k] ?? ''])), vid: src.vid || 'other',
    items: src.items.map((i) => Object.fromEntries(LINE.map((k) => [k, i[k] ?? '']))), ...(order ? {} : { poDate: todayISO(), invoice: null, attachments: [] }),
  } : { ...base, items: [fab ? { ...blank(), unit: 'Kg', gstPct: 0 } : blank()] }
  if (!order && from) values.items = values.items.map(({ id, ...i }) => ({ ...i, received: '', expDate: '', dueDate: '' }))
  if (request) {
    const p = projects.find((x) => x.handoverRef && x.handoverRef === request.handoverRef) || projects.find((x) => x.name === request.projectName)
    Object.assign(values, { projects: [p ? p.name : request.projectName].filter(Boolean), material: `${request.material}${request.spec ? ` (${request.spec})` : ''}${request.qty ? ` — Qty ${request.qty} ${request.unit || ''}` : ''}`.trim(), deliveryDate: request.neededBy || '', notes: `Material request ${request.ref}` })
    values.items = [{ ...blank(), material: request.material, spec: request.spec || '', qty: request.qty || '', unit: UNITS.find((u) => u.toLowerCase() === String(request.unit || '').toLowerCase()) || request.unit || 'Nos', expDate: request.neededBy || '' }]
  }
  const names = [...new Set([...projects.map((p) => p.name), ...(values.projects || [])])].map((n) => [n, n])
  const word = fab ? 'Fabricator' : 'Vendor'
  const head = [
    { k: 'po', label: 'PO Number', req: true, off: !!order, upper: true, ph: 'e.g. PO-001' },
    { k: 'poDate', label: 'PO Date', type: 'date', req: true },
    { k: 'vid', label: word, type: 'picker', req: true, full: true, ph: `Search ${word.toLowerCase()} by name or code…`, options: [...choices.map((v) => [v.vid, `${v.name} (${v.vid})`]), ['other', 'Other (type the name)']] },
    { k: 'vendorName', label: `${word} Name`, req: true, full: true, show: (v) => v.vid === 'other' },
    { k: 'projects', label: fab ? 'Project / Site' : 'Project Name(s)', type: 'projects', req: true, full: true, options: names },
  ]
  const files = [{ k: 'invoice', label: 'Invoice (PDF or photo, optional)', type: 'file', accept: '.pdf,image/*', full: true }, { k: 'attachments', label: 'Attachments / Documents', type: 'files', full: true }]
  const delivery = [{ k: 'deliveryDate', label: 'Delivery Date', type: 'date' }, { k: 'deliveryAddress', label: 'Delivery Address', full: true }]
  const fields = simple ? [...head, { k: 'material', label: 'Material Description', type: 'textarea', req: true, full: true, ph: 'What is being ordered' }, { k: 'value', label: 'PO Value (₹)', type: 'number', ph: 'Total order value' }, ...delivery, ...files.slice(0, 1)]
    : fab ? [...head, { k: 'fabMobile', label: 'Fabricator Mobile', type: 'tel' }, { k: 'client', label: 'Client' }, { k: 'fabAddress', label: 'Fabricator Address', full: true }, { head: 'Site contact' }, { k: 'siteEngineer', label: 'Site Engineer' }, { k: 'siteMobile', label: 'Mobile', type: 'tel' }, { k: 'siteAddress', label: 'Site Address', full: true }]
      : head
  const several = (v) => (v.projects || []).length > 1
  const cols = (v) => (fab ? [
    { k: 'material', label: 'Description of Work', full: true, list: FAB_WORKS.map((w) => w[0]), ph: 'Select or type the work', fill: (x) => { const w = FAB_WORKS.find((f) => f[0] === x); return w ? { unit: w[1] } : {} } },
  ] : [
    { k: 'material', label: 'Material', full: true, list: MATERIALS, ph: 'Select or type a material' }, { k: 'spec', label: 'Specification' }, { k: 'description', label: 'Description' }, { k: 'make', label: 'Make' }, { k: 'hsn', label: 'HSN Code' },
  ]).concat([
    ...(several(v) ? [{ k: 'project', label: 'Project', type: 'select', options: [['', 'Select project'], ...v.projects] }] : []),
    { k: 'qty', label: 'Ordered Qty', type: 'number' }, { k: 'unit', label: 'Unit', type: 'select', options: UNITS }, { k: 'rate', label: 'Rate (₹)', type: 'number' },
    ...(fab ? [] : [{ k: 'gstPct', label: 'GST %', type: 'number' }]),
    { k: 'received', label: 'Received Qty', type: 'number' }, { k: 'expDate', label: 'Expected Delivery', type: 'date' }, ...(isAdmin() ? [{ k: 'dueDate', label: 'Payment Due', type: 'date' }] : []),
  ])
  const more = [
    { head: 'Charges and tax' }, { k: 'loading', label: 'Loading Charges (₹)', type: 'number' }, { k: 'transport', label: 'Transport Charges (₹)', type: 'number' }, { k: 'chargesGstPct', label: 'GST on Charges (%)', type: 'number' },
    { k: 'transportGst', label: 'Transport GST', type: 'check', text: 'GST applies to transport' }, { k: 'taxType', label: 'Tax Type', type: 'select', options: [['cgst_sgst', 'CGST + SGST'], ['igst', 'IGST']] }, { k: 'paymentMethod', label: 'Payment Method', type: 'select', options: [['', 'Select…'], ...METHODS] },
    { head: 'Delivery and terms' }, ...delivery, { k: 'terms', label: 'Terms & Conditions', type: 'textarea', full: true }, { k: 'notes', label: 'Notes', type: 'textarea', rows: 2, full: true }, ...files,
  ]
  const save = (v) => {
    const { value, material, ...b } = v
    const body = {
      ...b, vid: b.vid === 'other' ? '' : b.vid, poType: fab ? 'fabricator' : '', quick: simple, mrRef: request?.ref,
      items: simple ? [{ material, qty: 1, unit: 'Lot', rate: num(value), gstPct: 0, expDate: b.deliveryDate, project: b.projects[0] }] : b.items,
    }
    return order ? api.patch(`/procurement/orders/${encodeURIComponent(order.po)}`, body) : api.post('/procurement/orders', body)
  }
  const what = fab ? 'fabricator work order' : 'purchase order'
  return (
    <FormDrawer wide={!simple} fields={fields} values={values} onSave={save} onClose={onClose}
      title={order ? `Edit ${order.po}` : fab ? 'New Fabricator Work Order' : 'New Purchase Order'}
      hint={fab ? 'A labour work order. No GST applies: the grand total is the sum of the work amounts.' : request ? `For material request ${request.ref} · ${request.projectName}` : 'Fields marked * are required.'}
      submitLabel={order ? 'Save changes' : fab ? 'Create work order' : 'Create PO'} done={(r) => (order ? `${order.po} saved` : `${r.data.po} created`)}
      change={(k, x) => { const v = k === 'vid' && vendors.find((y) => y.vid === x); return v && fab ? { fabMobile: v.mobile || '', fabAddress: v.address || '' } : k === 'projects' && fab && x.length === 1 ? { client: projects.find((p) => p.name === x[0])?.client || '' } : {} }}>
      {(v, set) => !simple && (
        <>
          <Rows title={fab ? 'Scope of work' : 'Materials'} add={fab ? '+ Add work' : '+ Add item'} rows={v.items} cols={cols(v)} blank={blank} onChange={(x) => set('items', x)} note={(i) => money(num(i.qty) * num(i.rate))} />
          <Fields fields={fab ? [{ k: 'terms', label: 'Terms & Conditions', type: 'textarea', rows: 8, full: true }, { k: 'notes', label: 'Notes', type: 'textarea', rows: 2, full: true }, ...files] : more} vals={v} set={set} />
          <Totals t={preview(fab ? { items: v.items.map((i) => ({ ...i, gstPct: 0 })) } : v)} />
        </>
      )}
    </FormDrawer>
  )
}
