import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import '../styles/procurement.css'
import { useLiveRows, refreshLive } from '../live/useLive.js'
import { vendorsRows, fabricatorsRows, projectsRows, poRows, materialRows, challanRows, clientPayRows, vendorPayRows } from '../live/procurement.js'
import { createAt, deleteAt, postAt } from '../lib/crudApi.js'
import { exportCsv } from '../lib/exportCsv.js'

const inr = n => '₹' + Number(n).toLocaleString('en-IN')
const money = (v) => Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')) || 0
function Scope({ children }) { return <div className="proc-scope">{children}</div> }
function Toolbar({ title, chip, children }) {
  return <div className="toolbar"><h2>{title}{chip}</h2><div className="right">{children}</div></div>
}
function Pill({ text, k }) { return <span className={`pill ${k}`}>{text}</span> }
const VK = { Ongoing: 'p-ok', Active: 'p-ok', Approved: 'p-ok', Received: 'p-ok', Completed: 'p-ok', Paid: 'p-ok', Accepted: 'p-ok',
  Pending: 'p-warn', 'Pending Approval': 'p-warn', Partial: 'p-warn', 'PO Created': 'p-warn', Submitted: 'p-warn',
  Overdue: 'p-bad', Rejected: 'p-bad', Cancelled: 'p-bad', Inactive: 'p-mute', Closed: 'p-mute' }
