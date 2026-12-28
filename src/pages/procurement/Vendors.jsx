// Vendor and fabricator masters. Both are the same record with a different type.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { useApi } from '../../live/useLive.js'
import { short, dmy } from '../../lib/format.js'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Drawer, FormDrawer, Info, Card, useOpen, isAdmin, hit, money, TERMS, VENDOR_STATUS } from './kit.jsx'

export const MATERIALS = ['MS Round Tube', 'MS Square Tube', 'MS Rectangular Tube', 'MS Plate', 'Chq. Plate', 'MS Angle', 'MS Channel', 'MS Beam', 'MS Flat', 'MS Sheet', 'GI Sheet', 'Roofing Sheet', 'Steel Rod / TMT', 'Cement', 'Fasteners / Bolts', 'Hardware & Fittings', 'Paint', 'Welding Consumables', 'Fabrication', 'Transport / Logistics', 'Other']
const SERVICES = ['Civil Works', 'Painting Works', 'Structural Steel Works', 'Roofing Sheet Installation', 'Electrical Works', 'Wall Panel Works', 'Fabrication Works', 'Plumbing Works', 'Flooring & Tiling Works', 'Waterproofing Works', 'Interior & Exterior Works', 'False Ceiling Works', 'Glass & Aluminium Works']

export function VendorForm({ fab, vendor, onClose }) {
  const word = fab ? 'Fabricator' : 'Vendor'
  const fields = [
    { k: 'vid', label: `${word} ID`, ph: `auto (${fab ? 'FAB' : 'VEN'}-…) if blank`, off: !!vendor, upper: true },
    { k: 'status', label: 'Status', type: 'select', options: VENDOR_STATUS },
    { k: 'name', label: `${word} Name`, req: true, full: true, ph: 'Company name' },
    { k: 'contact', label: 'Contact Person' },
    { k: 'mobile', label: 'Mobile Number', type: 'tel', max: 10, ph: '10-digit mobile' },
    ...(fab ? [] : [{ k: 'email', label: 'Email', type: 'email', full: true }]),
    { k: 'address', label: 'Address', full: true },
    ...(fab ? [] : [{ k: 'gst', label: 'GST Number', max: 15, upper: true, ph: '15-character GSTIN' }]),
    fab ? { k: 'material', label: 'Service', type: 'other', options: SERVICES, ph: 'Select service', full: true } : { k: 'material', label: 'Material / Service', list: MATERIALS, ph: 'Enter material / service' },
    ...(fab ? [] : [{ k: 'creditLimit', label: 'Credit Limit (₹)', type: 'number' }, { k: 'terms', label: 'Payment Terms', type: 'select', options: TERMS }]),
  ]
  const values = vendor ? Object.fromEntries(fields.map((f) => [f.k, vendor[f.k] ?? ''])) : { status: 'Ongoing', ...(fab ? {} : { terms: '30 Days' }) }
  return (
    <FormDrawer title={vendor ? `Edit ${word}` : `Add ${word}`} hint={`Fields marked * are required.${fab ? '' : ' Outstanding and available credit are calculated from purchase orders.'}`} fields={fields} values={values}
      submitLabel={vendor ? 'Save changes' : `Add ${word}`} done={vendor ? `${word} saved` : `${word} added`} onClose={onClose}
      onSave={(v) => { const { vid, ...b } = v; return vendor ? api.edit(`/procurement/vendors/${vendor.vid}`, vendor, b) : api.post('/procurement/vendors', { ...b, vid: vid || undefined, type: fab ? 'Fabricator' : 'Supplier' }) }} />
  )
}

function VendorView({ v, fab, onClose, onEdit }) {
  const nav = useNavigate(), orders = (useApi('/procurement/orders').data || []).filter((g) => g.vid === v.vid)
  return (
    <Drawer title={v.name} hint={`${v.vid} · ${fab ? 'Fabricator' : 'Vendor'}`} onClose={onClose} foot={<div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={onClose}>Close</button><button data-edit className="btn primary" onClick={onEdit}>Edit</button></div>}>
      <Info rows={[['Status', <Pill text={v.status} />], ['Contact', v.contact], ['Mobile', v.mobile], ['Email', v.email], ['Address', v.address], ['GST Number', v.gst], [fab ? 'Service' : 'Material / Service', v.material], ['Payment Terms', v.terms], ['Credit Limit', v.creditLimit ? money(v.creditLimit) : ''],
        ['Purchase Orders', v.orders], ['Purchase Value', money(v.value)], ['Paid', 'paid' in v && money(v.paid)], ['Outstanding', 'out' in v && money(v.out)], ['Available Credit', 'out' in v && v.creditLimit > 0 && money(v.creditLimit - v.out)]]} />
      <div style={{ height: 18 }} />
      <Card title={`Purchase orders (${orders.length})`}>
        {orders.length ? <Info rows={orders.map((g) => [<button className="link" onClick={() => nav(`/procurement/purchase-orders?open=${encodeURIComponent(g.po)}`)}>{g.po}</button>, `${dmy(g.poDate)} · ${money(g.value)} · ${g.delivery}`])} /> : <p className="p-note">No purchase orders yet.</p>}
      </Card>
    </Drawer>
  )
}

