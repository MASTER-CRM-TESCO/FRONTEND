// Purchase orders: the list, one order's page, and what can be done with it.
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog, formDialog } from '../../lib/dialog.jsx'
import { useApi, refreshLive } from '../../live/useLive.js'
import { toast } from '../../lib/toast.jsx'
import { short, dmy, dmyt } from '../../lib/format.js'
import { openFile, downloadFile, pickAndUpload } from '../../lib/files.js'
import { ListState } from '../../components/ListPage.jsx'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Info, Card, useOpen, isAdmin, hit, money, qty, amountInWords, Note, COMPANY } from './kit.jsx'
import OrderForm from './OrderForm.jsx'
import { printOrder, totalRows } from './orderPrint.js'

// Orders whose project name matches no project in the list, with a way to move them onto one.
export function LostOrders({ orders, projects }) {
  if (!isAdmin() || !orders || !projects) return null
  const known = new Set(projects.map((p) => p.name.toLowerCase()))
  const lost = [...new Set(orders.flatMap((g) => g.projects))].filter((n) => !known.has(n.toLowerCase()))
  const relink = (from) => formDialog({ title: `Move orders of “${from}”`, submitLabel: 'Move orders', fields: [{ k: 'to', label: 'Project', type: 'picker', options: projects.map((p) => p.name), required: true, wide: true }], onSubmit: async (v) => { const r = await api.post('/procurement/orders-relink', { from, to: v.to }); refreshLive(); toast(`${r.data.moved} order(s) moved to ${v.to}`) } })
  return lost.map((n) => { const pos = orders.filter((g) => g.projects.includes(n)).map((g) => g.po); return <div className="p-warnbar" key={n}><Icon name="alert" size={16} /><span>{pos.length} purchase order(s) of <b>{n}</b> ({pos.join(', ')}) are not linked to any project in the list.</span><button className="btn sm" onClick={() => relink(n)}>Move to a project</button></div> })
}

const url = (po, x = '') => `/procurement/orders/${encodeURIComponent(po)}${x}`
export const orderLink = (po) => `/procurement/purchase-orders?open=${encodeURIComponent(po)}`
const modeOf = (g) => (g.poType === 'fabricator' ? 'fabricator' : 'detailed')
async function removeOrder(g, then) {
  if (!(await confirmDialog({ title: `Delete ${g.po}?`, message: `The order to ${g.vendorName} and all its items will be removed permanently.`, confirmLabel: 'Delete', danger: true }))) return
  if (await act(() => api.del(url(g.po)), `${g.po} deleted`)) then?.()
}

