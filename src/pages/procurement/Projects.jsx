// Projects: the list and one project's page with its orders, payments, budget and documents.
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { useApi } from '../../live/useLive.js'
import { short, dmy, dmyt, todayISO, num } from '../../lib/format.js'
import { openFile, downloadFile } from '../../lib/files.js'
import { ListState } from '../../components/ListPage.jsx'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, FormDrawer, Fields, Rows, Info, Card, useOpen, isAdmin, hit, money, qty } from './kit.jsx'
import { orderLink } from './Orders.jsx'
import { materialText, quantityText } from './Challans.jsx'
import ProjectForms from './ProjectForms.jsx'

const STATUS = ['Ongoing', 'On Hold', 'Completed', 'Cancelled']
const TYPES = ['PU Sheet Roofing', 'PUF Panel Roofing', 'Metal Sheet Roofing', 'Tensile Structure', 'Polycarbonate Structure', 'Structural Steel Fabrication', 'Wall Panel Cladding', 'Skylight / Roof Light', 'Other']
const HEADS = ['Structural Steel Materials', 'Roofing Materials', 'Bending', 'Fabrication Work', 'Civil Work', 'Roofing Installation', 'Painting Work', 'Labour Charges', 'Machinery & Equipment', 'Transport & Logistics', 'Site Expenses', 'Subcontractor Work', 'Miscellaneous']
const DEFAULT_TERMS = [['10% Advance with PO', 10], ['30% after Drawing Approval', 30], ['40% after Structure Work Complete', 40], ['20% after Completion', 20]].map(([term, percentage]) => ({ term, percentage }))
const link = (p) => `/procurement/projects/${p.id}`

const date = { type: 'date' }, full = { full: true }
const f = (k, label, more) => ({ k, label, ...more })
const FIELDS = [
  f('name', 'Project Name', { req: true, full: true, ph: 'Purchase orders are linked by this name' }), f('code', 'Project Code', { ph: 'e.g. TS-106' }), f('status', 'Status', { type: 'select', options: STATUS }), f('creationDate', 'Project Creation Date', date), f('client', 'Client Name'),
  f('projectLocation', 'Project Location', full), f('contactDetails', 'Contact Details'), f('mobileNumber', 'Mobile Number', { type: 'tel' }), f('altMobile', 'Alternate Mobile', { type: 'tel' }), f('emailWhatsapp', 'Email ID / WhatsApp'), f('billingName', 'Billing Name'), f('gstNumber', 'GST Number', { max: 15, upper: true }), f('siteAddress', 'Site Address', full), f('billingAddress', 'Billing Address', full),
  { head: 'Order' }, f('salespersonName', 'Salesperson Name'), f('dateOfOrder', 'Date of Order', date), f('proposalRefNo', 'Proposal Ref No.'), f('budget', 'Allocated Budget (₹)', { type: 'number' }),
  { head: 'Scope of work' }, f('typeOfProject', 'Type of Project', { list: TYPES, ph: 'Select or type' }), f('projectSize', 'Project Size / Area'),
]
const SCOPE = [f('design3D', '3D Design', { type: 'check', text: '3D submitted to client' }), f('design2D', '2D Design', { type: 'check', text: '2D submitted to client' }), f('transportationScope', 'Transportation – Client Scope'), f('scaffoldingScope', 'Scaffolding – Client Scope'), { head: 'Timeline' }, f('startDate', 'Start Date', date), f('tentativeCompletionDate', 'Tentative Completion Date', date), f('leadTimePromised', 'Lead Time Promised')]
const LAST = [f('materialDescription', 'Material Description', { type: 'textarea', rows: 2, full: true }), f('notes', 'Notes', { type: 'textarea', rows: 2, full: true })]
const SECTION = [f('name', 'Section'), f('length', 'Length (ft)', { type: 'number', fill: (x, r) => size(x, r.width) }), f('width', 'Width (ft)', { type: 'number', fill: (x, r) => size(r.length, x) }), f('area', 'Area (sq.ft)', { type: 'number' })]
const size = (l, w) => (num(l) && num(w) ? { area: Math.round(num(l) * num(w) * 100) / 100 } : {})
const days = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : -1)