// Controlled-form helper: bind(key) spreads value+onChange onto any input/select.
function useForm(init = {}) {
  const [f, setF] = useState(init)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  const bind = (k) => ({ value: f[k] ?? '', onChange: e => set(k, e.target ? e.target.value : e) })
  return { f, set, bind, reset: () => setF(init) }
}
// Delete a record through the backend, then refresh the live list.
async function removeRow(path, id) {
  if (!id) { toast('Deleted'); return }
  const res = await deleteAt(path, id)
  if (res.ok) { toast('Deleted', 'info'); refreshLive() } else toast(`Could not delete: ${res.error}`, 'error')
}
function Acts({ items = ['eye', 'pencil', 'trash'], onDelete, onView, onEdit }) {
  const handler = (a) => {
    if (a === 'trash') return onDelete ? onDelete() : toast('Deleted')
    if (a === 'pencil') return onEdit ? onEdit() : toast('Edit')
    return onView ? onView() : toast('View')
  }
  return <span className="iacts">{items.map(a => <button key={a} className={`iact ${a === 'trash' ? 'danger' : ''}`} onClick={() => handler(a)}><Icon name={a} size={14} /></button>)}</span>
}
function Search({ ph }) { const [q, setQ] = useState(''); return <input className="search" value={q} onChange={e => setQ(e.target.value)} placeholder={ph} /> }
function Field({ label, full, children }) { return <label className={`fld ${full ? 'full' : ''}`}>{label}{children}</label> }
function Drawer({ title, hint, onClose, submitLabel = 'Save changes', onSubmit, busy, children }) {
  const submit = onSubmit || (() => { toast('Saved successfully'); onClose() })
  return (
    <div className="p-scrim" onMouseDown={e => { if (e.target.classList.contains('p-scrim')) onClose() }}>
      <div className="p-drawer" role="dialog" aria-modal="true">
        <h3>{title}</h3>
        {hint && <p className="p-hint">{hint}</p>}
        <div className="p-grid">{children}</div>
        <div className="p-actions">
          <div />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={busy} onClick={submit}>{busy ? 'Saving…' : submitLabel}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===================== DASHBOARD ===================== */
const SECTIONS = [
  { title: 'Purchase Orders', cards: [
    ['Total POs', '416', 'All purchase orders', 'receipt', 'c-accent', 'purchase-orders'],
    ['Total PO Value', '₹1.93 Cr', 'Combined order value (incl. GST)', 'money', 'c-accent', 'purchase-orders'],
  ] },
  { title: 'Client Payments', cards: [
    ['Total Order Value', '₹10.96 Cr', 'Client order value', 'receipt', 'c-accent', 'payment-progress'],
    ['Received from Clients', '₹5.07 Cr', 'Collected to date', 'hand', 'c-ok', 'payment-progress'],
    ['Client Outstanding', '₹5.89 Cr', 'Still to receive', 'money', 'c-warn', 'payment-progress'],
  ] },
  { title: 'Vendor Payments', cards: [
    ['Total Paid', '₹4.18 Cr', 'Paid to vendors', 'wallet', 'c-ok', 'payment-progress'],
    ['Outstanding', '₹1.71 Cr', 'Still to pay', 'money', 'c-warn', 'payment-progress'],
    ['Overdue Amount', '₹32.4 L', 'Payment overdue', 'alert', 'c-bad', 'purchase-orders'],
    ['Payments Recorded', '284', 'Ledger entries', 'clock', 'c-accent', 'payment-progress'],
  ] },
  { title: 'Vendors', cards: [
    ['Total Vendors', '50', 'Supplier master', 'vendor', 'c-accent', 'vendors'],
    ['Active Vendors', '42', 'Currently active', 'checkcircle', 'c-ok', 'vendors'],
  ] },
  { title: 'Fabricators', cards: [
    ['Total Fabricators', '12', 'Fabricator master', 'wrench', 'c-accent', 'fabricators'],
    ['Active Fabricators', '9', 'Currently active', 'checkcircle', 'c-ok', 'fabricators'],
  ] },
  { title: 'Projects', cards: [
    ['Total Projects', '38', 'All projects', 'build', 'c-accent', 'projects'],
    ['Ongoing Projects', '26', 'In progress', 'checkcircle', 'c-ok', 'projects'],
    ['Total Budget', '₹12.4 Cr', 'Allocated across projects', 'money', 'c-mute', 'projects'],
  ] },
]
export default function ProcurementDashboard() {
  const nav = useNavigate()
  return (
    <Scope>
      {SECTIONS.map(sec => (
        <div className="dsec" key={sec.title}>
          <div className="dsec-h"><span className="dsec-bar" />{sec.title}</div>
          <div className="dgrid">
            {sec.cards.map(([l, v, sub, ic, c, to]) => (
              <div key={l} className={`dcard ${c}`} role="button" tabIndex={0} onClick={() => nav(`/procurement/${to}`)}>
                <div className="dc-top"><span className="dc-l">{l}</span><span className="dc-ic"><Icon name={ic} size={18} /></span></div>
                <div className="dc-v">{v}</div>
                <div className="dc-sub">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </Scope>
  )
}

/* ===================== VENDORS ===================== */
const VENDORS = [
  ['VEN-001', 'JSW Steel Ltd', 'Rajesh Kumar', '9840012345', 'sales@jsw.in', '33AABCJ1234K1Z5', 'TMT Steel · Structural', '₹50,00,000', '30 days', 'Ongoing'],
  ['VEN-002', 'Tata BlueScope', 'Anand M', '9840023456', 'anand@tatabluescope.in', '27AABCT5678L1Z2', 'Roofing Sheets', '₹30,00,000', '45 days', 'Ongoing'],
  ['VEN-003', 'UltraTech Cement', 'Priya S', '9840034567', 'priya@ultratech.in', '29AABCU9012M1Z9', 'Cement · Concrete', '₹20,00,000', '15 days', 'Ongoing'],
  ['VEN-004', 'Hindalco Industries', 'Suresh N', '9840045678', 'suresh@hindalco.in', '24AABCH3456N1Z1', 'Aluminium Sections', '₹15,00,000', '30 days', 'Inactive'],
  ['VEN-005', 'Pidilite Industries', 'Kavya R', '9840056789', 'kavya@pidilite.in', '27AABCP7890P1Z6', 'Adhesives · Sealants', '₹5,00,000', '30 days', 'Ongoing'],
]
const VEN_STATUS = ['Ongoing', 'Inactive', 'Closed']
const VEN_TERMS = ['Advance', '15 days', '30 days', '45 days', '60 days']
export function ProcVendors() {
  const [add, setAdd] = useState(false)
  const [busy, setBusy] = useState(false)
  const { f, bind, reset } = useForm({ status: 'Ongoing', terms: '30 days' })
  const rows = useLiveRows('/procurement/vendors?type=Supplier', vendorsRows, VENDORS)
  async function save() {
    if (!f.name) { toast('Vendor name is required', 'error'); return }
    setBusy(true)
    const res = await createAt('/procurement/vendors', {
      vid: f.vid || undefined, name: f.name, contact: f.contact, mobile: f.mobile, email: f.email,
      address: f.address, gst: f.gst, material: f.material, creditLimit: money(f.creditLimit),
      terms: f.terms, status: f.status, type: 'Supplier',
    })
    setBusy(false)
    if (res.ok) { toast('Vendor added'); reset(); setAdd(false); refreshLive() } else toast(`Could not save: ${res.error}`, 'error')
  }
  return (
    <Scope>
      {add && <Drawer title="Add Vendor" hint="Fields marked * are required. Outstanding and available credit are calculated from purchase orders." submitLabel="Add Vendor" busy={busy} onSubmit={save} onClose={() => setAdd(false)}>
        <Field label="Vendor ID"><input {...bind('vid')} placeholder="auto (VEN-…) if blank" /></Field>
        <Field label="Status"><select {...bind('status')}>{VEN_STATUS.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Vendor Name *" full><input {...bind('name')} placeholder="Company name" /></Field>
        <Field label="Contact Person"><input {...bind('contact')} /></Field>
        <Field label="Mobile Number"><input {...bind('mobile')} inputMode="tel" placeholder="10-digit mobile" /></Field>
        <Field label="Email" full><input {...bind('email')} type="email" /></Field>
        <Field label="Address" full><input {...bind('address')} /></Field>
        <Field label="GST Number"><input {...bind('gst')} maxLength={15} style={{ textTransform: 'uppercase' }} placeholder="15-character GSTIN" /></Field>
        <Field label="Material / Service"><input {...bind('material')} placeholder="Enter material / service" /></Field>
        <Field label="Credit Limit (₹)"><input {...bind('creditLimit')} type="number" min="0" step="1000" /></Field>
        <Field label="Payment Terms"><select {...bind('terms')}>{VEN_TERMS.map(t => <option key={t}>{t}</option>)}</select></Field>
      </Drawer>}
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="vendor" size={16} /></span><div className="l">Total Vendors</div><div className="v">50</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="checkcircle" size={16} /></span><div className="l">Active Vendors</div><div className="v">42</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="money" size={16} /></span><div className="l">Total Purchase Value</div><div className="v">₹1.93 Cr</div></div>
      </div>
      <Toolbar title="Vendor Registration"><Search ph="Search vendors…" /><button className="btn primary" onClick={() => setAdd(true)}>+ Add Vendor</button></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>Vendor ID</th><th>Vendor Name</th><th>Contact</th><th>Mobile</th><th>Email</th><th>GST Number</th><th>Material / Service</th><th className="num">Credit Limit</th><th>Terms</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {rows.map((v, i) => (
            <tr key={i} className="row-click">
              <td className="id">{v[0]}</td><td style={{ fontWeight: 600 }}>{v[1]}</td><td>{v[2]}</td><td className="id">{v[3]}</td>
              <td className="sub">{v[4]}</td><td className="id">{v[5]}</td><td>{v[6]}</td><td className="num">{v[7]}</td><td>{v[8]}</td>
              <td><Pill text={v[9]} k={VK[v[9]]} /></td><td><Acts onDelete={() => removeRow('/procurement/vendors', v[0])} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== FABRICATORS ===================== */
const FABS = [
  ['FAB-001', 'Sri Venkateswara Fabricators', 'Murugan K', '9842011223', 'PEB Fabrication', 'Ongoing'],
  ['FAB-002', 'Annamalai Steel Works', 'Dinesh R', '9842022334', 'Structural Steel', 'Ongoing'],
  ['FAB-003', 'Lakshmi Engineering', 'Gopal V', '9842033445', 'Tensile · Canopy', 'Ongoing'],
  ['FAB-004', 'Kumaran Fabrication', 'Senthil M', '9842044556', 'Grating · Handrails', 'Inactive'],
]
export function ProcFabricators() {
  const [add, setAdd] = useState(false)
  const [busy, setBusy] = useState(false)
  const { f, bind, reset } = useForm({ status: 'Ongoing' })
  const rows = useLiveRows('/procurement/vendors?type=Fabricator', fabricatorsRows, FABS)
  async function save() {
    if (!f.name) { toast('Fabricator name is required', 'error'); return }
    setBusy(true)
    const res = await createAt('/procurement/vendors', {
      vid: f.vid || undefined, name: f.name, contact: f.contact, mobile: f.mobile,
      address: f.address, material: f.material, status: f.status, type: 'Fabricator',
    })
    setBusy(false)
    if (res.ok) { toast('Fabricator added'); reset(); setAdd(false); refreshLive() } else toast(`Could not save: ${res.error}`, 'error')
  }
  return (
    <Scope>
      {add && <Drawer title="Add Fabricator" hint="Fields marked * are required." submitLabel="Add Fabricator" busy={busy} onSubmit={save} onClose={() => setAdd(false)}>
        <Field label="Fabricator ID"><input {...bind('vid')} placeholder="auto (FAB-…) if blank" /></Field>
        <Field label="Status"><select {...bind('status')}>{VEN_STATUS.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Fabricator Name *" full><input {...bind('name')} placeholder="Company name" /></Field>
        <Field label="Contact Person"><input {...bind('contact')} /></Field>
        <Field label="Mobile Number"><input {...bind('mobile')} inputMode="tel" placeholder="10-digit mobile" /></Field>
        <Field label="Address" full><input {...bind('address')} /></Field>
        <Field label="Service"><input {...bind('material')} placeholder="Enter service" /></Field>
      </Drawer>}
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="wrench" size={16} /></span><div className="l">Total Fabricators</div><div className="v">12</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="money" size={16} /></span><div className="l">Total Purchase Value</div><div className="v">₹62.4 L</div></div>
      </div>
      <Toolbar title="Fabricator Registration"><Search ph="Search fabricators…" /><button className="btn primary" onClick={() => setAdd(true)}>+ Add Fabricator</button></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>Fabricator ID</th><th>Fabricator Name</th><th>Contact</th><th>Mobile</th><th>Service</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {rows.map((v, i) => (
            <tr key={i} className="row-click">
              <td className="id">{v[0]}</td><td style={{ fontWeight: 600 }}>{v[1]}</td><td>{v[2]}</td><td className="id">{v[3]}</td><td>{v[4]}</td>
              <td><Pill text={v[5]} k={VK[v[5]]} /></td><td><Acts onDelete={() => removeRow('/procurement/vendors', v[0])} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== PROJECTS ===================== */
const PROJECTS = [
  ['Ashok Nagar Villa', 'PRJ-101', 'Comfort Modulars', 14000000, '12-08-2026', 'Ongoing'],
  ['Velachery Apartments', 'PRJ-102', 'Sunrise Builders', 32000000, '20-08-2026', 'Ongoing'],
  ['OMR Tech Park', 'PRJ-103', 'Zenith Corp', 86000000, '02-09-2026', 'Ongoing'],
  ['Greenfield Canopy', 'PRJ-104', 'Greenfield Co', 11000000, '16-09-2026', 'Completed'],
  ['AVR Warehouse', 'PRJ-105', 'AVR Logistics', 24000000, '28-09-2026', 'Ongoing'],
]
const PRJ_STATUS = ['Ongoing', 'On Hold', 'Completed', 'Cancelled']
const PRJ_TYPE = ['PEB', 'Tensile', 'G+4', 'Facade', 'Warehouse', 'Other']
export function ProcProjects() {
  const [add, setAdd] = useState(false)
  const [busy, setBusy] = useState(false)
  const { f, bind, reset } = useForm({ status: 'Ongoing', typeOfProject: 'PEB' })
  const rows = useLiveRows('/procurement/projects', projectsRows, PROJECTS)
  async function save() {
    if (!f.name) { toast('Project name is required', 'error'); return }
    setBusy(true)
    const res = await createAt('/procurement/projects', {
      name: f.name, code: f.code, status: f.status, startDate: f.startDate, client: f.client,
      projectLocation: f.projectLocation, mobileNumber: f.mobileNumber, billingName: f.billingName,
      gstNumber: f.gstNumber, siteAddress: f.siteAddress, salespersonName: f.salespersonName,
      budget: money(f.budget), typeOfProject: f.typeOfProject,
    })
    setBusy(false)
    if (res.ok) { toast('Project added'); reset(); setAdd(false); refreshLive() } else toast(`Could not save: ${res.error}`, 'error')
  }
  return (
    <Scope>
      {add && <Drawer title="Add project" hint="Fields marked * are required." submitLabel="Add project" busy={busy} onSubmit={save} onClose={() => setAdd(false)}>
        <Field label="Project Name *" full><input {...bind('name')} placeholder="Link key for purchase orders" /></Field>
        <Field label="Project Code"><input {...bind('code')} placeholder="e.g. PRJ-106" /></Field>
        <Field label="Status"><select {...bind('status')}>{PRJ_STATUS.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Project Creation Date"><input {...bind('startDate')} type="date" /></Field>
        <Field label="Client Name"><input {...bind('client')} /></Field>
        <Field label="Project Location" full><input {...bind('projectLocation')} /></Field>
        <Field label="Mobile Number"><input {...bind('mobileNumber')} inputMode="tel" /></Field>
        <Field label="Email ID / WhatsApp"><input {...bind('emailWhatsapp')} /></Field>
        <Field label="Billing Name"><input {...bind('billingName')} /></Field>
        <Field label="GST Number"><input {...bind('gstNumber')} maxLength={15} style={{ textTransform: 'uppercase' }} /></Field>
        <Field label="Site Address" full><input {...bind('siteAddress')} /></Field>
        <Field label="Billing Address" full><input {...bind('billingAddress')} /></Field>
        <Field label="Salesperson Name"><input {...bind('salespersonName')} /></Field>
        <Field label="Allocated Budget (₹)"><input {...bind('budget')} type="number" min="0" /></Field>
        <Field label="Type of Project"><select {...bind('typeOfProject')}>{PRJ_TYPE.map(t => <option key={t}>{t}</option>)}</select></Field>
      </Drawer>}
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="build" size={16} /></span><div className="l">Total Projects</div><div className="v">38</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="money" size={16} /></span><div className="l">Total Budget</div><div className="v">₹12.4 Cr</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="receipt" size={16} /></span><div className="l">Total Order Value</div><div className="v">₹10.96 Cr</div></div>
      </div>
      <Toolbar title="Projects"><Search ph="Search projects…" /><button className="btn primary" onClick={() => setAdd(true)}>+ Add project</button></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>Project</th><th>Code</th><th>Client</th><th className="num">Budget</th><th>Created</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={i} className="row-click">
              <td style={{ fontWeight: 600 }}>{p[0]}</td><td className="id">{p[1]}</td><td>{p[2]}</td><td className="num">{inr(p[3])}</td>
              <td className="sub">{p[4]}</td><td><Pill text={p[5]} k={VK[p[5]]} /></td><td><Acts onDelete={() => removeRow('/procurement/projects', p._id)} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== PURCHASE ORDERS ===================== */
const POS = [
  ['PO-2041', '18-12-2026', '17-12-2026', 'JSW Steel Ltd', 'Ashok Nagar Villa', 1, 4200000, 4200000, 4200000, 0, '22-12-2026', 'Approved'],
  ['PO-2042', '16-12-2026', '15-12-2026', 'UltraTech Cement', 'Velachery Apartments', 3, 1840000, 1840000, 920000, 920000, '28-12-2026', 'Pending Approval'],
  ['PO-2039', '12-12-2026', '11-12-2026', 'Tata BlueScope', 'OMR Tech Park', 2, 6320000, 6320000, 6320000, 0, '20-12-2026', 'Approved'],
  ['PO-2038', '08-12-2026', '07-12-2026', 'Hindalco Industries', 'AVR Warehouse', 4, 2210000, 2210000, 1100000, 1110000, '16-12-2026', 'Overdue'],
]
export function ProcPurchaseOrders() {
  const [add, setAdd] = useState(false)
  const rows = useLiveRows('/procurement/orders', poRows, POS)
  const total = rows.reduce((a, p) => a + p[7], 0)
  return (
    <Scope>
      {add && <Drawer title="New Purchase Order" hint="Fields marked * are required." submitLabel="Create PO" onClose={() => setAdd(false)}>
        <Field label="PO Number *"><input placeholder="e.g. PO-2043" /></Field>
        <Field label="PO Date *"><input type="date" /></Field>
        <Field label="Vendor *" full><input placeholder="Search vendor by name or code…" /></Field>
        <Field label="Project Name(s) *" full><input placeholder="Add a project…" /></Field>
        <Field label="Material Description *" full><textarea rows={3} placeholder="What is being ordered" /></Field>
        <Field label="PO Value (₹)"><input type="number" min="0" step="any" placeholder="Total order value" /></Field>
        <Field label="Delivery Date"><input type="date" /></Field>
        <Field label="Delivery Address" full><input /></Field>
        <Field label="Invoice (PDF or Photo, optional)" full><input type="file" /></Field>
      </Drawer>}
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="receipt" size={16} /></span><div className="l">Total POs</div><div className="v">416</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="money" size={16} /></span><div className="l">Total PO Value</div><div className="v">₹1.93 Cr</div></div>
      </div>
      <Toolbar title="Purchase Order & Material Tracking"><Search ph="Search PO, vendor, project, material…" /><button className="btn primary" onClick={() => setAdd(true)}>+ New PO ▾</button></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>PO Number</th><th>PO Date</th><th>Created</th><th>Vendor</th><th>Project</th><th className="num">Items</th><th className="num">PO Value</th><th className="num">Received</th><th className="num">Pending</th><th>Exp. Delivery</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={i} className="row-click">
              <td className="id">{p[0]}</td><td className="sub">{p[1]}</td><td className="sub">{p[2]}</td><td style={{ fontWeight: 600 }}>{p[3]}</td><td>{p[4]}</td>
              <td className="num">{p[5]}</td><td className="num">{inr(p[7])}</td><td className="num">{inr(p[8])}</td><td className="num">{p[9] ? inr(p[9]) : '—'}</td>
              <td className="sub">{p[10]}</td><td><Pill text={p[11]} k={VK[p[11]]} /></td><td><Acts /></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={6}>Total ({rows.length} POs)</td><td className="num">{inr(total)}</td><td colSpan={5} /></tr></tfoot>
      </table></div>
    </Scope>
  )
}

/* ===================== MATERIAL REQUESTS ===================== */
const MATS = [
  ['MR-320', 'OMR Tech Park', 'Steel', 'TMT Bars 16mm', '40 T', 'BOQ-12', '26-12-2026', '20-12-2026', 'Pending Approval', '—'],
  ['MR-319', 'Velachery Apartments', 'Cement', 'OPC 53 Grade', '600 bags', 'BOQ-08', '24-12-2026', '19-12-2026', 'Approved', 'PO-2042'],
  ['MR-317', 'Ashok Nagar Villa', 'Fittings', 'Anchor Bolts M20', '500 nos', 'BOQ-05', '22-12-2026', '18-12-2026', 'PO Created', 'PO-2041'],
  ['MR-315', 'AVR Warehouse', 'Roofing', 'Color Coated Sheets', '1200 sqm', 'BOQ-03', '20-12-2026', '16-12-2026', 'Rejected', '—'],
]
export function ProcMaterialRequests() {
  const rows = useLiveRows('/procurement/material-requests', materialRows, MATS)
  const pending = rows.filter(m => m[8] === 'Pending Approval').length
  async function decide(ref, decision) {
    if (!ref) { toast(decision === 'Approved' ? 'Approved' : 'PO created'); return }
    const res = await postAt(`/procurement/material-requests/${encodeURIComponent(ref)}/decision`, { decision })
    if (res.ok) { toast(decision === 'Approved' ? 'Request approved' : 'PO created'); refreshLive() } else toast(`Could not update: ${res.error}`, 'error')
  }
  return (
    <Scope>
      <Toolbar title="Material Requests" chip={pending > 0 ? <span className="pill p-warn" style={{ marginLeft: 8 }}>{pending} pending</span> : null}><Search ph="Search material requests…" /></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>Ref</th><th>Project</th><th>Category</th><th>Material</th><th className="num">Qty</th><th>BOQ</th><th>Needed by</th><th>Requested</th><th>Status</th><th>PO</th><th></th></tr></thead>
        <tbody>
          {rows.map((m, i) => (
            <tr key={i}>
              <td className="id">{m[0]}</td><td>{m[1]}</td><td><Pill text={m[2]} k="p-mute" /></td><td>{m[3]}</td><td className="num">{m[4]}</td>
              <td className="sub">{m[5]}</td><td className="sub">{m[6]}</td><td className="sub">{m[7]}</td><td><Pill text={m[8]} k={VK[m[8]]} /></td>
              <td className="id">{m[9]}</td>
              <td>{m[8] === 'Pending Approval'
                ? <span style={{ display: 'inline-flex', gap: 6 }}>
                    <button className="btn primary sm" onClick={() => decide(m[0], 'Approved')}><Icon name="check" size={13} color="#fff" /> Approve</button>
                    <button className="iact danger" onClick={() => decide(m[0], 'Rejected')}><Icon name="x" size={13} /></button>
                  </span>
                : m[8] === 'Approved'
                ? <button className="btn primary sm" onClick={() => decide(m[0], 'PO Created')}><Icon name="plus" size={13} color="#fff" /> Create PO</button>
                : <Acts items={['eye']} />}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== SALES HANDOVERS ===================== */
const HANDOVERS = [
  ['HO-210', '18-12-2026', 'OMR Tech Park', 'Zenith Corp', 'PEB', 86000000, 6, 'Submitted', 'Pending'],
  ['HO-209', '15-12-2026', 'Velachery Apartments', 'Sunrise Builders', 'G+4', 32000000, 4, 'Accepted', 'Project Created'],
  ['HO-207', '10-12-2026', 'Greenfield Canopy', 'Greenfield Co', 'Tensile', 11000000, 3, 'Accepted', 'Project Created'],
  ['HO-205', '05-12-2026', 'AVR Warehouse', 'AVR Logistics', 'PEB', 24000000, 5, 'Rejected', 'Returned'],
]
export function ProcSalesHandovers() {
  return (
    <Scope>
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="hand" size={16} /></span><div className="l">Total Handovers</div><div className="v">{HANDOVERS.length}</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="money" size={16} /></span><div className="l">Total Project Value</div><div className="v">₹15.3 Cr</div></div>
      </div>
      <Toolbar title="Sales Handovers"><Search ph="Search handover, project, client…" /></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>Handover ID</th><th>Submitted</th><th>Project</th><th>Client</th><th>Type</th><th className="num">Project Value</th><th className="num">Docs</th><th>Status</th><th>Procurement</th><th></th></tr></thead>
        <tbody>
          {HANDOVERS.map((h, i) => (
            <tr key={i} className="row-click">
              <td className="id">{h[0]}</td><td className="sub">{h[1]}</td><td style={{ fontWeight: 600 }}>{h[2]}</td><td>{h[3]}</td><td><Pill text={h[4]} k="p-mute" /></td>
              <td className="num">{inr(h[5])}</td><td className="num">{h[6]}</td><td><Pill text={h[7]} k={VK[h[7]]} /></td><td className="sub">{h[8]}</td>
              <td>{h[7] === 'Submitted' ? <button className="btn primary sm" onClick={async () => { const res = await createAt('/procurement/projects', { name: h[2], client: h[3], type: h[4], budget: h[5], status: 'Active', handoverRef: h[0] }); if (res.ok) { toast(`Project created from ${h[0]}`); refreshLive() } else toast(res.error || 'Could not accept', 'info') }}>Review</button> : <Acts items={['eye']} />}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== DELIVERY CHALLAN ===================== */
const CHALLANS = [
  ['DC-540', '18-12-2026', 'JSW Steel Ltd', 'Ashok Nagar Villa', 'PO-2041', 'TMT Bars 16mm', '40 T', 4200000, 'Received'],
  ['DC-538', '16-12-2026', 'UltraTech Cement', 'Velachery Apartments', 'PO-2042', 'OPC 53 Grade', '300 bags', 920000, 'Partial'],
  ['DC-536', '12-12-2026', 'Tata BlueScope', 'OMR Tech Park', 'PO-2039', 'Color Coated Sheets', '600 sqm', 3160000, 'Received'],
  ['DC-534', '08-12-2026', 'Hindalco Industries', 'AVR Warehouse', 'PO-2038', 'Aluminium Sections', '2 T', 1100000, 'Pending'],
]
const DC_STATUS = ['Received', 'Partial', 'Pending']
export function ProcDeliveryChallan() {
  const [add, setAdd] = useState(false)
  const rows = useLiveRows('/procurement/challans', challanRows, CHALLANS)
  const rec = rows.filter(c => c[8] === 'Received').length
  const par = rows.filter(c => c[8] === 'Partial').length
  const pen = rows.filter(c => c[8] === 'Pending').length
  return (
    <Scope>
      <div className="kpis">
        <div className="kpi"><span className="kpi-ic"><Icon name="truck" size={16} /></span><div className="l">Total Challans</div><div className="v">{rows.length}</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="checkcircle" size={16} /></span><div className="l">Received</div><div className="v">{rec}</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="box" size={16} /></span><div className="l">Partial</div><div className="v">{par}</div></div>
        <div className="kpi"><span className="kpi-ic"><Icon name="clock" size={16} /></span><div className="l">Pending</div><div className="v">{pen}</div></div>
      </div>
      {add && <Drawer title="New challan" hint="Fields marked * are required." submitLabel="Save challan" onClose={() => setAdd(false)}>
        <Field label="DC Date *"><input type="date" /></Field>
        <Field label="Delivery Status"><select>{DC_STATUS.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Vendor"><input placeholder="Search vendor…" /></Field>
        <Field label="Project"><input placeholder="Type or pick a project" /></Field>
        <Field label="Related PO"><input placeholder="e.g. PO-2041" /></Field>
        <Field label="Supplier Ref (Quotation No.)"><input placeholder="e.g. Quotation No. 334" /></Field>
        <Field label="Value (₹)"><input type="number" min="0" step="any" placeholder="Total value of goods" /></Field>
        <Field label="Vehicle No."><input /></Field>
        <Field label="Purpose of Movement"><input /></Field>
        <Field label="Driver Name"><input /></Field>
        <Field label="Driver Mobile"><input inputMode="tel" /></Field>
        <Field label="Consignee / Site Name"><input /></Field>
        <Field label="Consignee Mobile"><input inputMode="tel" /></Field>
        <Field label="Site / Delivery Address" full><input /></Field>
        <Field label="Challan Document (optional PDF / image)" full><input type="file" /></Field>
        <Field label="Notes" full><textarea rows={2} /></Field>
      </Drawer>}
      <Toolbar title="Delivery Challans"><Search ph="Search DC, vendor, project, PO…" /><button className="btn primary" onClick={() => setAdd(true)}>+ New challan</button></Toolbar>
      <div className="tbl"><table>
        <thead><tr><th>DC Number</th><th>DC Date</th><th>Vendor</th><th>Project</th><th>PO</th><th>Material</th><th className="num">Quantity</th><th className="num">Value</th><th>Status</th><th>Challan PDF</th><th></th></tr></thead>
        <tbody>
          {rows.map((c, i) => (
            <tr key={i} className="row-click">
              <td className="id">{c[0]}</td><td className="sub">{c[1]}</td><td style={{ fontWeight: 600 }}>{c[2]}</td><td>{c[3]}</td><td className="id">{c[4]}</td>
              <td>{c[5]}</td><td className="num">{c[6]}</td><td className="num">{inr(c[7])}</td><td><Pill text={c[8]} k={VK[c[8]]} /></td>
              <td><button className="link" onClick={() => exportCsv(`challan-${c[0]}`, ['DC Number', 'DC Date', 'Vendor', 'Project', 'PO', 'Material', 'Quantity', 'Value', 'Status'], [[c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]]])}><Icon name="download" size={13} /> PDF</button></td><td><Acts /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </Scope>
  )
}

/* ===================== PAYMENT PROGRESS ===================== */
const CLIENT_PAY = [
  ['OMR Tech Park', 'Zenith Corp', 86000000, 45, 38700000, '15-12-2026', 47300000, 'Ongoing', 3],
  ['Velachery Apartments', 'Sunrise Builders', 32000000, 60, 19200000, '12-12-2026', 12800000, 'Ongoing', 4],
  ['Ashok Nagar Villa', 'Comfort Modulars', 14000000, 100, 14000000, '08-12-2026', 0, 'Completed', 6],
  ['Greenfield Canopy', 'Greenfield Co', 11000000, 30, 3300000, '02-12-2026', 7700000, 'Ongoing', 2],
]
const VENDOR_PAY = [
  ['PO-2041', 'JSW Steel Ltd', 'Ashok Nagar Villa', 4200000, 4200000, 0, 'Paid'],
  ['PO-2042', 'UltraTech Cement', 'Velachery Apartments', 1840000, 920000, 920000, 'Partial'],
  ['PO-2039', 'Tata BlueScope', 'OMR Tech Park', 6320000, 6320000, 0, 'Paid'],
  ['PO-2038', 'Hindalco Industries', 'AVR Warehouse', 2210000, 1100000, 1110000, 'Overdue'],
]
export function ProcPaymentProgress() {
  const [tab, setTab] = useState('Client Payment')
  const clientRows = useLiveRows('/procurement/client-payments', clientPayRows, CLIENT_PAY)
  const vendorRows = useLiveRows('/procurement/vendor-payments', vendorPayRows, VENDOR_PAY)
  const cOrder = clientRows.reduce((a, r) => a + r[2], 0)
  const cRecv = clientRows.reduce((a, r) => a + r[4], 0)
  const cOut = clientRows.reduce((a, r) => a + r[6], 0)
  const vTot = vendorRows.reduce((a, r) => a + r[3], 0)
  const vPaid = vendorRows.reduce((a, r) => a + r[4], 0)
  const vOut = vendorRows.reduce((a, r) => a + r[5], 0)
  return (
    <Scope>
      <Toolbar title="Payment Progress"><Search ph={tab === 'Client Payment' ? 'Search project, client…' : 'Search PO, vendor…'} /></Toolbar>
      <div className="ptabs">
        {['Client Payment', 'Vendor Payment'].map(t => (
          <button key={t} className={`ptab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}><Icon name={t === 'Client Payment' ? 'hand' : 'wallet'} size={15} /> {t}</button>
        ))}
      </div>
      {tab === 'Client Payment' ? <>
        <div className="kpis">
          <div className="kpi"><div className="l">Total Order Value</div><div className="v">{inr(cOrder)}</div></div>
          <div className="kpi"><div className="l">Total Received</div><div className="v">{inr(cRecv)}</div></div>
          <div className="kpi"><div className="l">Total Outstanding</div><div className="v">{inr(cOut)}</div></div>
        </div>
        <div className="tbl"><table>
          <thead><tr><th>Project</th><th>Client</th><th className="num">Order Value</th><th className="num">Paid %</th><th className="num">Received</th><th>Last Payment</th><th className="num">Outstanding</th><th>Status</th><th className="num">Receipts</th><th></th></tr></thead>
          <tbody>
            {clientRows.map((r, i) => (
              <tr key={i} className="row-click">
                <td style={{ fontWeight: 600 }}>{r[0]}</td><td>{r[1]}</td><td className="num">{inr(r[2])}</td>
                <td className="num"><span className="bar pay"><i style={{ width: r[3] + '%' }} /></span>{r[3]}%</td>
                <td className="num">{inr(r[4])}</td><td className="sub">{r[5]}</td><td className="num">{r[6] ? inr(r[6]) : '—'}</td>
                <td><Pill text={r[7]} k={VK[r[7]]} /></td><td className="num">{r[8]}</td><td><Acts items={['eye', 'download']} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={2}>Total</td><td className="num">{inr(cOrder)}</td><td /><td className="num">{inr(cRecv)}</td><td /><td className="num">{inr(cOut)}</td><td colSpan={3} /></tr></tfoot>
        </table></div>
      </> : <>
        <div className="kpis">
          <div className="kpi"><div className="l">Total PO Value</div><div className="v">{inr(vTot)}</div></div>
          <div className="kpi"><div className="l">Total Paid</div><div className="v">{inr(vPaid)}</div></div>
          <div className="kpi"><div className="l">Outstanding</div><div className="v">{inr(vOut)}</div></div>
        </div>
        <div className="tbl"><table>
          <thead><tr><th>PO Number</th><th>Vendor</th><th>Project</th><th className="num">PO Value</th><th className="num">Paid</th><th className="num">Outstanding</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {vendorRows.map((r, i) => (
              <tr key={i} className="row-click">
                <td className="id">{r[0]}</td><td style={{ fontWeight: 600 }}>{r[1]}</td><td>{r[2]}</td><td className="num">{inr(r[3])}</td>
                <td className="num">{inr(r[4])}</td><td className="num">{r[5] ? inr(r[5]) : '—'}</td><td><Pill text={r[6]} k={VK[r[6]]} /></td><td><Acts items={['eye', 'wallet']} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3}>Total</td><td className="num">{inr(vTot)}</td><td className="num">{inr(vPaid)}</td><td className="num">{inr(vOut)}</td><td colSpan={2} /></tr></tfoot>
        </table></div>
      </>}
    </Scope>
  )
}
