// Projects: the list and one project's page with its orders, payments, budget and documents.
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { toast } from '../../lib/toast.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { viewOnly } from '../../lib/viewing.js'
import { useApi } from '../../live/useLive.js'
import { short, dmy, dmyt, todayISO, num } from '../../lib/format.js'
import { openFile, downloadFile } from '../../lib/files.js'
import { ListState } from '../../components/ListPage.jsx'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, FormDrawer, Fields, Rows, Info, Card, Note, useOpen, isAdmin, hit, money, qty, METHODS } from './kit.jsx'
import { orderLink, LostOrders } from './Orders.jsx'
import { materialText, quantityText } from './Challans.jsx'
import ProjectForms from './ProjectForms.jsx'

const STATUS = ['Ongoing', 'On Hold', 'Completed', 'Cancelled']
const TYPES = ['PU Sheet Roofing', 'PUF Panel Roofing', 'Metal Sheet Roofing', 'Tensile Structure', 'Polycarbonate Structure', 'Structural Steel Fabrication', 'Wall Panel Cladding', 'Skylight / Roof Light', 'Other']
const HEADS = ['Structural Steel Materials', 'Roofing Materials', 'Bending', 'Fabrication Work', 'Civil Work', 'Roofing Installation', 'Painting Work', 'Labour Charges', 'Machinery & Equipment', 'Transport & Logistics', 'Site Expenses', 'Subcontractor Work', 'Miscellaneous']
const DEFAULT_TERMS = [['10% Advance with PO', 10], ['30% after Drawing Approval', 30], ['40% after Structure Work Complete', 40], ['20% after Completion', 20]].map(([term, percentage]) => ({ term, percentage }))
const link = (p) => `/procurement/projects/${p.id}`

const date = { type: 'date' }, full = { full: true }
const f = (k, label, more) => ({ k, label, ...more })
const area = { type: 'textarea', rows: 2, full: true }
const DETAIL = [
  { head: '1. Client & Project Details' }, f('name', 'Project Name', { req: true, full: true, ph: 'Link key for purchase orders' }), f('code', 'Project Code', { ph: 'e.g. PRJ-SITE-01' }), f('status', 'Status', { type: 'select', options: STATUS }), f('creationDate', 'Project Creation Date', { ...date, help: 'Set automatically on save if left blank.' }), f('leadRef', 'Lead ID / Reference', { ph: 'e.g. LD-0001' }), f('client', 'Client Name'),
  f('projectLocation', 'Project Location'), f('contactDetails', 'Contact Details (Phone/Email)'), f('mobileNumber', 'Mobile Number', { type: 'tel' }), f('altMobile', 'Alternate Mobile', { type: 'tel' }), f('emailWhatsapp', 'Email ID / WhatsApp'), f('billingName', 'Billing Name'), f('gstNumber', 'GST Number', { max: 15, upper: true }), f('siteAddress', 'Site Address', area), f('billingAddress', 'Billing Address', { ...area, ph: 'If different from site address' }),
  f('salespersonName', 'Salesperson Name'), f('dateOfOrder', 'Date of Order', date), f('proposalRefNo', 'Proposal Ref No', { ph: 'e.g. TES/ENT/176-R1' }), f('budget', 'Allocated Budget (₹)', { type: 'number' }),
]
const SCOPE = [{ head: '2. Scope of Work' }, f('typeOfProject', 'Type of Project', { type: 'other', options: TYPES, ph: 'Select type', otherPh: 'Enter project type' }), f('projectSize', 'Project Size / Area (overall, optional)', { ph: 'e.g. 760 Sqft. (auto-filled from sections if blank)' }), f('materialDescription', 'Material Description', { ...area, ph: 'Materials / scope for this project' })]
const DESIGN = [f('design3D', '3D Design', { type: 'check', text: '3D Design' }), f('design2D', '2D Design', { type: 'check', text: '2D Design' }), f('transportationScope', 'Transportation (Client Scope)', { type: 'radio', options: ['Yes', 'No'] }), f('scaffoldingScope', 'Scaffolding (Client Scope)', { type: 'radio', options: ['Yes', 'No'] })]
const TIME = [{ head: '3. Timeline & Delivery Commitment' }, f('startDate', 'Tentative Start Date', date), f('tentativeCompletionDate', 'Tentative Completion Date', date), f('leadTimePromised', 'Lead Time Promised', { off: true, ph: 'Auto-calculated' })]
const NOTES = [{ head: '5. Notes' }, f('notes', 'Notes', full)]
const ALL = [...DETAIL, ...SCOPE, ...DESIGN, ...TIME, ...NOTES].filter((x) => x.k)
const SECTION = [f('name', 'Section / Area', { ph: 'e.g. Shed A / Roof' }), f('length', 'Length (ft)', { type: 'number', fill: (x, r) => size(x, r.width) }), f('width', 'Width (ft)', { type: 'number', fill: (x, r) => size(r.length, x) }), f('area', 'Area (sq.ft)', { type: 'number', off: true })]
const ATTACH = [f('poNumber', 'PO Number', { req: true, ph: 'PO-123', upper: true }), f('poDate', 'PO Date', date), f('poAmount', 'PO Amount (₹)', { type: 'number', ph: '0' }), f('file', 'Document', { type: 'file', accept: '.pdf,.jpg,.jpeg,.png,.xls,.xlsx', full: true })]
const size = (l, w) => ({ area: Math.round(num(l) * num(w) * 100) / 100 || '' })
const days = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : -1)
const sizeText = (rows) => { const a = rows.reduce((s, r) => s + num(r.area), 0); return a ? `${qty(a)} sq.ft` : '' }

