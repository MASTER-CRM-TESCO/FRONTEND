// Delivery challans.
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { useApi } from '../../live/useLive.js'
import { openFile } from '../../lib/files.js'
import { dmy, dmyt, todayISO, num } from '../../lib/format.js'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Drawer, FormDrawer, Rows, Fields, Info, Card, useOpen, hit, money, qty, UNITS } from './kit.jsx'
import { printChallan } from './orderPrint.js'
import { MATERIALS } from './Vendors.jsx'
import { orderLink } from './Orders.jsx'

const STATUS = ['Received', 'Partial', 'Pending']
const PURPOSES = ['Supply to Site', 'Job Work', 'Returnable', 'Non-Returnable']
const line = () => ({ material: '', qty: '', unit: 'Nos', make: '', weight: '', remarks: '' })
const COLS = [{ k: 'material', label: 'Material', full: true, req: true, type: 'other', options: MATERIALS, ph: 'Select material', otherPh: 'Material description' }, { k: 'qty', label: 'Qty', type: 'number' }, { k: 'unit', label: 'Unit', type: 'select', options: UNITS }, { k: 'make', label: 'Make' }, { k: 'weight', label: 'Wt (MT)', type: 'number' }, { k: 'remarks', label: 'Remarks' }]
export const materialText = (c) => { const n = (c.items || []).length; return n ? `${c.items[0].material}${n > 1 ? ` (+${n - 1} more)` : ''}` : '—' }
export const quantityText = (c) => { const units = [...new Set((c.items || []).map((i) => i.unit))], t = (c.items || []).reduce((s, i) => s + num(i.qty), 0); return t ? `${qty(t)} ${units.length === 1 ? units[0] : ''}` : '—' }

// What an order still has to deliver, as challan lines.
const fromOrder = (g) => ({
  po: g.po, vid: g.vid, project: g.projects[0] || '', consigneeName: g.projects[0] || '', consigneeAddress: g.deliveryAddress || g.siteAddress || '', value: g.value,
  items: g.items.map((i) => ({ ...line(), material: i.material, qty: i.pending || i.qty, unit: i.unit || 'Nos', make: i.make || '', weight: i.weight || '' })),
})

function ChallanForm({ challan, order, orders, onClose }) {
  const vendors = useApi('/procurement/vendors').data || [], projects = useApi('/procurement/projects').data || []
  const rest = [
    { head: 'Dispatch & consignee details' }, { k: 'vehicleNo', label: 'Vehicle No.', upper: true, ph: 'TN-00-XX-0000' }, { k: 'purpose', label: 'Purpose of Movement', type: 'select', options: PURPOSES }, { k: 'driverName', label: 'Driver Name' }, { k: 'driverMobile', label: 'Driver Mobile', type: 'tel' },
    { k: 'consigneeName', label: 'Consignee / Site Name', ph: 'Delivery site / customer' }, { k: 'consigneeMobile', label: 'Consignee Mobile', type: 'tel' }, { k: 'consigneeAddress', label: 'Site / Delivery Address', type: 'textarea', rows: 2, full: true },
    { k: 'document', label: 'Challan Document (optional PDF / image)', type: 'file', accept: '.pdf,image/*', full: true }, { k: 'notes', label: 'Notes', full: true },
  ]
  const fields = [
    { k: 'date', label: 'DC Date', type: 'date', req: true }, { k: 'status', label: 'Delivery Status', type: 'select', options: STATUS },
    { k: 'po', label: 'Related PO', type: 'picker', ph: 'Search PO…', options: [['', '— None —'], ...orders.map((g) => [g.po, `${g.po} · ${g.vendorName}`])] },
    { k: 'vid', label: 'Vendor', type: 'picker', ph: 'Search vendor…', options: [['', 'No vendor'], ...vendors.map((v) => [v.vid, v.name])] },
    { k: 'project', label: 'Project', list: projects.map((p) => p.name), ph: 'Type or pick a project' }, { k: 'supplierRef', label: 'Supplier Ref (Quotation No.)', ph: 'e.g. Quotation No. 334' },
    { k: 'value', label: 'Value (₹)', type: 'number', ph: 'Total value of goods' },
  ]
  const values = challan ? { ...Object.fromEntries([...fields, ...rest].filter((f) => f.k).map((f) => [f.k, challan[f.k] ?? ''])), items: challan.items?.length ? challan.items : [line()] }
    : { date: todayISO(), status: 'Received', purpose: PURPOSES[0], items: [line()], ...(order ? fromOrder(order) : {}) }
  return (
    <FormDrawer wide title={challan ? `Edit ${challan.id}` : 'New delivery challan'} hint="Record a material delivery. The DC number is generated automatically. Fill the dispatch details to print a delivery challan." submitLabel={challan ? 'Save changes' : 'Create challan'} fields={fields} values={values} onClose={onClose}
      done={(r) => `${r.data.id} saved`} onSave={(v) => (challan ? api.edit(`/procurement/challans/${challan.id}`, challan, v) : api.post('/procurement/challans', v))}
      change={(k, x, old) => {
        const g = k === 'po' && orders.find((o) => o.po === x)
        if (!g) return {}
        const f = fromOrder(g), typed = old.items.some((i) => i.material)
        return { vid: f.vid, project: f.project, consigneeName: old.consigneeName || f.consigneeName, consigneeAddress: old.consigneeAddress || f.consigneeAddress, ...(typed ? {} : { items: f.items, value: old.value || f.value }) }
      }}>
      {(v, set) => <><Rows title="Materials delivered *" rows={v.items} cols={COLS} blank={line} onChange={(x) => set('items', x)} add="+ Add material" /><Fields fields={rest} vals={v} set={set} /></>}
    </FormDrawer>
  )
}