function ProjectForm({ project, onClose }) {
  const admin = isAdmin(), all = [...FIELDS, ...SCOPE, ...LAST].filter((x) => x.k)
  const values = project ? { ...Object.fromEntries(all.map((x) => [x.k, x.type === 'check' ? !!project[x.k] : project[x.k] ?? ''])), sizeSections: project.sizeSections || [], ...(admin ? { quotedPrice: project.quotedPrice ?? '', paymentTerms: project.paymentTerms || [] } : {}) }
    : { status: 'Ongoing', creationDate: todayISO(), sizeSections: [], paymentTerms: DEFAULT_TERMS, quotedPrice: '' }
  return (
    <FormDrawer wide title={project ? 'Edit project' : 'Add project'} hint="Fields marked * are required." fields={FIELDS} values={values} submitLabel={project ? 'Save changes' : 'Add project'} done={project ? 'Project saved' : 'Project added'} onClose={onClose}
      onSave={(v) => (project ? api.patch(link(project), v) : api.post('/procurement/projects', v))}
      change={(k, x, old) => { const d = k === 'startDate' ? days(x, old.tentativeCompletionDate) : k === 'tentativeCompletionDate' ? days(old.startDate, x) : -1; return d >= 0 ? { leadTimePromised: `${d} days` } : {} }}>
      {(v, set) => {
        const sum = (v.paymentTerms || []).reduce((s, t) => s + num(t.percentage), 0), price = num(v.quotedPrice)
        const resize = (rows) => { set('sizeSections', rows); const a = rows.reduce((s, r) => s + num(r.area), 0); if (a) set('projectSize', `${qty(a)} sq.ft`) }
        return (
          <>
            <Rows title="Size sections" rows={v.sizeSections} cols={SECTION} blank={(r) => ({ name: `Section ${r.length + 1}` })} onChange={resize} min={0} add="+ Add section" />
            <Fields fields={SCOPE} vals={v} set={set} />
            {admin && <>
              <div className="p-sec full">Pricing and payment terms</div>
              <Fields fields={[f('quotedPrice', 'Quoted Price (₹)', { type: 'number' })]} vals={v} set={set} />
              <Rows title={`Payment terms · total ${+sum.toFixed(2)}%`} rows={v.paymentTerms || []} min={0} add="+ Add term" blank={() => ({ term: '', percentage: '' })} cols={[f('term', 'Term', full), f('percentage', 'Percentage', { type: 'number' })]} note={(t) => (price ? money(price * num(t.percentage) / 100) : '')}
                onChange={(x) => set('paymentTerms', x.map((t) => ({ ...t, value: price ? Math.round(price * num(t.percentage)) / 100 : 0 })))} />
            </>}
            <Fields fields={LAST} vals={v} set={set} />
          </>
        )
      }}
    </FormDrawer>
  )
}

/* ---- one project ---- */
const COLS = [['performa', 'Performa'], ['approved', 'Approved'], ['poValue', 'PO Value'], ['actual', 'Actual']]
function Budget({ p }) {
  const saved = JSON.stringify(p.budgetHeads || [])
  const [rows, setRows] = useState([]), [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false)
  useEffect(() => { if (!dirty) setRows(p.budgetHeads?.length ? p.budgetHeads : HEADS.map((head) => ({ head }))) }, [saved])
  const change = (x) => { setRows(x); setDirty(true) }
  const put = (i, k, v) => change(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r))), sum = (k) => rows.reduce((s, r) => s + num(r[k]), 0)
  const save = async () => { setBusy(true); if (await act(() => api.patch(link(p), { budgetHeads: rows }), 'Budget saved')) setDirty(false); setBusy(false) }
  const csv = () => exportCsv(`budget-${p.id}`, ['Budget Head', ...COLS.map((c) => c[1]), 'Balance', 'Remarks'], rows.map((r) => [r.head, ...COLS.map((c) => num(r[c[0]])), num(r.approved) - num(r.actual), r.remarks || '']))
  return (
    <>
      <Kpis items={[['Allocated Budget', money(p.budget), 'money'], ['Approved', money(sum('approved')), 'check'], ['Actual', money(sum('actual')), 'wallet'], ['Balance', money(sum('approved') - sum('actual')), 'chart', sum('approved') < sum('actual')]]} />
      <Toolbar title="Budget planning"><button className="btn" onClick={csv}><Icon name="download" size={14} /> Export</button><button className="btn" onClick={() => change([...rows, { head: '' }])}>+ Add head</button><button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save budget'}</button></Toolbar>
      <Table list={{}} rows={rows} empty="" heads={['Budget Head', ...COLS.map((c) => `#${c[1]} (₹)`), '#Balance', 'Remarks', '']} foot={<tr><td>Total</td>{COLS.map((c) => <td key={c[0]} className="num">{money(sum(c[0]))}</td>)}<td className="num">{money(sum('approved') - sum('actual'))}</td><td colSpan={2} /></tr>}>
        {rows.map((r, i) => (
          <tr key={i}>
            <td><input value={r.head || ''} onChange={(e) => put(i, 'head', e.target.value)} aria-label="Budget head" style={{ minWidth: 190 }} /></td>
            {COLS.map(([k, l]) => <td key={k} className="num"><input type="number" min="0" value={r[k] || ''} aria-label={`${r.head} ${l}`} onChange={(e) => put(i, k, e.target.value)} style={{ width: 118, textAlign: 'right' }} /></td>)}
            <td className={'num' + (num(r.approved) < num(r.actual) ? ' overdue' : '')}>{money(num(r.approved) - num(r.actual))}</td>
            <td><input value={r.remarks || ''} aria-label="Remarks" onChange={(e) => put(i, 'remarks', e.target.value)} /></td><td><Acts items={[['trash', () => change(rows.filter((_, j) => j !== i)), 'Remove']]} /></td>
          </tr>
        ))}
      </Table>
    </>
  )
}

