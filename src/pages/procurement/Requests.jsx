// Material requests from Execution, and handovers from Sales.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog, formDialog } from '../../lib/dialog.jsx'
import { useApi, refreshLive } from '../../live/useLive.js'
import { toast } from '../../lib/toast.jsx'
import { short, dmy, dmyt } from '../../lib/format.js'
import { materialDetails, MaterialExtra, HandoverBody, Block, Log } from '../../lists/execution.jsx'
import { Scope, Toolbar, Kpis, Search, Select, Table, Acts, Pill, Drawer, Info, useOpen, isAdmin, hit, money, Note } from './kit.jsx'
import { openFile, downloadFile } from '../../lib/files.js'
import { viewOnly } from '../../lib/viewing.js'
import { orderLink } from './Orders.jsx'

const STAGES = ['Ordered', 'Processing', 'Dispatched', 'In Transit', 'Reached Site']
const PERCENT = { 'Pending Approval': 10, Approved: 30, 'PO Created': 40, Ordered: 50, Processing: 60, Dispatched: 70, 'In Transit': 80, 'Reached Site': 100, Rejected: 0 }
const mUrl = (m, x) => `/procurement/material-requests/${m.ref}/${x}`
const approve = (m) => act(() => api.post(mUrl(m, 'decision'), { decision: 'Approved' }), `${m.ref} approved`)
const reject = (m) => formDialog({
  title: `Reject ${m.ref}`, submitLabel: 'Reject requirement', danger: true, message: `Tell the Execution Head why ${m.material} can't be procured. This reason is required and will be sent to them.`, fields: [{ k: 'rejectReason', label: 'Reason', type: 'textarea', required: true, wide: true, placeholder: 'e.g. Not available, suggest an alternative spec' }],
  onSubmit: async (v) => { await api.post(mUrl(m, 'decision'), { decision: 'Rejected', ...v }); refreshLive(); toast('Request rejected') },
})
const setStage = (m, stage) => act(() => api.post(mUrl(m, 'stage'), { stage }), `${m.ref}: ${stage}`)