function ProjectForm({ project, onClose }) {
  const admin = isAdmin()
  const values = project ? { ...Object.fromEntries(ALL.map((x) => [x.k, x.type === 'check' ? !!project[x.k] : project[x.k] ?? ''])), sizeSections: project.sizeSections || [], pos: [], ...(admin ? { quotedPrice: project.quotedPrice ?? '', paymentTerms: project.paymentTerms || [] } : {}) }
    : { status: 'Ongoing', transportationScope: 'Yes', scaffoldingScope: 'Yes', sizeSections: [], pos: [], paymentTerms: DEFAULT_TERMS, quotedPrice: '' }
  const save = async ({ pos, ...v }) => {
    if (v.paymentTerms) v.paymentTerms = v.paymentTerms.map((t) => ({ ...t, value: Math.round(num(v.quotedPrice) * num(t.percentage)) / 100 }))
    const rows = pos.filter((p) => p.poNumber || num(p.poAmount) > 0 || p.file)
    if (rows.some((p) => !String(p.poNumber || '').trim())) throw new Error('Enter a PO number for each attached PO (or remove that row).')
    const r = await (project ? api.edit(link(project), project, v) : api.post('/procurement/projects', v)), said = []
    // The project is saved first; a purchase order that cannot be added is reported, not hidden.
    for (const p of rows) { try { said.push((await api.post(`${link(r.data)}/attach-po`, p)).message) } catch (e) { said.push(`${p.poNumber}: ${e.message}`) } }
    return { ...r, said }
  }
  return (
    <FormDrawer wide title={project ? `Edit ${project.name}` : 'New Project File'} hint="Sales → Project Handover. Fields marked * are required. PO value, payments and outstanding are calculated from the purchase orders linked to this project." fields={DETAIL} values={values} submitLabel={project ? 'Save changes' : 'Add project'} done={(r) => [project ? 'Project saved' : 'Project added', ...r.said].join(' · ')} onClose={onClose}
      onSave={save}
      change={(k, x, old) => { if (!['startDate', 'tentativeCompletionDate'].includes(k)) return {}; const d = k === 'startDate' ? days(x, old.tentativeCompletionDate) : days(old.startDate, x); return { leadTimePromised: d >= 0 ? `${d} days` : '' } }}>
      {(v, set) => {
        const sum = (v.paymentTerms || []).reduce((s, t) => s + num(t.percentage), 0), price = num(v.quotedPrice), share = (t) => price * num(t.percentage) / 100
        const resize = (rows) => { set('sizeSections', rows); if (!v.projectSize || v.projectSize === sizeText(v.sizeSections)) set('projectSize', sizeText(rows)) }
        return (
          <>
            <Fields fields={SCOPE} vals={v} set={set} />
            <Rows title="Sections / Areas" rows={v.sizeSections} cols={SECTION} blank={() => ({ name: '', length: '', width: '', area: '' })} onChange={resize} min={0} add="+ Add section" empty="No sections yet. Add length × width for each area; the total is calculated for you." />
            {v.sizeSections.length > 0 && <div className="p-total full"><span>Total Area</span><span>{sizeText(v.sizeSections) || '0 sq.ft'}</span></div>}
            <Fields fields={DESIGN} vals={v} set={set} />
            <Fields fields={TIME} vals={v} set={set} />
            {admin && <>
              <div className="p-sec full">4. Pricing &amp; Payment Terms</div>
              <Fields fields={[f('quotedPrice', 'Quoted Price (₹)', { type: 'number', ph: 'Amount' })]} vals={v} set={set} />
              <Rows title="Payment Terms Schedule" rows={v.paymentTerms || []} min={0} add="+ Add milestone" blank={() => ({ term: '', percentage: '' })} cols={[f('term', 'Term / Milestone', { full: true, ph: 'Milestone' }), f('percentage', '%', { type: 'number' }), f('value', 'Value (₹)', { type: 'show', text: (t) => money(share(t)) })]}
                onChange={(x) => set('paymentTerms', x)} />
              <div className={`p-total full${sum && Math.abs(sum - 100) > 0.01 ? ' bad' : ''}`}><span>Total {+sum.toFixed(2)}%{sum && Math.abs(sum - 100) > 0.01 ? ' · Total payment percentage must be 100%.' : ''}</span><span>{money(price * sum / 100)}</span></div>
            </>}
            <Fields fields={NOTES} vals={v} set={set} />
            <div className="p-sec full">6. Purchase Orders</div>
            <p className="p-note full">Each PO is created as a real purchase order linked to this project. If the PO number already belongs to this project, the document is added to that order instead.</p>
            <Rows title="Attach Purchase Orders" rows={v.pos} min={0} add="+ Add PO" blank={() => ({ poNumber: '', poDate: '', poAmount: '', file: null })} cols={ATTACH} onChange={(x) => set('pos', x)} empty="No POs added. Click “Add PO” to attach one." />
          </>
        )
      }}
    </FormDrawer>
  )
}