const REQUEST = [
  f('designType', 'Requirement', { type: 'select', req: true, options: ['2D + 3D', '2D Drawing', '3D Render', 'BOQ', '2D Layout + 3D Model', '2D Layouts + BOQ'] }), f('projectType', 'Project Type', { type: 'select', options: ['PEB', 'Mangalore Tile Roofing', 'Glass Roofing', 'Other'] }),
  f('priority', 'Priority', { type: 'select', options: ['Urgent', 'High', 'Medium', 'Low'] }), f('dueDate', 'Due Date', date), f('notes', 'Description', { type: 'textarea', full: true }), f('attachments', 'Reference files', { type: 'files', full: true }),
]
function Design({ p, d }) {
  const [add, setAdd] = useState(false)
  const files = (list) => <Info rows={list.map((x, i) => [x.name, <span key={x.id || i}><button className="link" onClick={() => openFile(x)}>View</button><button className="link" onClick={() => downloadFile(x)}>Download</button></span>])} />
  return (
    <>
      {add && <FormDrawer title="New design request" hint={`Sent to the Design team for ${p.name}.`} fields={REQUEST} values={{ designType: '2D + 3D', projectType: 'PEB', priority: 'Medium', attachments: [] }} submitLabel="Send request" done={(r) => `${r.data.id} sent to the Design team`} onClose={() => setAdd(false)} onSave={(v) => api.post('/procurement/design-requests', { ...v, projectId: p.id })} />}
      <Card title="Design requests" right={<button className="btn primary sm" onClick={() => setAdd(true)}>+ New design request</button>}>
        {d.designs.length ? <div style={{ display: 'grid', gap: 10 }}>{d.designs.map((r) => {
          const done = ['Approved', 'Completed'].includes(r.status), out = done ? r.approvedFiles || [] : r.submittals.map((s) => s.file).filter(Boolean)
          return <div className="p-row" key={r.id}><div className="p-row-h"><span style={{ color: 'var(--p-fg)' }}>{r.id} · {r.designType}<div className="sub">{[r.priority, r.dueDate && `due ${dmy(r.dueDate)}`, r.assignedDesigner !== 'Unassigned' && r.assignedDesigner].filter(Boolean).join(' · ')}</div></span><Pill text={r.status} /></div>{r.notes && <p className="p-note">{r.notes}</p>}{out.length > 0 && <><div className="sub" style={{ marginTop: 8 }}>{done ? 'Approved files' : 'Submitted files'}</div>{files(out)}</>}</div>
        })}</div> : <p className="p-note">No design requests for this project yet.</p>}
      </Card>
      <ProjectForms project={p} forms={d.forms} kinds={['design']} />
    </>
  )
}

function Payments({ d }) {
  const nav = useNavigate(), c = d.client
  return (
    <>
      <Kpis items={[['Client Order Value', money(c?.totalOrderValue), 'receipt'], ['Received', money(c?.received), 'hand'], ['Paid to Vendors', money(d.vendorPayments.reduce((s, p) => s + num(p.amount), 0)), 'wallet'], ['Due to Vendors', money(d.orders.reduce((s, g) => s + g.out, 0)), 'money']]} />
      <div className="p-cards">
        <Card title="Received from client" right={<button className="link" onClick={() => nav(`/procurement/payment-progress?open=${c?.id || ''}`)}>{c ? 'Open client order' : 'Add client order'}</button>}>{c?.payments.length ? <Info rows={c.payments.map((p) => [`${dmy(p.date)} · ${[p.method, p.refNo].filter(Boolean).join(' · ')}`, money(p.amount)])} /> : <p className="p-note">No receipts recorded.</p>}</Card>
        <Card title="Paid to vendors" right={<button className="link" onClick={() => nav('/procurement/payment-progress?tab=vendor')}>All vendor payments</button>}>{d.vendorPayments.length ? <Info rows={d.vendorPayments.map((p) => [`${dmy(p.date)} · ${p.po} · ${p.vendorName}`, money(p.amount)])} /> : <p className="p-note">No payments recorded.</p>}</Card>
      </div>
    </>
  )
}