export function ProcMaterialRequests() {
  const nav = useNavigate(), list = useApi('/procurement/material-requests'), all = list.data || []
  const [open, setOpen] = useOpen()
  const [q, setQ] = useState(''), [status, setStatus] = useState('')
  const cur = all.find((m) => m.ref === open), pending = all.filter((m) => m.status === 'Pending Approval').length
  const rows = all.filter((m) => (!status || m.status === status) && hit(q, m.ref, m.projectName, m.category, m.material, m.spec, m.poRef, m.requestedBy))
  const create = (m) => nav(`/procurement/purchase-orders?mr=${encodeURIComponent(m.ref)}`)
  const stage = (m) => <Select value={m.deliveryStage || ''} onChange={(s) => s && setStage(m, s)} label="Delivery stage" options={[['', 'Update stage…'], ...STAGES.map((s) => [s, `${s} (${PERCENT[s]}%)`])]} />
  const decide = (m) => (viewOnly() ? null : m.status === 'Pending Approval' ? <><button className="btn primary sm" onClick={() => approve(m)}><Icon name="check" size={13} color="#fff" /> Approve</button><button className="iact danger" title="Reject" aria-label="Reject" onClick={() => reject(m)}><Icon name="x" size={13} /></button></>
    : m.status === 'Approved' ? <button className="btn primary sm" onClick={() => create(m)}><Icon name="plus" size={13} color="#fff" /> Create PO</button> : m.status === 'PO Created' ? stage(m) : null)
  return (
    <Scope>
      {cur && (
        <Drawer title={cur.material} hint={`${cur.ref} · ${cur.projectName || ''}`} onClose={() => setOpen('')}
          foot={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={() => setOpen('')}>Close</button>{['Pending Approval', 'Approved'].includes(cur.status) && <button data-edit className="btn danger" onClick={() => reject(cur)}>Reject</button>}{cur.status === 'Pending Approval' && <button data-edit className="btn primary" onClick={() => approve(cur)}>Approve</button>}{cur.status === 'Approved' && <button data-edit className="btn primary" onClick={() => create(cur)}>Create PO</button>}</div>}>
          <Info rows={materialDetails(cur).map(([k, v]) => [k, v?.tag ? <Pill text={v.tag} /> : k === 'Purchase Order' ? <button className="link" onClick={() => nav(orderLink(v))}>{v}</button> : v])} />
          {cur.status === 'PO Created' && <div data-edit className="fld" style={{ marginTop: 16 }}><span>Update delivery stage</span>{stage(cur)}</div>}
          <MaterialExtra m={cur} />
        </Drawer>
      )}
      <Toolbar title="Material Requests" chip={pending > 0 ? <span className="pill p-warn" style={{ marginLeft: 8 }}>{pending} pending</span> : null}>
        <Search q={q} setQ={setQ} ph="Search material requests…" />
        <Select value={status} onChange={setStatus} label="Status" options={[['', 'All requests'], 'Pending Approval', 'Approved', 'PO Created', 'Rejected']} />
      </Toolbar>
      <Note>Requirements raised by the Execution Head. Approve or reject each one; once approved, create a Purchase Order from it. The Execution Head is notified of every decision.</Note>
      <Table list={list} rows={rows} empty={all.length ? 'No material requests match your search.' : 'No material requests yet. They appear here when the Execution Head approves one.'} heads={['Ref', 'Project', 'Category', 'Material', '#Qty', 'BOQ', 'Needed by', 'Requested', 'Status', 'PO', '']}>
        {rows.map((m) => (
          <tr key={m.ref} className="row-click" onClick={() => setOpen(m.ref)}>
            <td className="id">{m.ref}</td><td>{m.projectName || '—'}{m.handoverRef && <div className="sub">{m.handoverRef}</div>}</td><td><Pill text={m.category || '—'} k="p-mute" /></td><td>{m.material}{[m.spec, m.notes].filter(Boolean).map((x) => <div className="sub" key={x}>{x}</div>)}{m.status === 'Rejected' && m.rejectReason && <div className="sub overdue">Rejected: {m.rejectReason}</div>}</td><td className="num">{m.qty ? `${m.qty} ${m.unit || ''}` : '—'}</td>
            <td className="sub" onClick={(e) => e.stopPropagation()}>{m.boq?.length ? m.boq.map((f) => <div key={f.id || f.name}><button className="link" title={`View ${f.name}`} onClick={() => openFile(f)}>View</button><button className="link" title={`Download ${f.name}`} onClick={() => downloadFile(f)}>Download</button></div>) : '—'}</td><td className="sub">{dmy(m.neededBy)}</td><td className="sub">{dmy(m.requestedDate || m.createdAt)}<div>{m.requestedBy || ''}</div></td>
            <td><Pill text={m.deliveryStage || m.status} /><div className="sub">{PERCENT[m.deliveryStage || m.status] ?? 0}%</div></td>
            <td className="id">{m.poRef ? <button className="link" onClick={(e) => { e.stopPropagation(); nav(orderLink(m.poRef)) }}>{m.poRef}</button> : '—'}</td>
            <td onClick={(e) => e.stopPropagation()}><span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>{decide(m)}<Acts items={[['eye', () => setOpen(m.ref)]]} /></span></td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}

const LABEL = { pending: 'Pending Approval', accepted: 'Accepted · Added to Projects', rejected: 'Rejected' }
const stateOf = (h) => h.procStatus || 'pending'
const cap = (s) => s[0].toUpperCase() + s.slice(1)
export function ProcSalesHandovers() {
  const nav = useNavigate(), admin = isAdmin(), list = useApi('/procurement/handovers'), all = list.data || []
  const [open, setOpen] = useOpen()
  const [q, setQ] = useState(''), [state, setState] = useState('')
  // The list leaves out the files and the activity of a handover; they are read when it is opened.
  const full = useApi(open ? `/procurement/handovers/${encodeURIComponent(open)}` : null).data
  const row = all.find((h) => h.ref === open), cur = row && { ...row, ...full }, waiting = cur && stateOf(cur) === 'pending'
  const rows = all.filter((h) => (!state || stateOf(h) === state) && hit(q, h.ref, h.projectName, h.clientName, h.location, h.salespersonName))
  const accept = async (h) => {
    if (!(await confirmDialog({ title: `Accept ${h.ref}?`, message: 'A procurement project and its client order are created from this handover, and Sales is told.', confirmLabel: 'Accept' }))) return
    const r = await act(() => api.post(`/procurement/handovers/${h.ref}/accept`), 'Handover accepted')
    if (r) nav(`/procurement/projects?open=${r.projectId}`)
  }
  const refuse = (h) => formDialog({
    title: `Reject ${h.ref}`, submitLabel: 'Reject handover', danger: true, fields: [{ k: 'reason', label: 'Rejection reason', type: 'textarea', required: true, wide: true, placeholder: 'Why is this handover being rejected? This is sent back to Sales.' }],
    onSubmit: async (v) => { await api.post(`/procurement/handovers/${h.ref}/reject`, v); refreshLive(); toast('Handover returned to Sales') },
  })
  return (
    <Scope>
      {cur && (
        <Drawer title={cur.projectName || cur.clientName} hint={`${cur.ref} · ${cur.clientName || ''} · ${money(cur.value)}`} onClose={() => setOpen('')}
          foot={<div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={() => setOpen('')}>Close</button>{waiting && admin && <><button className="btn danger" onClick={() => refuse(cur)}>Reject</button><button className="btn primary" onClick={() => accept(cur)}>Accept & create project</button></>}{cur.procProjectId && <button className="btn primary" onClick={() => nav(`/procurement/projects?open=${cur.procProjectId}`)}>Open project</button>}</div>}>
          <Info rows={[['Procurement', <Pill text={cap(stateOf(cur))} />], ['Reviewed by', cur.procReviewedBy && `${cur.procReviewedBy} · ${dmyt(cur.procReviewedAt)}`], ['Rejection reason', cur.procRejectReason], ['Execution', <Pill text={cur.status} />]]} />
          {waiting && !admin && <p className="p-note" style={{ marginTop: 10 }}>An Accounts Manager accepts or rejects handovers.</p>}
          <HandoverBody h={cur} />
          {cur.procHistory?.length > 0 && <Block title="Procurement history"><Log items={[...cur.procHistory].reverse().map((x) => ({ title: x.status, text: x.note, by: x.by, at: x.at }))} /></Block>}
        </Drawer>
      )}
      <Kpis items={[['Total Handovers', all.length, 'hand'], ['Pending Approval', all.filter((h) => stateOf(h) === 'pending').length, 'clock'], ['Accepted', all.filter((h) => stateOf(h) === 'accepted').length, 'checkcircle'], ['Total Project Value', short(all.reduce((s, h) => s + (h.value || 0), 0)), 'money']]} />
      <Toolbar title="Sales Handovers"><Search q={q} setQ={setQ} ph="Search handover, project, client…" /><Select value={state} onChange={setState} label="Status" options={[['', 'All'], ...Object.entries(LABEL)]} /></Toolbar>
      <Note>Project handovers submitted by the Sales team, for reference and purchase planning. The original records stay with Sales and Execution.</Note>
      <Table list={list} rows={rows} empty={all.length ? 'No handovers match your search.' : 'No sales handovers yet. They appear here when Sales confirms an order.'} heads={['Handover ID', 'Submitted', 'Project', 'Client', 'Type', '#Project Value', '#Docs', 'Status', 'Procurement', '']}>
        {rows.map((h) => (
          <tr key={h.ref} className="row-click" onClick={() => setOpen(h.ref)}>
            <td className="id">{h.ref}</td><td className="sub">{dmy(h.createdAt)}</td><td style={{ fontWeight: 600 }}>{h.projectName || '—'}</td><td>{h.clientName || '—'}</td><td><Pill text={h.details?.type || h.projectType || '—'} k="p-mute" /></td>
            <td className="num">{h.value ? money(h.value) : '—'}</td><td className="num">{h.attachmentCount ?? (h.attachments || []).length}</td><td><Pill text={h.status || 'Submitted'} /></td><td><Pill text={LABEL[stateOf(h)]} k={{ accepted: 'p-ok', rejected: 'p-bad' }[stateOf(h)]} /></td>
            <td onClick={(e) => e.stopPropagation()}>{stateOf(h) === 'pending' && admin ? <button className="btn primary sm" onClick={() => setOpen(h.ref)}>Review</button> : <Acts items={[['eye', () => setOpen(h.ref)]]} />}</td>
          </tr>
        ))}
      </Table>
    </Scope>
  )
}