function OrderPage({ po, onBack, onEdit, onCopy }) {
  const nav = useNavigate(), one = useApi(url(po)), g = one.data
  const vendor = (useApi('/procurement/vendors').data || []).find((v) => v.vid === g?.vid)
  const back = <button className="btn" onClick={onBack}>‹ Back</button>
  if (!g) return <Scope><Toolbar title={po}>{back}</Toolbar><div className="tbl"><ListState loading={one.loading} error={one.error} onRetry={one.reload} text="Purchase order not found." /></div></Scope>
  const fab = g.poType === 'fabricator', files = g.attachments || []
  const upload = async (kind) => { const f = await pickAndUpload('procurement', kind === 'invoice' ? { accept: '.pdf,image/*' } : {}); if (f) act(() => api.edit(url(po), g, kind === 'invoice' ? { invoice: f } : { attachments: [...files, f] }), 'File saved') }
  const file = (f, onRemove) => [f.name, <span key={f.id}><button className="link" onClick={() => openFile(f)}>View</button><button className="link" onClick={() => downloadFile(f)}>Download</button><button data-edit className="link" onClick={onRemove}>Remove</button></span>]
  return (
    <Scope>
      <Toolbar title={g.po} sub={`${fab ? 'Fabricator work order' : 'Purchase order'} · raised on ${dmy(g.poDate)}`} chip={<><Pill text={g.delivery} />{g.payment && <Pill text={g.payment} />}</>}>
        {back}
        <button data-edit className="btn" onClick={() => onEdit(g)}><Icon name="pencil" size={14} /> Edit</button>
        <button data-edit className="btn" onClick={() => onCopy(g)}><Icon name="doc" size={14} /> Copy</button>
        <button data-edit className="btn" onClick={() => nav(`/procurement/delivery-challan?po=${encodeURIComponent(g.po)}`)}><Icon name="truck" size={14} /> Create DC</button>
        {isAdmin() && g.out > 0 && <button className="btn" onClick={() => nav(`/procurement/payment-progress?tab=vendor&open=${encodeURIComponent(g.po)}`)}><Icon name="wallet" size={14} /> Record payment</button>}
        {g.invoice && <><button className="btn" onClick={() => openFile(g.invoice)}>View Invoice</button><button className="btn" onClick={() => downloadFile(g.invoice)}>Download Invoice</button></>}
        <button className="btn primary" onClick={() => printOrder(g, vendor)}><Icon name="download" size={14} /> Print / PDF</button>
        <button data-edit className="btn danger" onClick={() => removeOrder(g, onBack)}><Icon name="trash" size={14} /> Delete</button>
      </Toolbar>
      <div className="p-cards">
        <Card title="Order"><Info rows={[['PO Number', g.po], ['Company GSTIN', !fab && COMPANY.gst], ['PO Date', dmy(g.poDate)], [g.projects.length > 1 ? 'Projects' : 'Project', g.projects.join(', ')], ['Client', g.client], ['Delivery Date', dmy(g.deliveryDate || g.expDate)], ['Delivery Address', g.deliveryAddress || g.siteAddress], ['Site Engineer', [g.siteEngineer, g.siteMobile].filter(Boolean).join(' · ')], ['GST Rate', !fab && ([...new Set(g.totals.byRate.filter((r) => r.gst > 0.004).map((r) => `${r.rate}%`))].join(' + ') || '0% (no GST)')], ['Payment Method', g.paymentMethod], ['Material Request', g.mrRef && <button className="link" onClick={() => nav(`/procurement/material-requests?open=${g.mrRef}`)}>{g.mrRef}</button>]]} /></Card>
        <Card title={fab ? 'Fabricator / Subcontractor' : 'Supplier'}><Info rows={[[fab ? 'Fabricator' : 'Vendor', g.vendorName], ['Vendor ID', g.vid], ['Contact', vendor?.contact], ['Mobile', vendor?.mobile || g.fabMobile], ['Email', vendor?.email], ['Address', vendor?.address || g.fabAddress], ['GSTIN', vendor?.gst]]} /></Card>
        <Card title="Status"><Info rows={[['Delivery', `${g.delivery} · ${g.delPct}%`], ['Late by', g.overdueDays > 0 && `${g.overdueDays} day(s)`], ['Ordered / Received', `${qty(g.qty)} / ${qty(g.received)} ${g.unit}`], ['Payment', g.payment && `${g.payment} · ${g.payPct}%`], ['Paid', 'paid' in g && money(g.paid)], ['Outstanding', 'out' in g && money(g.out)], ['Payment overdue', g.payOverdueDays > 0 && `${g.payOverdueDays} day(s)`]]} /></Card>
      </div>
      <Table rows={g.items} list={one} empty="" heads={['#', fab ? 'Description of Work' : 'Material', 'Project', 'Specification', 'Description', '#Qty', 'Unit', '#Rate', '#Amount', '#Received', '#Pending', 'Exp. Delivery', 'Delivery']}
        foot={<tr><td colSpan={5}>Total · {g.items.length} item(s)</td><td className="num">{qty(g.qty)}</td><td>{g.unit}</td><td /><td className="num">{money(g.totals.sub)}</td><td className="num">{qty(g.received)}</td><td className="num">{qty(g.pending)}</td><td colSpan={2} /></tr>}>
        {g.items.map((i, n) => <tr key={i.id}><td>{n + 1}</td><td style={{ fontWeight: 600 }}>{i.material}</td><td>{i.project || '—'}</td><td>{i.spec || '—'}</td><td>{i.description || '—'}</td><td className="num">{qty(i.qty)}</td><td>{i.unit}</td><td className="num">{money(i.rate)}</td><td className="num">{money(i.amount)}</td><td className="num">{qty(i.received)}</td><td className="num">{qty(i.pending)}</td><td className="sub">{dmy(i.expDate)}</td><td><Pill text={i.delivery} /></td></tr>)}
      </Table>
      <div className="p-cards">
        <Card title="Terms & conditions"><p className="p-note">{g.terms || 'No terms recorded for this order.'}</p></Card>
        <Card title="Notes / remarks"><p className="p-note">{g.notes || 'No notes recorded for this order.'}</p><div style={{ height: 12 }} /><Info rows={[['Created', `${dmyt(g.createdAt)}${g.createdBy ? ` · ${g.createdBy}` : ''}`], ['Last updated', dmyt(g.updatedAt)], ['Line items', g.items.length]]} /></Card>
        <Card title="Order summary"><div className="p-sum">{totalRows(g.totals).map(([k, v], i, a) => <div key={k} className={i === a.length - 1 ? 't' : ''}><span>{k}</span><span>{v}</span></div>)}</div><p className="p-note" style={{ marginTop: 8 }}>{amountInWords(g.value)}</p></Card>
        <Card title="Invoice" right={<button data-edit className="link" onClick={() => upload('invoice')}>{g.invoice ? 'Replace' : 'Upload'}</button>}>{g.invoice ? <Info rows={[file(g.invoice, () => act(() => api.edit(url(po), g, { invoice: null }), 'Invoice removed'))]} /> : <p className="p-note">Not uploaded.</p>}</Card>
        <Card title="Attachments / Documents" right={<button data-edit className="link" onClick={() => upload()}>Upload</button>}>{files.length ? <Info rows={files.map((f) => file(f, () => act(() => api.edit(url(po), g, { attachments: files.filter((x) => x.id !== f.id) }), 'File removed')))} /> : <p className="p-note">No attachments.</p>}</Card>
      </div>
    </Scope>
  )
}