const DETAILS = [...FIELDS, ...SCOPE, ...LAST].filter((x) => x.k && !['name', 'status'].includes(x.k))
const text = (x, v) => (x.type === 'date' ? v && dmy(v) : x.type === 'number' ? num(v) > 0 && money(v) : x.type === 'check' ? (v ? 'Yes' : 'No') : v)
function ProjectPage({ id, onBack }) {
  const nav = useNavigate(), one = useApi(`/procurement/projects/${id}`), d = one.data, admin = isAdmin()
  const [tab, setTab] = useOpen('tab'), [edit, setEdit] = useState(false)
  const back = <button className="btn" onClick={onBack}>‹ Back</button>
  if (!d) return <Scope><Toolbar title={id}>{back}</Toolbar><div className="tbl"><ListState loading={one.loading} error={one.error} onRetry={one.reload} text="Project not found." /></div></Scope>
  const p = d.project, value = d.orders.reduce((s, g) => s + g.value, 0)
  const TABS = [['overview', 'Overview', 'build'], ['orders', `Purchase Orders (${d.orders.length})`, 'receipt'], admin && ['payments', 'Payments', 'wallet'], ['budget', 'Budget', 'money'], ['challans', `Delivery Challans (${d.challans.length})`, 'truck'], admin && ['forms', 'Proposal & Handover', 'doc'], ['design', 'Design', 'ruler'], ['history', 'History', 'clock']].filter(Boolean)
  const on = TABS.some((t) => t[0] === tab) ? tab : 'overview'
  return (
    <Scope>
      {edit && <ProjectForm project={p} onClose={() => setEdit(false)} />}
      <Toolbar title={p.name} chip={<Pill text={p.status} />}>{back}<button className="btn primary" onClick={() => setEdit(true)}><Icon name="pencil" size={14} /> Edit project</button></Toolbar>
      <div className="ptabs">{TABS.map(([k, l, ic]) => <button key={k} className={`ptab ${on === k ? 'active' : ''}`} onClick={() => setTab(k)}><Icon name={ic} size={15} /> {l}</button>)}</div>
      {on === 'overview' && <>
        <Kpis items={[['Allocated Budget', money(p.budget), 'money'], ['Purchase Value', money(value), 'receipt'], ...(admin ? [['Quoted Price', money(p.quotedPrice), 'hand'], ['Due to Vendors', money(d.orders.reduce((s, g) => s + g.out, 0)), 'wallet']] : [['Purchase Orders', d.orders.length, 'cart']])]} />
        <div className="p-cards">
          <Card title="Project details"><Info rows={[['Project ID', p.id], ...DETAILS.map((x) => [x.label, text(x, p[x.k])]), ['Handover', p.handoverRef && <button className="link" onClick={() => nav(`/procurement/sales-handovers?open=${p.handoverRef}`)}>{p.handoverRef}</button>]]} /></Card>
          {p.sizeSections?.length > 0 && <Card title="Size sections"><Info rows={p.sizeSections.map((s) => [s.name, `${qty(s.length)} × ${qty(s.width)} ft = ${qty(s.area)} sq.ft`])} /></Card>}
          {p.paymentTerms?.length > 0 && <Card title="Payment terms"><Info rows={p.paymentTerms.map((t) => [t.term, `${t.percentage}%${p.quotedPrice ? ` · ${money(p.quotedPrice * t.percentage / 100)}` : ''}`])} /></Card>}
        </div>
      </>}
      {on === 'orders' && <Table list={one} rows={d.orders} empty="No purchase orders for this project yet." heads={['PO Number', 'PO Date', 'Vendor', '#Items', '#PO Value', 'Exp. Delivery', 'Delivery', ...(admin ? ['#Paid', '#Outstanding', 'Payment'] : [])]} foot={<tr><td colSpan={4}>Total</td><td className="num">{money(value)}</td><td colSpan={admin ? 5 : 2} /></tr>}>
        {d.orders.map((g) => <tr key={g.po} className="row-click" onClick={() => nav(orderLink(g.po))}><td className="id">{g.po}</td><td className="sub">{dmy(g.poDate)}</td><td style={{ fontWeight: 600 }}>{g.vendorName}</td><td className="num">{g.items.length}</td><td className="num">{money(g.value)}</td><td className="sub">{dmy(g.expDate)}</td><td><Pill text={g.delivery} /></td>{admin && <><td className="num">{money(g.paid)}</td><td className="num">{g.out ? money(g.out) : '—'}</td><td><Pill text={g.payment} /></td></>}</tr>)}
      </Table>}
      {on === 'payments' && <Payments d={d} />}
      {on === 'budget' && <Budget key={p.id} p={p} />}
      {on === 'challans' && <Table list={one} rows={d.challans} empty="No delivery challans for this project yet." heads={['DC Number', 'DC Date', 'PO', 'Material', '#Quantity', 'Vehicle No.', 'Status']}>{d.challans.map((c) => <tr key={c.id} className="row-click" onClick={() => nav(`/procurement/delivery-challan?open=${c.id}`)}><td className="id">{c.id}</td><td className="sub">{dmy(c.date)}</td><td className="id">{c.po || '—'}</td><td>{materialText(c)}</td><td className="num">{quantityText(c)}</td><td>{c.vehicleNo || '—'}</td><td><Pill text={c.status} /></td></tr>)}</Table>}
      {on === 'forms' && <ProjectForms project={p} forms={d.forms} kinds={['proposal', 'handover']} />}
      {on === 'design' && <Design p={p} d={d} />}
      {on === 'history' && <Card title="History">{(p.history || []).length ? [...p.history].reverse().map((h, i) => <div key={i} className="p-info"><div><span>{dmyt(h.at)} · {h.by}</span><b>{h.action === 'created' ? h.note || 'Project created' : h.changes.map((c) => `${c.field}: ${c.from || '—'} → ${c.to || '—'}`).join('\n')}</b></div></div>) : <p className="p-note">No changes recorded.</p>}</Card>}
    </Scope>
  )
}

