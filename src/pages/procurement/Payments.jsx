// Payment progress: money received from clients and paid to vendors.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog, formDialog } from '../../lib/dialog.jsx'
import { useApi, refreshLive } from '../../live/useLive.js'
import { toast } from '../../lib/toast.jsx'
import { printPage, kv, tableHtml } from '../../lib/files.js'
import { dmy, dmyt, todayISO, num } from '../../lib/format.js'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Drawer, FormDrawer, Info, Card, useOpen, hit, money, amountInWords, METHODS, Note } from './kit.jsx'
import { company, right } from './orderPrint.js'
import { orderLink } from './Orders.jsx'

const PAY = [{ k: 'amount', label: 'Amount (₹)', type: 'amount', required: true, positive: true }, { k: 'date', label: 'Payment Date', type: 'date', required: true }, { k: 'method', label: 'Payment Method', type: 'select', options: [['', '— Select —'], ...METHODS] }, { k: 'refNo', label: 'Transaction / Ref No', placeholder: 'UTR / cheque / txn id' }, { k: 'remarks', label: 'Remarks', wide: true, placeholder: 'Any note for this payment' }]
const start = () => ({ amount: '', date: todayISO(), method: '' })
const send = async (call, text) => { await call; refreshLive(); toast(text) }

const addReceipt = (r) => formDialog({ title: `Receipt · ${r.project || r.clientName}`, submitLabel: 'Record receipt', fields: PAY, values: start(0), message: `Outstanding ${money(r.out)}`, onSubmit: (v) => send(api.post(`/procurement/client-payments/${r.id}/receipts`, { ...v, amount: num(v.amount) }), 'Receipt recorded') })
const dueField = { k: 'dueDate', label: 'Payment Due Date', type: 'date' }
const addPayment = (r) => formDialog({ title: `Payment · ${r.po}`, submitLabel: 'Record payment', fields: [...PAY, dueField], values: start(r.out), message: `${r.vendorName} · ${r.project} · outstanding ${money(r.out)}`, onSubmit: (v) => send(api.post('/procurement/vendor-payments', { ...v, amount: num(v.amount), po: r.po, project: r.split ? r.project : undefined }), 'Payment recorded') })
const editPayment = (r, p) => formDialog({ title: `Edit ${p.id}`, fields: [...PAY, dueField], values: { ...p, amount: String(p.amount) }, onSubmit: (v) => send(api.edit(`/procurement/vendor-payments/${p.id}`, p, { ...Object.fromEntries([...PAY, dueField].map((f) => [f.k, v[f.k] ?? ''])), amount: num(v.amount) }), 'Payment saved') })
// Paid on the order itself, before any payment entry.
const editPaid = (r) => formDialog({ title: `Paid amount · ${r.po}`, fields: [{ k: 'paid', label: 'Paid amount (₹)', type: 'amount', required: true }], values: { paid: String(r.paid) }, onSubmit: (v) => send(api.post(`/procurement/orders/${encodeURIComponent(r.po)}/paid`, { paid: num(v.paid) }), 'Paid amount updated') })
const count = (rows, status) => rows.filter((r) => r.status === status).length
const sure = (title, message) => confirmDialog({ title, message, confirmLabel: 'Delete', danger: true })

function printStatement(r) {
  printPage(`Client statement ${r.project || r.clientName}`, `${company}${kv([['Project', r.project], ['Client', r.clientName], ['Order Value', money(r.totalOrderValue)], ['Status', r.condition]])}<h2>Receipts</h2>${r.payments.length ? tableHtml(['#', 'Date', 'Method', 'Reference', 'Remarks', 'Amount'], r.payments.map((p, i) => [i + 1, dmy(p.date), p.method || '-', p.refNo || '-', p.remarks || '-', money(p.amount)])) : '<p>No receipts recorded.</p>'}${right([['Order Value', money(r.totalOrderValue)], ['Received', money(r.received)], ['Outstanding', money(r.out)]])}`)
}
function printReceipt(r, p) {
  const i = r.payments.findIndex((x) => x.id === p.id)
  // Everything paid up to and including this payment, by date.
  const upTo = r.payments.filter((x, j) => x.date < p.date || (x.date === p.date && j >= i)).reduce((s, x) => s + num(x.amount), 0)
  printPage(`Payment Receipt ${p.id}`, `${company}${kv([['Receipt No.', p.id], ['Payment Date', dmy(p.date)], ['Vendor', r.vendorName], ['Purchase Order', r.po], ['Project', r.project], ['Payment Method', p.method], ['Reference No.', p.refNo], ['Due Date', dmy(p.dueDate || r.dueDate)]])}
    ${right([['Amount Paid', money(p.amount)], ['PO Amount', money(r.value)], ['Paid to Date', money(upTo)], ['Balance', money(Math.max(r.value - upTo, 0))], ['Status', r.value - upTo <= 0.5 ? 'Paid' : 'Partial']])}
    <p><b>Amount in words:</b> ${amountInWords(p.amount)}</p><table style="margin-top:44px;border:0"><tr><td style="border:0">Received by</td><td style="border:0;text-align:right">Authorised by<br><br><br>For TESCO STRUCTURES LLP</td></tr></table>`)
}