/* ---- one project ---- */
const COLS = [['performa', 'Performa (₹)'], ['approved', 'Budget Approved (₹)'], ['poValue', 'PO / WO Value (₹)'], ['actual', 'Actual Cost (₹)']]
function Budget({ p }) {
  const saved = JSON.stringify(p.budgetHeads || [])
  const [rows, setRows] = useState([]), [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false)
  useEffect(() => { if (!dirty) setRows(p.budgetHeads?.length ? p.budgetHeads : HEADS.map((head) => ({ head }))) }, [saved])
  const change = (x) => { setRows(x); setDirty(true) }
  const put = (i, k, v) => change(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r))), sum = (k) => rows.reduce((s, r) => s + num(r[k]), 0)
  const save = async () => { setBusy(true); if (await act(() => api.edit(link(p), p, { budgetHeads: rows }), 'Budget saved')) setDirty(false); setBusy(false) }
  const [plan, setPlan] = useState(null), used = sum('approved') > 0 ? `${Math.round(sum('actual') / sum('approved') * 100)}%` : '—'
  const savePlan = async () => { if (await act(() => api.edit(link(p), p, { budget: num(plan) }), 'Allocated budget saved')) setPlan(null) }
  const csv = () => exportCsv(`budget-${p.id}`, ['Budget Head', ...COLS.map((c) => c[1]), 'Balance', 'Remarks'], rows.map((r) => [r.head, ...COLS.map((c) => num(r[c[0]])), num(r.approved) - num(r.actual), r.remarks || '']))
  return (
    <>
      <Kpis items={[['Allocated Budget', money(p.budget), 'money'], ['Total Approved', money(sum('approved')), 'check'], ['Total Actual Cost', money(sum('actual')), 'wallet'], ['Balance', money(sum('approved') - sum('actual')), 'chart', sum('approved') < sum('actual')], ['Budget Utilised', used, 'chart']]} />
      <Toolbar title="Project Budget Planning Sheet"><label className="p-check">Allocated Budget (₹) <input type="number" min="0" disabled={viewOnly()} value={plan ?? p.budget ?? ''} onChange={(e) => setPlan(e.target.value)} style={{ width: 150 }} /></label><button className="btn" data-edit disabled={plan === null || num(plan) < 0} onClick={savePlan}>Save allocated</button><button className="btn" onClick={csv}><Icon name="download" size={14} /> Export</button><button data-edit className="btn" onClick={() => change([...rows, { head: '' }])}>+ Add budget head</button><button data-edit className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save budget sheet'}</button></Toolbar>
      <Table list={{}} rows={rows} empty="" heads={['Sl. No', 'Description', ...COLS.map((c) => `#${c[1]}`), '#Balance', 'Remarks', '']} foot={<tr><td colSpan={2}>TOTAL PROJECT BUDGET</td>{COLS.map((c) => <td key={c[0]} className="num">{money(sum(c[0]))}</td>)}<td className="num">{money(sum('approved') - sum('actual'))}</td><td colSpan={2} /></tr>}>
        {rows.map((r, i) => (
          <tr key={i}>
            <td>{i + 1}</td><td><input disabled={viewOnly()} value={r.head || ''} placeholder="Description" onChange={(e) => put(i, 'head', e.target.value)} aria-label="Budget head" style={{ minWidth: 190 }} /></td>
            {COLS.map(([k, l]) => <td key={k} className="num"><input type="number" min="0" disabled={viewOnly()} value={r[k] || ''} aria-label={`${r.head} ${l}`} onChange={(e) => put(i, k, e.target.value)} style={{ width: 118, textAlign: 'right' }} /></td>)}
            <td className={'num' + (num(r.approved) < num(r.actual) ? ' overdue' : '')}>{money(num(r.approved) - num(r.actual))}</td>
            <td><input disabled={viewOnly()} value={r.remarks || ''} aria-label="Remarks" onChange={(e) => put(i, 'remarks', e.target.value)} /></td><td><Acts items={[['trash', () => change(rows.filter((_, j) => j !== i)), 'Remove']]} /></td>
          </tr>
        ))}
      </Table>
      <Note>Balance is Budget Approved minus Actual Cost; a negative balance means the head is over budget.</Note>
    </>
  )
}

