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
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Drawer, FormDrawer, Info, Card, useOpen, hit, money, amountInWords, METHODS } from './kit.jsx'
import { company, right } from './orderPrint.js'
import { orderLink } from './Orders.jsx'

const PAY = [{ k: 'amount', label: 'Amount (₹)', type: 'amount', required: true, positive: true }, { k: 'date', label: 'Payment Date', type: 'date', required: true }, { k: 'method', label: 'Payment Method', type: 'select', options: METHODS }, { k: 'refNo', label: 'Reference No.', placeholder: 'UTR / cheque number' }, { k: 'remarks', label: 'Remarks', wide: true }]
const start = (left) => ({ amount: left > 0 ? String(Math.round(left)) : '', date: todayISO(), method: 'Bank Transfer' })
const send = async (call, text) => { await call; refreshLive(); toast(text) }

const addReceipt = (r) => formDialog({ title: `Receipt · ${r.project || r.clientName}`, submitLabel: 'Add receipt', fields: PAY, values: start(0), message: `Outstanding ${money(r.out)}`, onSubmit: (v) => send(api.post(`/procurement/client-payments/${r.id}/receipts`, { ...v, amount: num(v.amount) }), 'Receipt recorded') })
const dueField = { k: 'dueDate', label: 'Next Due Date', type: 'date' }
const addPayment = (r) => formDialog({ title: `Payment · ${r.po}`, submitLabel: 'Record payment', fields: [...PAY, dueField], values: start(r.out), message: `${r.vendorName} · ${r.project} · outstanding ${money(r.out)}`, onSubmit: (v) => send(api.post('/procurement/vendor-payments', { ...v, amount: num(v.amount), po: r.po, project: r.split ? r.project : undefined }), 'Payment recorded') })
const editPayment = (r, p) => formDialog({ title: `Edit ${p.id}`, fields: [...PAY, dueField], values: { ...p, amount: String(p.amount) }, onSubmit: (v) => send(api.patch(`/procurement/vendor-payments/${p.id}`, { ...Object.fromEntries([...PAY, dueField].map((f) => [f.k, v[f.k] ?? ''])), amount: num(v.amount) }), 'Payment saved') })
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
  const fields = [{ k: 'project', label: 'Project', type: 'picker', full: true, ph: 'Search project…', options: [['', 'No project'], ...projects.map((p) => [p.name, p.name])] }, { k: 'clientName', label: 'Client Name', full: true }, { k: 'totalOrderValue', label: 'Order Value (₹)', type: 'number', req: true }, { k: 'dueDate', label: 'Payment Due Date', type: 'date' }, { k: 'paymentTerms', label: 'Payment Terms', full: true }, { k: 'notes', label: 'Notes', type: 'textarea', rows: 2, full: true }]
  return (
    <FormDrawer title={row ? 'Edit client order' : 'Add client order'} hint="Choose a project, or enter a client name for an order without one." fields={fields} values={row ? Object.fromEntries(fields.map((f) => [f.k, row[f.k] ?? ''])) : {}} submitLabel={row ? 'Save changes' : 'Add order'} done="Client order saved" onClose={onClose}
      change={(k, x) => { const p = k === 'project' && projects.find((y) => y.name === x); return p ? { clientName: p.client || '', ...(p.quotedPrice ? { totalOrderValue: p.quotedPrice } : {}) } : {} }}
      onSave={(v) => (row ? api.patch(`/procurement/client-payments/${row.id}`, v) : api.post('/procurement/client-payments', v))} />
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
        <Drawer title={cur.project || cur.clientName} hint={`${cur.id} · ${cur.clientName || ''}`} onClose={() => setOpen('')} foot={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={() => setOpen('')}>Close</button><button className="btn" onClick={() => setForm({ row: cur })}>Edit</button><button className="btn" onClick={() => printStatement(cur)}>Print / PDF</button><button className="btn primary" onClick={() => addReceipt(cur)}>+ Add receipt</button></div>}>
          <Info rows={[['Order Value', money(cur.totalOrderValue)], ['Received', `${money(cur.received)} · ${cur.paidPct}%`], ['Outstanding', money(cur.out)], ['Status', <Pill text={cur.condition} />], ['Due Date', cur.dueDate && `${dmy(cur.dueDate)}${cur.overdueDays > 0 ? ` · ${cur.overdueDays} day(s) overdue` : ''}`], ['Payment Terms', cur.paymentTerms], ['Notes', cur.notes]]} />
          <div style={{ height: 18 }} />
          <Card title={`Receipts (${cur.payments.length})`}>
            {cur.payments.length ? cur.payments.map((p, i) => <div key={i} className="p-info"><div><span>{dmy(p.date)} · {[p.method, p.refNo, p.remarks].filter(Boolean).join(' · ') || '—'}</span><b>{money(p.amount)} <Acts items={[['trash', () => removeReceipt(cur, i), 'Delete receipt']]} /></b></div></div>) : <p className="p-note">No receipts recorded yet.</p>}
          </Card>
        </Drawer>
      )}
      <Kpis items={[['Total Order Value', money(sum('totalOrderValue'))], ['Total Received', money(sum('received'))], ['Total Outstanding', money(sum('out'))]]} />
      <div style={{ textAlign: 'right' }}><button className="btn primary" onClick={() => setForm({})}>+ Add client order</button></div>
      <Table list={list} rows={rows} empty={all.length ? 'No client orders match your search.' : 'No client orders yet. One is created with every new project.'} heads={['Project', 'Client', '#Order Value', '#Paid %', '#Received', 'Last Payment', '#Outstanding', 'Status', '#Receipts', '']}
        foot={<tr><td colSpan={2}>Total</td><td className="num">{money(sum('totalOrderValue'))}</td><td /><td className="num">{money(sum('received'))}</td><td /><td className="num">{money(sum('out'))}</td><td colSpan={3} /></tr>}>
        {rows.map((r) => (
          <tr key={r.id} className="row-click" onClick={() => setOpen(r.id)}>
            <td style={{ fontWeight: 600 }}>{r.project || '—'}</td><td>{r.clientName || r.customerName || '—'}</td><td className="num">{money(r.totalOrderValue)}</td>
            <td className="num"><span className="bar pay"><i style={{ width: `${Math.min(r.paidPct, 100)}%` }} /></span>{r.paidPct}%</td>
            <td className="num">{money(r.received)}</td><td className="sub">{dmy(r.lastDate)}</td><td className={'num' + (r.overdueDays > 0 ? ' overdue' : '')}>{r.out ? money(r.out) : '—'}</td>
            <td><Pill text={r.condition} /></td><td className="num">{r.payments.length}</td><td><Acts items={[['eye', () => setOpen(r.id)], ['wallet', () => addReceipt(r), 'Add receipt'], ['download', () => printStatement(r)], ['trash', () => remove(r)]]} /></td>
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
        <Drawer title={cur.po} hint={`${cur.vendorName} · ${cur.project}`} onClose={() => setOpen('')} foot={<div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={() => setOpen('')}>Close</button><button className="btn" onClick={() => nav(orderLink(cur.po))}>Open order</button><button className="btn primary" onClick={() => addPayment(cur)}>+ Record payment</button></div>}>
          <Info rows={[[cur.split ? 'Value for this project' : 'PO Value', money(cur.value)], ['Paid', money(cur.paid)], ['Outstanding', money(cur.out)], ['Status', <Pill text={cur.status} />], ['Due Date', cur.dueDate && `${dmy(cur.dueDate)}${cur.payOverdueDays > 0 ? ` · ${cur.payOverdueDays} day(s) overdue` : ''}`]]} />
          <div style={{ height: 18 }} />
          <Card title={`Payments (${cur.payments.length})`}>
            {cur.payments.length ? cur.payments.map((p) => <div key={p.id} className="p-info"><div><span>{p.id} · {dmy(p.date)}<br />{[p.method, p.refNo, p.remarks].filter(Boolean).join(' · ')}{(p.events || []).slice(-1).map((e) => <small key="e"><br />{e.action} by {e.by}, {dmyt(e.at)}</small>)}</span><b>{money(p.amount)}<br /><Acts items={[['download', () => printReceipt(cur, p), 'Payment receipt'], ['pencil', () => editPayment(cur, p)], ['trash', () => remove(p)]]} /></b></div></div>) : <p className="p-note">No payments recorded yet.</p>}
          </Card>
        </Drawer>
      )}
      <Kpis items={[['Total PO Value', money(sum('value'))], ['Total Paid', money(sum('paid'))], ['Outstanding', money(sum('out'))]]} />
      <div style={{ textAlign: 'right' }}><Select value={status} onChange={setStatus} label="Payment status" options={[['', 'All payments'], 'Unpaid', 'Partial', 'Paid', ['late', 'Overdue']]} /></div>
      <Table list={list} rows={rows} empty={all.length ? 'No orders match your search.' : 'No purchase orders yet.'} heads={['PO Number', 'Vendor', 'Project', '#PO Value', '#Paid', '#Outstanding', 'Status', '']}
        foot={<tr><td colSpan={3}>Total</td><td className="num">{money(sum('value'))}</td><td className="num">{money(sum('paid'))}</td><td className="num">{money(sum('out'))}</td><td colSpan={2} /></tr>}>
        {rows.map((r) => (
          <tr key={r.key} className="row-click" onClick={() => setOpen(r.key)}>
            <td className="id">{r.po}</td><td style={{ fontWeight: 600 }}>{r.vendorName}</td><td>{r.project}</td><td className="num">{money(r.value)}</td><td className="num">{money(r.paid)}</td><td className="num">{r.out ? money(r.out) : '—'}</td>
            <td><Pill text={r.payOverdueDays > 0 ? 'Overdue' : r.status} /></td><td><Acts items={[['eye', () => setOpen(r.key)], ['wallet', () => addPayment(r)]]} /></td>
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