function OrderValueForm({ row, onClose }) {
  const projects = useApi('/procurement/projects').data || []
  const fields = [{ k: 'project', label: 'Project', type: 'picker', full: true, ph: 'Link to a project', options: [['', 'No project'], ...projects.map((p) => [p.name, p.name])] }, { k: 'clientName', label: 'Client Name', full: true, ph: 'Customer / client' }, { k: 'totalOrderValue', label: 'Order Value (₹)', type: 'number', req: true }, { k: 'dueDate', label: 'Payment Due Date', type: 'date' }, { k: 'paymentTerms', label: 'Payment Terms', full: true, ph: 'e.g. 50% advance, balance on delivery' }, { k: 'notes', label: 'Notes', full: true, ph: 'Any note' }]
  return (
    <FormDrawer title={row ? 'Edit client order' : 'New client order'} hint="Record the client order, then collect receipts against it. Choose a project, or enter a client name for an order without one." fields={fields} values={row ? Object.fromEntries(fields.map((f) => [f.k, row[f.k] ?? ''])) : {}} submitLabel={row ? 'Save details' : 'Create order'} done="Client order saved" onClose={onClose}
      change={(k, x) => { const p = k === 'project' && projects.find((y) => y.name === x); return p ? { clientName: p.client || '', ...(p.quotedPrice ? { totalOrderValue: p.quotedPrice } : {}) } : {} }}
      onSave={(v) => (row ? api.edit(`/procurement/client-payments/${row.id}`, row, v) : api.post('/procurement/client-payments', v))} />
  )
}