export function ProcDeliveryChallan() {
  const nav = useNavigate(), list = useApi('/procurement/challans'), all = list.data || [], orders = useApi('/procurement/orders').data, vendors = useApi('/procurement/vendors').data || []
  const [open, setOpen, params] = useOpen()
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [form, setForm] = useState(null)
  const po = params.get('po')
  useEffect(() => { if (po && orders && !form) setForm({ order: orders.find((g) => g.po === po) }) }, [po, orders])
  const close = () => { setForm(null); if (po) setOpen('', { po: '' }) }
  const vendor = (c) => vendors.find((v) => v.vid === c.vid)?.name || ''
  const cur = all.find((c) => c.id === open), n = (s) => all.filter((c) => c.status === s).length
  const rows = all.filter((c) => (!status || c.status === status) && hit(q, c.id, vendor(c), c.project, c.po, (c.items || []).map((i) => i.material), c.vehicleNo))
  const remove = async (c) => { if (await confirmDialog({ title: `Delete ${c.id}?`, message: 'The challan will be removed permanently.', confirmLabel: 'Delete', danger: true })) act(() => api.del(`/procurement/challans/${c.id}`), `${c.id} deleted`) }
  return (
    <Scope>
      {form && orders && <ChallanForm {...form} orders={orders} onClose={close} />}
      {cur && !form && (
        <Drawer title={cur.id} hint={`${dmy(cur.date)} · ${vendor(cur) || cur.project || ''}`} onClose={() => setOpen('')} foot={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={() => setOpen('')}>Close</button><button data-edit className="btn" onClick={() => setForm({ challan: cur })}>Edit</button><button className="btn primary" onClick={() => printChallan(cur, vendor(cur))}>Print / PDF</button></div>}>
          <Info rows={[['Status', <Pill text={cur.status} />], ['Vendor', vendor(cur)], ['Project', cur.project], ['Purchase Order', cur.po && <button className="link" onClick={() => nav(orderLink(cur.po))}>{cur.po}</button>], ['Supplier Ref', cur.supplierRef], ['Value', cur.value > 0 && money(cur.value)], ['Purpose', cur.purpose], ['Vehicle No.', cur.vehicleNo], ['Driver', [cur.driverName, cur.driverMobile].filter(Boolean).join(' · ')], ['Consignee', [cur.consigneeName, cur.consigneeMobile].filter(Boolean).join(' · ')], ['Delivery Address', cur.consigneeAddress], ['Notes', cur.notes], ['Document', cur.document && <button className="link" onClick={() => openFile(cur.document)}>{cur.document.name}</button>], ['Created', `${dmyt(cur.createdAt)}${cur.createdBy ? ` · ${cur.createdBy}` : ''}`]]} />
          <div style={{ height: 18 }} />
          <Card title="Materials"><Info rows={(cur.items || []).map((i, k) => [`${k + 1}. ${i.material}`, [`${qty(i.qty)} ${i.unit || ''}`, i.make, i.weight ? `${num(i.weight).toFixed(3)} MT` : '', i.remarks].filter(Boolean).join(' · ')])} /></Card>
        </Drawer>
      )}
      <Kpis items={[['Total Challans', all.length, 'truck'], ['Received', n('Received'), 'checkcircle'], ['Partial', n('Partial'), 'box'], ['Pending', n('Pending'), 'clock']]} />
      <Toolbar title="Delivery Challans"><Search q={q} setQ={setQ} ph="Search DC, vendor, project, PO…" /><Select value={status} onChange={setStatus} label="Status" options={[['', 'All statuses'], ...STATUS]} /><button data-edit className="btn primary" onClick={() => setForm({})}>+ New challan</button></Toolbar>
      <Table list={list} rows={rows} empty={all.length ? 'No challans match your search.' : 'No delivery challans yet. Create one to record a material delivery.'} heads={['DC Number', 'DC Date', 'Vendor', 'Project', 'PO', 'Material', '#Quantity', '#Value', 'Status', 'Challan PDF', '']}>
        {rows.map((c) => (
          <tr key={c.id} className="row-click" onClick={() => setOpen(c.id)}>
            <td className="id">{c.id}</td><td className="sub">{dmy(c.date)}</td><td style={{ fontWeight: 600 }}>{vendor(c) || '—'}</td><td>{c.project || '—'}</td><td className="id">{c.po || '—'}</td>
            <td>{materialText(c)}</td><td className="num">{quantityText(c)}</td><td className="num">{c.value ? money(c.value) : '—'}</td><td><Pill text={c.status} /></td>
            <td><button className="link" onClick={(e) => { e.stopPropagation(); printChallan(c, vendor(c)) }}><Icon name="download" size={13} /> PDF</button>{c.document && <button className="link" onClick={(e) => { e.stopPropagation(); openFile(c.document) }}>Doc</button>}</td>
            <td><Acts items={[['eye', () => setOpen(c.id)], ['pencil', () => setForm({ challan: c })], ['trash', () => remove(c)]]} /></td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