const STATES = [['', 'All POs'], ['open', 'Pending delivery'], 'Pending', 'Partial', 'Due today', 'Overdue', 'Completed']
// Created date first, then the order's own date.
const made = (g) => String(g.createdAt || g.poDate || '')
const SORTS = { new: ['Created: Newest first', (a, b) => made(b).localeCompare(made(a)) || b.po.localeCompare(a.po, undefined, { numeric: true })], old: ['Created: Oldest first', (a, b) => made(a).localeCompare(made(b))], po: ['Sort: PO No.', (a, b) => a.po.localeCompare(b.po, undefined, { numeric: true })], value: ['Highest value', (a, b) => b.value - a.value], due: ['Delivery date', (a, b) => (a.expDate || '9').localeCompare(b.expDate || '9')] }

export function ProcPurchaseOrders() {
  const admin = isAdmin()
  const [next, setNext] = useState('')
  const list = useApi('/procurement/orders', (r) => { setNext(r.next); return r.data }), all = list.data || []
  const projects = useApi('/procurement/projects').data
  const [open, setOpen, params] = useOpen()
  const [q, setQ] = useState(''), [state, setState] = useState(params.get('filter') === 'overdue' ? 'Overdue' : ''), [sort, setSort] = useState('po'), [menu, setMenu] = useState(false)
  const [pay, setPay] = useState(params.get('filter') === 'payment-overdue' ? 'late' : '')
  const [form, setForm] = useState(null)
  const mr = params.get('mr'), request = useApi(mr ? `/procurement/material-requests/${encodeURIComponent(mr)}` : null).data
  useEffect(() => { if (request && projects && !form) setForm({ mode: 'detailed', request }) }, [request, projects])
  useEffect(() => { if (!menu) return undefined; const h = (e) => { if (!e.target.closest('.p-menu > button')) setMenu(false) }; document.addEventListener('click', h); return () => document.removeEventListener('click', h) }, [menu])
  const nav = useNavigate()
  const makeDc = (po) => nav(`/procurement/delivery-challan?po=${encodeURIComponent(po)}`)
  const askDc = async (po) => { if (await confirmDialog({ title: `Purchase order ${po} saved`, message: 'Create a Delivery Challan for this PO now? Its vendor, project and materials will be filled in automatically.', confirmLabel: 'Create Delivery Challan', cancelLabel: 'Not now' })) makeDc(po) }
  const close = (r) => { const po = r?.data?.po, was = form; if (po && !was.order && was.mode === 'detailed') askDc(po); setForm(null); if (was.request || (po && !was.order)) setOpen(po && (was.request || open) ? po : '', { mr: '' }) }
  const drawer = form && (form.order || next) ? <OrderForm {...form} next={next} onClose={close} /> : null
  if (open) return <>{drawer && <Scope>{drawer}</Scope>}<OrderPage po={open} onBack={() => setOpen('')} onEdit={(g) => setForm({ mode: modeOf(g), order: g })} onCopy={(g) => setForm({ mode: modeOf(g), from: g })} /></>

  const rows = all.filter((g) => (!state || (state === 'open' ? g.delivery !== 'Completed' : g.delivery === state)) && (!pay || (pay === 'late' ? g.payOverdueDays > 0 : g.payment === pay)) && hit(q, g.po, g.vendorName, g.vid, g.projects, g.items.flatMap((i) => [i.material, i.spec]))).sort(SORTS[sort][1])
  const sum = (k) => rows.reduce((s, g) => s + g[k], 0)
  return (
    <Scope>
      {drawer}
      <Kpis items={[['Total POs', all.length, 'receipt'], ['Total PO Value', short(all.reduce((s, g) => s + g.value, 0)), 'money'], ['Overdue Deliveries', all.filter((g) => g.delivery === 'Overdue').length, 'alert']]} />
      <LostOrders orders={list.data} projects={projects} />
      <Toolbar title="Purchase Order & Material Tracking">
        <Search q={q} setQ={setQ} ph="Search PO, vendor, project, material…" />
        <Select value={state} onChange={setState} label="Delivery status" options={STATES} />
        {admin && <Select value={pay} onChange={setPay} label="Payment status" options={[['', 'All payments'], 'Unpaid', 'Partial', 'Paid', ['late', 'Payment overdue']]} />}
        <Select value={sort} onChange={setSort} label="Sort by" options={Object.entries(SORTS).map(([k, v]) => [k, v[0]])} />
        <span data-edit className="p-menu"><button className="btn primary" onClick={() => setMenu(!menu)}>+ New PO ▾</button>
          {menu && <div>{[['simple', 'Simple Form', 'Quick PO: project, material, invoice'], ['detailed', 'Detailed Form', 'Full PO: items, quantities, tax & terms'], ['fabricator', 'Fabricator Work Order', 'Labour work: fabrication, erection, painting']].map(([m, l, t]) => <button key={m} onClick={() => setForm({ mode: m })}>{l}<small>{t}</small></button>)}</div>}</span>
      </Toolbar>
      {(state || pay) && <Note>Showing {rows.length} of {all.length} purchase orders. <button className="link" onClick={() => { setState(''); setPay('') }}>Clear filter</button></Note>}
      <Note>One row per PO. Click a row to view full details, or Edit to change the whole PO.</Note>
      <Table list={list} rows={rows} empty={all.length ? 'No purchase orders match your search.' : 'No purchase orders yet. Add a PO to start tracking.'} heads={['PO Number', 'PO Date', 'Created', 'Vendor', 'Project', '#Items', '#Ordered', '#PO Value', '#Received', '#Pending', 'Exp. Delivery', 'Status', '']}
        foot={<tr><td colSpan={7}>Total ({rows.length} POs)</td><td className="num">{money(sum('value'))}</td><td colSpan={5} /></tr>}>
        {rows.map((g) => (
          <tr key={g.po} className="row-click" onClick={() => setOpen(g.po)}>
            <td className="id">{g.po}{g.poType === 'fabricator' && <div className="sub">Fabricator</div>}</td><td className="sub">{dmy(g.poDate)}</td><td className="sub">{dmy(g.createdAt)}</td><td style={{ fontWeight: 600 }}>{g.vendorName}</td><td>{g.projects.join(', ')}</td>
            <td className="num">{g.items.length}</td><td className="num">{qty(g.qty)} {g.unit}</td><td className="num">{money(g.value)}</td><td className="num">{qty(g.received)} {g.unit}</td><td className="num">{g.pending ? `${qty(g.pending)} ${g.unit}` : '—'}</td>
            <td className={g.overdueDays > 0 ? 'overdue' : 'sub'}>{dmy(g.expDate)}{g.overdueDays > 0 && ` (${g.overdueDays}d late)`}</td><td><Pill text={g.delivery} /></td>
            <td><Acts items={[['eye', () => setOpen(g.po)], ['pencil', () => setForm({ mode: modeOf(g), order: g })], ['doc', () => setForm({ mode: modeOf(g), from: g })], g.poType !== 'fabricator' && ['truck', () => makeDc(g.po), 'Create DC'], ['trash', () => removeOrder(g)]]} /></td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