const REQUEST = [
  f('projectType', 'Project Type', { type: 'select', options: ['PEB', 'Mangalore Tile Roofing', 'Glass Roofing', 'Other'] }), f('designType', 'Design Requirement', { type: 'select', req: true, options: ['2D + 3D', '2D Drawing', '3D Render', 'BOQ', '2D Layout + 3D Model', '2D Layouts + BOQ'] }),
  f('priority', 'Priority', { type: 'select', options: ['Urgent', 'High', 'Medium', 'Normal', 'Low'] }), f('dueDate', 'Required Completion Date', date), f('notes', 'Description / Requirements', { type: 'textarea', rows: 4, full: true, ph: 'Describe the design scope, deliverables and any specifications…' }), f('attachments', 'Supporting attachments', { type: 'files', full: true }),
]
function Design({ p, d }) {
  const [add, setAdd] = useState(false)
  const files = (list) => <Info rows={list.map((x, i) => [x.name, <span key={x.id || i}><button className="link" onClick={() => openFile(x)}>View</button><button className="link" onClick={() => downloadFile(x)}>Download</button></span>])} />
  return (
    <>
      {add && <FormDrawer title="Raise Design Request" hint={`For ${p.name}${p.code ? ` · ${p.code}` : ''}. This is sent to the Design team and tracked here.`} fields={REQUEST} values={{ designType: '2D + 3D', projectType: 'PEB', priority: 'Medium', attachments: [] }} submitLabel="Send Request" done={(r) => `${r.data.id} sent to the Design team`} onClose={() => setAdd(false)} onSave={(v) => api.post('/procurement/design-requests', { ...v, projectId: p.id })} />}
      <Card title="Design requests" right={<button data-edit className="btn primary sm" onClick={() => setAdd(true)}>+ Raise Design Request</button>}>
        {d.designs.length ? <div style={{ display: 'grid', gap: 10 }}>{d.designs.map((r) => {
          const done = ['Approved', 'Completed'].includes(r.status), out = done ? r.approvedFiles || [] : r.submittals.map((s) => s.file).filter(Boolean)
          return <div className="p-row" key={r.id}><div className="p-row-h"><span style={{ color: 'var(--p-fg)' }}>{r.id} · {r.designType}<div className="sub">{[`Designer: ${r.assignedDesigner || 'Unassigned'}`, r.dueDate && `Due ${dmy(r.dueDate)}`, r.priority].filter(Boolean).join(' · ')}</div></span><Pill text={r.status} /></div>{r.notes && <p className="p-note">{r.notes}</p>}{r.attachments?.length > 0 && <><div className="sub" style={{ marginTop: 8 }}>Attachments</div>{files(r.attachments)}</>}{r.feedback && !done && <p className="p-note"><b>{r.status === 'Rejected' ? 'Rejected' : 'Changes requested'}:</b> {r.feedback}</p>}{out.length > 0 && <><div className="sub" style={{ marginTop: 8 }}>{done ? 'Approved design files' : 'Submitted files'}</div>{files(out)}</>}</div>
        })}</div> : <p className="p-note">No design requests for this project yet. Raise one: it goes straight to the Design team and you can track it here.</p>}
      </Card>
      <ProjectForms project={p} forms={d.forms} kinds={['design']} />
    </>
  )
}