function Clients({ q }) {
  const list = useApi('/procurement/client-payments'), all = list.data || []
  const [open, setOpen] = useOpen()
  const [form, setForm] = useState(null)
  const rows = all.filter((r) => hit(q, r.project, r.customerName, r.clientName, r.id)), sum = (k) => rows.reduce((s, r) => s + r[k], 0)
  const cur = all.find((r) => r.id === open)
  const remove = async (r) => { if (await sure(`Delete ${r.id}?`, `The client order of ${r.project || r.clientName} and its ${r.payments.length} receipt(s) will be removed permanently.`)) act(() => api.del(`/procurement/client-payments/${r.id}`), 'Client order deleted') }
  const removeReceipt = async (r, i) => { if (await sure('Delete receipt?', `${money(r.payments[i].amount)} of ${dmy(r.payments[i].date)} will be removed.`)) act(() => api.del(`/procurement/client-payments/${r.id}/receipts/${i}`), 'Receipt deleted') }
  return (
    <>
      {form && <OrderValueForm row={form.row} onClose={() => setForm(null)} />}
      {cur && !form && (
        <Drawer title={`Client Payments · ${cur.project || cur.clientName}`} hint={`${cur.id} · ${cur.clientName || ''} · Money received from the client for this project order.`} onClose={() => setOpen('')} foot={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={() => setOpen('')}>Close</button><button className="btn" onClick={() => setForm({ row: cur })}>Edit</button><button className="btn danger" onClick={() => remove(cur)}>Delete order</button><button className="btn" onClick={() => printStatement(cur)}>Print / PDF</button><button className="btn primary" onClick={() => addReceipt(cur)}>Record a receipt</button></div>}>
          <Info rows={[['Order Value', money(cur.totalOrderValue)], ['Received', `${money(cur.received)} · ${cur.paidPct}%`], [cur.out < 0 ? 'Over-received' : 'Outstanding', money(cur.out)], ['Condition', <Pill text={cur.condition} />], ['Due Date', cur.dueDate && `${dmy(cur.dueDate)}${cur.overdueDays > 0 ? ` · ${cur.overdueDays} day(s) overdue` : ''}`], ['Payment Terms', cur.paymentTerms], ['Collection Amount', cur.collectionAmount > 0 && `${money(cur.collectionAmount)}${cur.collectionDate ? ` · ${dmy(cur.collectionDate)}` : ''}${cur.collectionMethod ? ` · ${cur.collectionMethod}` : ''}`], ['Update', cur.update], ['Notes', cur.notes]]} />
          <div style={{ height: 18 }} />
          <Card title={`Payment History (${cur.payments.length})`}>
            {cur.payments.length ? cur.payments.map((p, i) => <div key={i} className="p-info"><div><span>{dmy(p.date)} · {[p.method, p.refNo, p.remarks].filter(Boolean).join(' · ') || '—'}</span><b>{money(p.amount)} <Acts items={[['trash', () => removeReceipt(cur, i), 'Delete receipt']]} /></b></div></div>) : <p className="p-note">No receipts recorded yet.</p>}
          </Card>
        </Drawer>
      )}
      <Kpis items={[['Total Order Value', money(sum('totalOrderValue'))], ['Total Received', money(sum('received'))], ['Outstanding', money(rows.reduce((s, r) => s + Math.max(r.out, 0), 0))], ['Fully Received', count(rows, 'Paid')], ['Partially Received', count(rows, 'Partial')], ['Not Received', count(rows, 'Unpaid')], ['Overdue', rows.filter((r) => r.overdueDays > 0).length]]} />
      <Note>Track payments received from clients for each project order. Open a row to record receipts and see history.</Note>
      <div style={{ textAlign: 'right' }}><button className="btn primary" onClick={() => setForm({})}>+ New client order</button></div>
      <Table list={list} rows={rows} empty={all.length ? 'No client orders match your search.' : 'No client orders yet. One is created with every new project, or add one here.'} heads={['Project', 'Client', '#Order Value', '#Paid %', '#Received', 'Last Payment', '#Outstanding', 'Status', '#Receipts', '']}
        foot={<tr><td colSpan={2}>Total</td><td className="num">{money(sum('totalOrderValue'))}</td><td /><td className="num">{money(sum('received'))}</td><td /><td className="num">{money(sum('out'))}</td><td colSpan={3} /></tr>}>
        {rows.map((r) => (
          <tr key={r.id} className="row-click" onClick={() => setOpen(r.id)}>
            <td style={{ fontWeight: 600 }}>{r.project || '—'}</td><td>{r.clientName || r.customerName || '—'}</td><td className="num">{money(r.totalOrderValue)}</td>
            <td className="num"><span className="bar pay"><i style={{ width: `${Math.min(r.paidPct, 100)}%` }} /></span>{r.paidPct}%</td>
            <td className="num">{money(r.received)}</td><td className="sub">{dmy(r.lastDate)}{r.overdueDays > 0 && ` · ${r.overdueDays}d overdue`}</td><td className={'num' + (r.overdueDays > 0 ? ' overdue' : '')}>{money(r.out)}{r.out < 0 && <div className="sub">over</div>}</td>
            <td><Pill text={r.status} /></td><td className="num">{r.payments.length}</td><td><Acts items={[['eye', () => setOpen(r.id)], ['wallet', () => addReceipt(r), 'Add receipt'], ['download', () => printStatement(r)], ['trash', () => remove(r)]]} /></td>
          </tr>
        ))}
      </Table>
    </>
  )
}