function Master({ fab }) {
  const word = fab ? 'Fabricator' : 'Vendor'
  const list = useApi(`/procurement/vendors?type=${fab ? 'Fabricator' : 'Supplier'}`), all = list.data || []
  const [q, setQ] = useState(''), [status, setStatus] = useState('')
  const [form, setForm] = useState(null)
  const [open, setOpen] = useOpen()
  const cur = all.find((v) => v.vid === open)
  const rows = all.filter((v) => (!status || v.status === status) && hit(q, v.vid, v.name, v.contact, v.mobile, v.email, v.gst, v.material))
  const admin = isAdmin(), sum = (k) => all.reduce((s, v) => s + v[k], 0), value = short(sum('value'))
  const setState = (v, s) => act(() => api.edit(`/procurement/vendors/${v.vid}`, v, { status: s }), `${v.name}: ${s}`)
  const remove = async (v) => { if (await confirmDialog({ title: `Delete ${v.name}?`, message: `${v.vid} will be removed permanently.`, confirmLabel: 'Delete', danger: true })) act(() => api.del(`/procurement/vendors/${v.vid}`), `${word} deleted`) }
  const acts = (v) => <Acts items={[['eye', () => setOpen(v.vid)], ['pencil', () => setForm({ vendor: v })], ['trash', () => remove(v)]]} />
  const name = (v) => <td style={{ fontWeight: 600 }}>{v.name}</td>
  return (
    <Scope>
      {form && <VendorForm fab={fab} vendor={form.vendor} onClose={() => setForm(null)} />}
      {cur && !form && <VendorView v={cur} fab={fab} onClose={() => setOpen('')} onEdit={() => setForm({ vendor: cur })} />}
      <Kpis items={[[`Total ${word}s`, all.length, fab ? 'wrench' : 'vendor'], [`Active ${word}s`, all.filter((v) => v.status === 'Ongoing').length, 'checkcircle'], ['Total Purchase Value', value, 'money'], ...(admin ? [['Paid Amount', short(sum('paid')), 'hand'], ['Outstanding', short(sum('out')), 'wallet'], ['Pending Payments', sum('unpaidOrders'), 'clock']] : [])]} />
      <Toolbar title={`${word} Registration`}>
        <Search q={q} setQ={setQ} ph={`Search ${word.toLowerCase()}s…`} />
        <Select value={status} onChange={setStatus} label="Status" options={[['', 'All statuses'], ...VENDOR_STATUS]} />
        <button data-edit className="btn primary" onClick={() => setForm({})}>+ Add {word}</button>
      </Toolbar>
      <Table list={list} rows={rows} empty={all.length ? `No ${word.toLowerCase()}s match your search.` : `No ${word.toLowerCase()}s yet. Add your first ${word.toLowerCase()} to start raising purchase orders.`}
        heads={fab ? ['Fabricator ID', 'Fabricator Name', 'Contact', 'Mobile', 'Service', 'Status', ...(admin ? ['#Outstanding'] : []), ''] : ['Vendor ID', 'Vendor Name', 'Contact', 'Mobile', 'Email', 'GST Number', 'Material / Service', '#Credit Limit', 'Terms', 'Status', ...(admin ? ['#Outstanding', '#Available Credit'] : []), '']}>
        {rows.map((v) => (
          <tr key={v.vid} className="row-click" onClick={() => setOpen(v.vid)}>
            <td className="id">{v.vid}</td>{name(v)}<td>{v.contact || '—'}</td><td className="id">{v.mobile || '—'}</td>
            {!fab && <><td className="sub">{v.email || '—'}</td><td className="id">{v.gst || '—'}</td></>}
            <td>{v.material || '—'}</td>
            {!fab && <><td className="num">{v.creditLimit ? money(v.creditLimit) : '—'}</td><td>{v.terms || '—'}</td></>}
            <td onClick={(e) => e.stopPropagation()}><Select edit value={v.status} onChange={(s) => setState(v, s)} label={`Status of ${v.name}`} options={VENDOR_STATUS} /></td>
            {admin && <><td className="num">{money(v.out)}</td>{!fab && <td className={'num' + (v.creditLimit - v.out < 0 ? ' overdue' : '')}>{money(v.creditLimit - v.out)}{v.creditLimit - v.out < 0 ? ' ⚠' : ''}</td>}</>}<td>{acts(v)}</td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
export const ProcVendors = () => <Master />
export const ProcFabricators = () => <Master fab />