const CONDITIONS = ['Payment Pending', 'Ongoing', 'Completed']
const RECORD = [
  f('condition', 'Condition', { type: 'select', options: CONDITIONS }), f('totalOrderValue', 'Total Order Value (₹)', { type: 'number', req: true }), f('collectionSoFar', 'Collection so Far (₹)', { type: 'number' }), f('balance', 'Balance to Pay (₹)', { type: 'show', text: (v) => money(num(v.totalOrderValue) - num(v.collectionSoFar)) }),
  f('collectionAmount', 'Collection Amount (₹)', { type: 'number' }), f('collectionDate', 'Collection Date', date), f('collectionMethod', 'Payment Method', { type: 'select', options: [['', '— Select —'], ...METHODS] }),
  f('paymentTerms', 'Payment Terms', { full: true, ph: 'e.g. 50% advance, balance on delivery' }), f('update', 'Update', { ...area, ph: 'Latest status / remark' }),
]
function PaymentRecord({ p, record, onClose }) {
  const values = record ? { ...Object.fromEntries([...RECORD, f('notes')].map((x) => [x.k, record[x.k] ?? ''])), collectionSoFar: record.received || '', installments: record.payments.map((x, n) => ({ n, amount: x.amount, date: x.date })) } : { condition: 'Payment Pending', totalOrderValue: p.quotedPrice || '', installments: [] }
  const save = ({ balance, ...v }) => { const b = { ...v, project: p.name, clientName: record?.clientName || p.client || '' }; return record ? api.edit(`/procurement/client-payments/${record.id}`, record, b) : api.post('/procurement/client-payments', b) }
  // The installments add up to the collection.
  const pay = (x, set) => { set('installments', x); const t = x.reduce((s, r) => s + num(r.amount), 0); set('collectionSoFar', t || '') }
  return (
    <FormDrawer title={record ? 'Edit payment record' : 'Add payment record'} hint={`For ${p.name}. Track collection against the order value.`} fields={RECORD} values={values} submitLabel={record ? 'Save changes' : 'Add record'} done={record ? 'Payment record saved' : 'Payment record added'} onSave={save} onClose={onClose}>
      {(v, set) => <><Rows title="Payment Installments" rows={v.installments} min={0} add="+ Add payment" blank={() => ({ amount: '', date: '' })} cols={[f('amount', 'Amount (₹)', { type: 'number', ph: 'Amount' }), f('date', 'Date', date)]} onChange={(x) => pay(x, set)} /><Fields fields={[f('notes', 'Notes', full)]} vals={v} set={set} /></>}
    </FormDrawer>
  )
}
function Payments({ p, d }) {
  const nav = useNavigate(), c = d.client, got = c?.payments || [], [form, setForm] = useState(false)
  const cells = (x) => <><td className="num">{money(x.amount)}</td><td>{x.method || '—'}</td><td>{x.refNo || '—'}</td><td>{x.remarks || '—'}</td></>
  return (
    <>
      {form && <PaymentRecord p={p} record={c} onClose={() => setForm(false)} />}
      <Kpis items={[['Client Order Value', money(c?.totalOrderValue), 'receipt'], ['Received', money(c?.received), 'hand'], ['Outstanding', money(Math.max(c?.out || 0, 0)), 'clock'], ['Paid to Vendors', money(d.vendorPayments.reduce((s, x) => s + num(x.amount), 0)), 'wallet'], ['Due to Vendors', money(d.orders.reduce((s, g) => s + g.out, 0)), 'money']]} />
      <Toolbar title="Client Payment Histories">{c && <button className="btn" onClick={() => nav(`/procurement/payment-progress?open=${c.id}`)}>Open client order</button>}<button className="btn primary" onClick={() => setForm(true)}>{c ? 'Edit payment record' : '+ Add payment record'}</button></Toolbar>
      <Table list={{}} rows={got} empty="No client payments recorded for this project yet." heads={['Date', '#Amount', 'Method', 'Reference', 'Remarks']}>{got.map((x, i) => <tr key={i}><td className="sub">{dmy(x.date)}</td>{cells(x)}</tr>)}</Table>
      <Toolbar title="Vendor Payment"><button className="btn" onClick={() => nav('/procurement/payment-progress?tab=vendor')}>All vendor payments</button></Toolbar>
      <Table list={{}} rows={d.vendorPayments} empty="No payments recorded for this project's purchase orders yet." heads={['Date', 'PO', 'Vendor', '#Amount', 'Method', 'Reference', 'Remarks']}>{d.vendorPayments.map((x) => <tr key={x.id}><td className="sub">{dmy(x.date)}</td><td><button className="link" onClick={() => nav(orderLink(x.po))}>{x.po}</button></td><td>{x.vendorName}</td>{cells(x)}</tr>)}</Table>
    </>
  )
}