function Vendors({ q }) {
  const nav = useNavigate(), list = useApi('/procurement/vendor-payments'), all = list.data || []
  const [open, setOpen, params] = useOpen()
  const [status, setStatus] = useState(params.get('filter') === 'overdue' ? 'late' : '')
  const rows = all.filter((r) => (!status || (status === 'late' ? r.payOverdueDays > 0 : r.status === status)) && hit(q, r.po, r.vendorName, r.project)), sum = (k) => rows.reduce((s, r) => s + r[k], 0)
  const cur = all.find((r) => r.key === open || r.po === open)
  const remove = async (p) => { if (await sure(`Delete ${p.id}?`, `The payment of ${money(p.amount)} will be removed from ${p.po}.`)) act(() => api.del(`/procurement/vendor-payments/${p.id}`), 'Payment deleted') }
  return (
    <>
      {cur && (
        <Drawer title={`Vendor Payments · ${cur.po}`} hint={cur.split ? `${cur.vendorName} · ${cur.project}. This order is shared by several projects; each keeps its own paid, outstanding and payment history.` : `${cur.vendorName} · ${cur.project}`} onClose={() => setOpen('')} foot={<div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={() => setOpen('')}>Close</button><button className="btn" onClick={() => nav(orderLink(cur.po))}>Open order</button><button className="btn primary" onClick={() => addPayment(cur)}>+ Record payment</button></div>}>
          <Info rows={[[cur.split ? 'Value for this project' : 'PO Value', money(cur.value)], ['Paid', money(cur.paid)], ['Outstanding', money(cur.out)], ['Status', <Pill text={cur.status} />], ['Due Date', cur.dueDate && `${dmy(cur.dueDate)}${cur.payOverdueDays > 0 ? ` · ${cur.payOverdueDays} day(s) overdue` : ''}`]]} />
          <div style={{ height: 18 }} />
          {!cur.split && !cur.payments.length && cur.paid > 0 && <p className="p-note">This PO has {money(cur.paid)} recorded as paid directly on the order, with no payment entry below. <button className="link" onClick={() => editPaid(cur)}>Edit paid amount</button></p>}
          <Card title={`Payment History (${cur.payments.length})`}>
            {cur.payments.length ? cur.payments.map((p) => <div key={p.id} className="p-info"><div><span>{p.id} · {dmy(p.date)}<br />{[p.method, p.refNo, p.remarks].filter(Boolean).join(' · ')}{(p.events || []).slice(-1).map((e) => <small key="e"><br />{e.action} by {e.by}, {dmyt(e.at)}</small>)}</span><b>{money(p.amount)}<br /><Acts items={[['download', () => printReceipt(cur, p), 'Payment receipt'], ['pencil', () => editPayment(cur, p)], ['trash', () => remove(p)]]} /></b></div></div>) : <p className="p-note">No payments recorded yet.</p>}
          </Card>
        </Drawer>
      )}
      <Kpis items={[['Total PO Value', money(sum('value'))], ['Total Paid', money(sum('paid'))], ['Outstanding', money(sum('out'))], ['Fully Paid', count(rows, 'Paid')], ['Partially Paid', count(rows, 'Partial')], ['Unpaid', count(rows, 'Unpaid')], ['Overdue Payments', rows.filter((r) => r.payOverdueDays > 0).length]]} />
      <Note>Record and track payments made to vendors against each purchase order. Open a PO to add payments and print receipts.</Note>
      <div style={{ textAlign: 'right' }}><Select value={status} onChange={setStatus} label="Payment status" options={[['', 'All payments'], 'Unpaid', 'Partial', 'Paid', ['late', 'Overdue']]} /></div>
      <Table list={list} rows={rows} empty={all.length ? 'No orders match your search.' : 'No purchase orders yet. Raise a PO to record payments against it.'} heads={['PO Number', 'Vendor', 'Project', '#PO Value', '#Paid', '#Outstanding', 'Due Date', 'Status', 'Method', '#Payments', '']}
        foot={<tr><td colSpan={3}>Total</td><td className="num">{money(sum('value'))}</td><td className="num">{money(sum('paid'))}</td><td className="num">{money(sum('out'))}</td><td colSpan={5} /></tr>}>
        {rows.map((r) => (
          <tr key={r.key} className="row-click" onClick={() => setOpen(r.key)}>
            <td className="id">{r.po}{r.split && <div className="sub">split</div>}</td><td style={{ fontWeight: 600 }}>{r.vendorName}</td><td>{r.project}</td><td className="num">{money(r.value)}</td><td className="num">{money(r.paid)}</td><td className="num">{r.out ? money(r.out) : '—'}</td>
            <td className={r.payOverdueDays > 0 ? 'overdue' : 'sub'}>{dmy(r.dueDate)}{r.payOverdueDays > 0 && ` · ${r.payOverdueDays}d overdue`}</td><td><Pill text={r.status} /></td><td>{[...new Set(r.payments.map((p) => p.method).filter(Boolean))].join(', ') || '—'}</td><td className="num">{r.payments.length}</td><td><Acts items={[['eye', () => setOpen(r.key)], ['wallet', () => addPayment(r)]]} /></td>
          </tr>
        ))}
      </Table>
    </>
  )
}

const TABS = [['client', 'Client Payment', 'hand'], ['vendor', 'Vendor Payment', 'wallet']]
export function ProcPaymentProgress() {
  const [tab, setTab] = useOpen('tab')
  const [q, setQ] = useState('')
  const vendor = tab === 'vendor'
  return (
    <Scope>
      <Toolbar title="Payment Progress"><Search q={q} setQ={setQ} ph={vendor ? 'Search PO, vendor…' : 'Search project, client…'} /></Toolbar>
      <div className="ptabs">{TABS.map(([k, l, ic]) => <button key={k} className={`ptab ${(vendor ? 'vendor' : 'client') === k ? 'active' : ''}`} onClick={() => { setQ(''); setTab(k, { open: '', filter: '' }) }}><Icon name={ic} size={15} /> {l}</button>)}</div>
      {vendor ? <Vendors q={q} /> : <Clients q={q} />}
    </Scope>
  )
}