export function ProcProjects() {
  const admin = isAdmin(), list = useApi('/procurement/projects'), all = list.data || []
  const [open, setOpen] = useOpen()
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [form, setForm] = useState(null)
  if (open) return <ProjectPage key={open} id={open} onBack={() => setOpen('', { tab: '' })} />
  const rows = all.filter((p) => (!status || p.status === status) && hit(q, p.id, p.code, p.name, p.client, p.projectLocation)), sum = (k) => all.reduce((s, p) => s + num(p[k]), 0)
  const remove = async (p) => { if (await confirmDialog({ title: `Delete ${p.name}?`, message: `${p.id} will be removed permanently.`, confirmLabel: 'Delete', danger: true })) act(() => api.del(link(p)), 'Project deleted') }
  return (
    <Scope>
      {form && <ProjectForm project={form.project} onClose={() => setForm(null)} />}
      <Kpis items={[['Total Projects', all.length, 'build'], ['Total Budget', short(sum('budget')), 'money'], admin ? ['Total Order Value', short(sum('quotedPrice')), 'receipt'] : ['Purchase Value', short(sum('poValue')), 'receipt']]} />
      <Toolbar title="Projects"><Search q={q} setQ={setQ} ph="Search projects…" /><Select value={status} onChange={setStatus} label="Status" options={[['', 'All statuses'], ...STATUS]} />{admin && <button className="btn primary" onClick={() => setForm({})}>+ Add project</button>}</Toolbar>
      <Table list={list} rows={rows} empty={all.length ? 'No projects match your search.' : 'No projects yet.'} heads={['Project', 'Code', 'Client', '#Budget', '#POs', 'Created', 'Status', '']}>
        {rows.map((p) => (
          <tr key={p.id} className="row-click" onClick={() => setOpen(p.id)}>
            <td style={{ fontWeight: 600 }}>{p.name}</td><td className="id">{p.code || p.id}</td><td>{p.client || '—'}</td><td className="num">{money(p.budget)}</td><td className="num">{p.poCount}</td>
            <td className="sub">{dmy(p.creationDate || p.createdAt)}</td><td><Pill text={p.status} /></td><td><Acts items={[['eye', () => setOpen(p.id)], ['pencil', () => setForm({ project: p })], admin && ['trash', () => remove(p)]]} /></td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