const text = (x, v) => (x.type === 'date' ? v && dmy(v) : x.type === 'number' ? num(v) > 0 && money(v) : x.type === 'check' ? (v ? 'Yes' : 'No') : v)
const show = (p, fields) => fields.filter((x) => x.k && !['name', 'status'].includes(x.k)).map((x) => [x.label, text(x, p[x.k]) || '—'])
const setStatus = (p, status) => act(() => api.edit(link(p), p, { status }), `${p.name}: ${status}`)
const FileLinks = ({ f: file }) => <span style={{ whiteSpace: 'nowrap' }}><button className="link" title={file.name} onClick={() => openFile(file)}>{file.name.length > 18 ? `${file.name.slice(0, 16)}…` : file.name}</button><button className="link" onClick={() => downloadFile(file)}>Download</button></span>
function ProjectPage({ id, onBack }) {
  const nav = useNavigate(), one = useApi(`/procurement/projects/${id}`), d = one.data, admin = isAdmin()
  const vendors = useApi('/procurement/vendors').data || []
  const [tab, setTab] = useOpen('tab'), [edit, setEdit] = useState(false)
  const back = <button className="btn" onClick={onBack}>‹ Back</button>
  if (!d) return <Scope><Toolbar title={id}>{back}</Toolbar><div className="tbl"><ListState loading={one.loading} error={one.error} onRetry={one.reload} text="Project not found." /></div></Scope>
  const p = d.project, value = d.orders.reduce((s, g) => s + g.value, 0), paid = d.orders.reduce((s, g) => s + num(g.paid), 0), due = d.orders.reduce((s, g) => s + num(g.out), 0)
  const TABS = [['overview', 'Overview', 'build'], ['orders', `Purchase Orders (${d.orders.length})`, 'receipt'], admin && ['payments', 'Payments', 'wallet'], ['budget', 'Budget', 'money'], ['challans', `Delivery Challans (${d.challans.length})`, 'truck'], admin && ['forms', 'Proposal & Handover', 'doc'], ['design', 'Design', 'ruler'], ['history', 'History', 'clock']].filter(Boolean)
  const on = TABS.some((t) => t[0] === tab) ? tab : 'overview'
  return (
    <Scope>
      {edit && <ProjectForm project={p} onClose={() => setEdit(false)} />}
      <Toolbar title={p.name} sub={[p.code, p.client].filter(Boolean).join(' · ') || p.id} chip={<Select edit value={p.status} onChange={(x) => setStatus(p, x)} label="Project status" options={STATUS} />}>{back}<button data-edit className="btn primary" onClick={() => setEdit(true)}><Icon name="pencil" size={14} /> Edit project</button></Toolbar>
      <div className="ptabs">{TABS.map(([k, l, ic]) => <button key={k} className={`ptab ${on === k ? 'active' : ''}`} onClick={() => setTab(k)}><Icon name={ic} size={15} /> {l}</button>)}</div>
      {on === 'overview' && <>
        <Kpis items={[['Allocated Budget', money(p.budget), 'money'], ['Total PO Value', money(value), 'receipt'], ...(admin ? [['Payments', money(paid), 'hand'], ['Outstanding', money(due), 'wallet']] : [['Purchase Orders', d.orders.length, 'cart']])]} />
        <div className="p-cards">
          <Card title="Client & Project Details"><Info rows={[['Project ID', p.id], ...show(p, DETAIL.filter((x) => x.k !== 'budget')), ['Handover', p.handoverRef && <button className="link" onClick={() => nav(`/procurement/sales-handovers?open=${p.handoverRef}`)}>{p.handoverRef}</button>]]} /></Card>
          <Card title="Scope of Work"><Info rows={[...show(p, [...SCOPE, ...DESIGN]), ...(p.sizeSections || []).map((s, i) => [s.name || `Section ${i + 1}`, `${qty(s.length)} ft × ${qty(s.width)} ft = ${qty(s.area)} sq.ft`]), ['Total area', sizeText(p.sizeSections || [])]]} /></Card>
          <Card title="Timeline & Delivery"><Info rows={[...show(p, TIME), ['Purchase Orders', d.orders.length], ['Notes', p.notes]]} /></Card>
          <Card title="Pricing & Payment Terms"><Info rows={[['Quoted Price', admin && (p.quotedPrice ? money(p.quotedPrice) : '—')], ['Allocated Budget', money(p.budget)], ['PO Value', money(value)], ['Payments', admin && money(paid)], ['Outstanding', admin && money(due)], ['Budget Utilization', p.budget > 0 ? `${Math.round(value / p.budget * 100)}%` : '—'], ['Remaining Budget', p.budget > 0 ? money(p.budget - value) : '—'], ...(p.paymentTerms || []).map((t) => [t.term || '—', `${t.percentage}%${p.quotedPrice ? ` · ${money(p.quotedPrice * t.percentage / 100)}` : ''}`])]} /></Card>
        </div>
      </>}
      {on === 'orders' && <Table list={one} rows={d.orders} empty="No purchase orders linked to this project yet." heads={['PO Number', 'PO Date', 'Vendor', '#Items', '#PO Value', 'Exp. Delivery', 'Delivery', ...(admin ? ['#Paid', '#Outstanding', 'Payment'] : []), 'Invoice', 'Documents']} foot={<tr><td colSpan={4}>Total</td><td className="num">{money(value)}</td><td colSpan={admin ? 7 : 4} /></tr>}>
        {d.orders.map((g) => <tr key={g.po} className="row-click" onClick={() => nav(orderLink(g.po))}><td className="id">{g.po}</td><td className="sub">{dmy(g.poDate)}</td><td style={{ fontWeight: 600 }}>{g.vendorName}</td><td className="num">{g.items.length}</td><td className="num">{money(g.value)}</td><td className="sub">{dmy(g.expDate)}</td><td><Pill text={g.delivery} /></td>{admin && <><td className="num">{money(g.paid)}</td><td className="num">{g.out ? money(g.out) : '—'}</td><td><Pill text={g.payment} /></td></>}<td onClick={(e) => e.stopPropagation()}>{g.invoice ? <FileLinks f={g.invoice} /> : '—'}</td><td onClick={(e) => e.stopPropagation()}>{g.attachments?.length ? g.attachments.map((x) => <div key={x.id}><FileLinks f={x} /></div>) : '—'}</td></tr>)}
      </Table>}
      {on === 'payments' && <Payments p={p} d={d} />}
      {on === 'budget' && <Budget key={p.id} p={p} />}
      {on === 'challans' && <Table list={one} rows={d.challans} empty="No delivery challans for this project yet. Create one under Delivery Challan." heads={['DC Number', 'DC Date', 'Vendor', 'PO', 'Material', '#Quantity', 'Vehicle No.', 'Status', 'Document']}>{d.challans.map((c) => <tr key={c.id} className="row-click" onClick={() => nav(`/procurement/delivery-challan?open=${c.id}`)}><td className="id">{c.id}</td><td className="sub">{dmy(c.date)}</td><td>{vendors.find((v) => v.vid === c.vid)?.name || '—'}</td><td className="id">{c.po || '—'}</td><td>{materialText(c)}</td><td className="num">{quantityText(c)}</td><td>{c.vehicleNo || '—'}</td><td><Pill text={c.status} /></td><td onClick={(e) => e.stopPropagation()}>{c.document ? <FileLinks f={c.document} /> : '—'}</td></tr>)}</Table>}
      {on === 'forms' && <ProjectForms project={p} forms={d.forms} kinds={['proposal', 'handover']} />}
      {on === 'design' && <Design p={p} d={d} />}
      {on === 'history' && <Card title="Change History">{(p.history || []).length ? [...p.history].reverse().map((h, i) => <div key={i} className="p-info"><div><span>{dmyt(h.at)} · {h.by}</span><b>{h.action === 'created' ? h.note || 'Project created' : h.changes.map((c) => `${c.field}: ${c.from || '—'} → ${c.to || '—'}`).join('\n')}</b></div></div>) : <p className="p-note">No changes recorded.</p>}</Card>}
    </Scope>
  )
}

const born = (p) => String(p.creationDate || p.createdAt || '')
const byCode = (a, b) => (a.code && b.code ? a.code.localeCompare(b.code, undefined, { numeric: true }) : (b.code ? 1 : 0) - (a.code ? 1 : 0)) || a.name.localeCompare(b.name)
const SORTS = { code: ['Sort: Code', byCode], new: ['Created: Newest first', (a, b) => born(b).localeCompare(born(a))], old: ['Created: Oldest first', (a, b) => born(a).localeCompare(born(b))] }

export function ProcProjects() {
  const admin = isAdmin(), list = useApi('/procurement/projects'), all = list.data || []
  const [open, setOpen] = useOpen()
  const [q, setQ] = useState(''), [status, setState] = useState(''), [sort, setSort] = useState('code'), [form, setForm] = useState(null)
  const orders = useApi(admin ? '/procurement/orders' : null).data, clients = useApi(admin ? '/procurement/client-payments' : null).data || []
  if (open) return <ProjectPage key={open} id={open} onBack={() => setOpen('', { tab: '' })} />
  const rows = all.filter((p) => (!status || p.status === status) && hit(q, p.id, p.code, p.name, p.client, p.projectLocation)).sort(SORTS[sort][1]), sum = (k) => all.reduce((s, p) => s + num(p[k]), 0)
  const fix = () => act(async () => { const r = await api.post('/procurement/orders-reconcile'); toast(r.data.fixed ? `Fixed ${r.data.fixed} order line(s): ${r.data.orders.join(', ')}` : `All ${r.data.scanned} order line(s) already match their project. Nothing to fix.`) })
  const remove = async (p) => { if (await confirmDialog({ title: `Delete ${p.name}?`, message: `${p.id} will be removed permanently.`, confirmLabel: 'Delete', danger: true })) act(() => api.del(link(p)), 'Project deleted') }
  return (
    <Scope>
      {form && <ProjectForm project={form.project} onClose={() => setForm(null)} />}
      <Kpis items={[['Total Projects', all.length, 'build'], ['Ongoing Projects', all.filter((p) => p.status === 'Ongoing').length, 'checkcircle'], ['Total Budget', short(sum('budget')), 'money'], ...(admin ? [['Total Order Value', short(clients.reduce((s, r) => s + r.totalOrderValue, 0)), 'receipt'], ['Outstanding', short(sum('out')), 'wallet']] : [['Purchase Value', short(sum('poValue')), 'receipt']])]} />
      <Toolbar title="Projects"><Search q={q} setQ={setQ} ph="Search projects…" /><Select value={status} onChange={setState} label="Status" options={[['', 'All statuses'], ...STATUS]} /><Select value={sort} onChange={setSort} label="Sort by" options={Object.entries(SORTS).map(([k, v]) => [k, v[0]])} />{admin && <button className="btn" title="Correct any PO line whose project doesn't match its order" onClick={fix}>Fix project mappings</button>}{admin && <button className="btn primary" onClick={() => setForm({})}>+ Add project</button>}</Toolbar>
      <LostOrders orders={orders} projects={list.data} />
      <Table list={list} rows={rows} empty={all.length ? 'No projects match your search.' : 'No projects yet. Add your first project to start tracking budget and purchase orders.'} heads={['Project', 'Code', 'Client', '#Budget', ...(admin ? ['#PO Value', '#Payments', '#Outstanding'] : ['#POs']), 'Created', 'Status', '']}>
        {rows.map((p) => (
          <tr key={p.id} className="row-click" onClick={() => setOpen(p.id)}>
            <td style={{ fontWeight: 600 }}>{p.name}<div className="sub">{p.id}</div></td><td className="id">{p.code || '—'}</td><td>{p.client || '—'}</td><td className="num">{money(p.budget)}</td>{admin ? <><td className="num">{money(p.poValue)}{p.poCount > 0 && <div className="sub">{p.poCount} PO{p.poCount > 1 ? 's' : ''}</div>}</td><td className="num">{money(p.paid)}</td><td className="num">{money(p.out)}</td></> : <td className="num">{p.poCount}</td>}
            <td className="sub">{dmy(p.creationDate || p.createdAt)}</td><td onClick={(e) => e.stopPropagation()}><Select edit value={p.status} onChange={(x) => setStatus(p, x)} label={`Status of ${p.name}`} options={STATUS} /></td><td><Acts items={[['eye', () => setOpen(p.id)], ['pencil', () => setForm({ project: p })], ['trash', () => remove(p)]]} /></td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
