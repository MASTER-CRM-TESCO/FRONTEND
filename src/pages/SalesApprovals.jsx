import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { useApi } from '../live/useLive.js'
import { exportCsv } from '../lib/exportCsv.js'
import { inr, dmyt, timeAgo } from '../lib/format.js'
import { openFile, downloadFile } from '../lib/files.js'
import { decideQuotation } from '../lists/sales.jsx'
import { ListState } from '../components/ListPage.jsx'

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
// Map a quotation awaiting approval to the card shape this page renders.
const mapApproval = (q) => ({
  q, id: q.id, leadId: q.leadId || '—', title: q.description || `Quotation — ${q.client || ''}`,
  requester: { name: q.manager || q.createdBy || '—', avatar: initials(q.manager || q.createdBy || '—') },
  age: timeAgo(q.createdAt), dateRaised: dmyt(q.createdAt), amount: inr(q.amount),
  priority: String(q.priority || 'medium').toLowerCase(), status: String(q.approvalStatus || 'pending').toLowerCase(),
})

const PRIORITY = { high: { bg: '#fee2e2', c: '#b91c1c' }, medium: { bg: '#fef3c7', c: '#d97706' }, low: { bg: '#f1f5f9', c: '#475569' } }
const STATUS = { pending: { bg: '#fef3c7', c: '#d97706' }, approved: { bg: '#dcfce7', c: '#15803d' }, rejected: { bg: '#fee2e2', c: '#b91c1c' }, 'changes requested': { bg: '#fef3c7', c: '#b45309' } }
const TABS = ['All', 'Pending', 'Approved', 'Rejected', 'History']

export default function SalesApprovals() {
  const [tab, setTab] = useState('All')
  const [q, setQ] = useState('')
  const [selId, setSel] = useState(null)
  const [picked, setPicked] = useState([])
  const { data, loading, error, reload } = useApi('/sales/approvals')
  const rows = (data || []).map(mapApproval)
  const sel = rows.find(r => r.id === selId)
  const pick = (id) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])

  const pendingCount = rows.filter(r => r.status === 'pending').length
  const filtered = rows.filter(r => {
    if (tab === 'Pending') return r.status === 'pending'
    if (tab === 'Approved') return r.status === 'approved'
    if (tab === 'Rejected') return r.status === 'rejected'
    if (tab === 'History') return r.status !== 'pending'
    return true
  }).filter(r => !q || r.title.toLowerCase().includes(q.toLowerCase()) || r.leadId.toLowerCase().includes(q.toLowerCase()))

  const exportRows = () => {
    const list = picked.length ? filtered.filter(r => picked.includes(r.id)) : filtered
    exportCsv('quotation-approvals', ['Quotation', 'Lead ID', 'Title', 'Requested by', 'Raised', 'Amount', 'Priority', 'Status'], list.map(r => [r.id, r.leadId, r.title, r.requester.name, r.dateRaised, r.amount, r.priority, r.status]))
  }
  const allPicked = filtered.length > 0 && filtered.every(r => picked.includes(r.id))

  return (
    <div className="ap">
      <div className="ap-head">
        <h2 className="ap-pagetitle">Approvals</h2>
      </div>

      <div className="ap-bar">
        <div className="ap-tabs">
          {TABS.map(t => (
            <button key={t} className={'ap-tab' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>
              {t}{t === 'Pending' && <span className="ap-badge">{pendingCount}</span>}
            </button>
          ))}
        </div>
        <div className="ap-actions">
          <div className="ap-search"><Icon name="search" size={16} color="#94a3b8" /><input placeholder="Search requests..." value={q} onChange={e => setQ(e.target.value)} /></div>
          <button className="ap-icon" title={picked.length ? `Export ${picked.length} selected` : 'Export'} onClick={exportRows}><Icon name="download" size={18} /></button>
        </div>
      </div>

      <div className="ap-tablewrap">
        <table className="ap-table">
          <thead>
            <tr><th style={{ width: 36 }}><input type="checkbox" aria-label="Select all" checked={allPicked} onChange={() => setPicked(allPicked ? [] : filtered.map(r => r.id))} /></th><th>REQUEST DETAILS</th><th>AMOUNT</th><th>PRIORITY</th><th>STATUS</th></tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const p = PRIORITY[r.priority] || PRIORITY.medium, s = STATUS[r.status] || STATUS.pending
              return (
                <tr key={r.id} className={'ap-row' + (sel?.id === r.id ? ' sel' : '')} onClick={() => setSel(r.id)}>
                  <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${r.id}`} checked={picked.includes(r.id)} onChange={() => pick(r.id)} /></td>
                  <td>
                    <div className="ap-reqtitle"><span className="ap-dot" style={{ background: '#F59E0B' }} />{r.title}</div>
                    <div className="ap-reqmeta"><span className="ap-mono">{r.leadId}</span> • <span className="ap-av">{r.requester.avatar}</span> {r.requester.name} • {r.age}</div>
                  </td>
                  <td className="ap-amt">{r.amount}</td>
                  <td><span className="ap-chip" style={{ background: p.bg, color: p.c }}>{r.priority}</span></td>
                  <td><span className="ap-status" style={{ background: s.bg, color: s.c }}>{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!filtered.length && <ListState loading={loading} error={error} onRetry={reload} text={rows.length ? 'No requests match.' : 'No quotations are waiting for approval.'} />}
      </div>

      {sel && (
        <div className="ap-overlay" onClick={() => setSel(null)}>
          <div className="ap-drawer" onClick={e => e.stopPropagation()}>
            <div className="ap-dhead">
              <div><div className="ap-did">{sel.leadId}</div><h2 className="ap-dtitle">{sel.title}</h2></div>
              <button className="ap-icon" onClick={() => setSel(null)}><Icon name="x" size={20} /></button>
            </div>
            {sel.status === 'pending' && (
              <div className="ap-warn"><Icon name="alert" size={16} /> Approving this will update the quotation and move the lead forward.</div>
            )}
            <div className="ap-sgrid">
              <div className="ap-sitem"><label>Requested by</label><div className="ap-reqinfo"><span className="ap-av lg">{sel.requester.avatar}</span><div><div className="ap-sval">{sel.requester.name}</div></div></div></div>
              <div className="ap-sitem"><label>Date raised</label><div className="ap-sval">{sel.dateRaised}</div></div>
              <div className="ap-sitem full"><label>Request</label><div className="ap-sval">{[sel.q.quotationType || 'Quotation', sel.q.services || sel.q.project, sel.q.client].filter(Boolean).join(' · ')}</div></div>
              {sel.q.rejectionReason && <div className="ap-sitem full"><label>Reason</label><div className="ap-sval">{sel.q.rejectionReason}</div></div>}
              <div className="ap-sitem"><label>Amount</label><div className="ap-sval">{sel.amount}</div></div>
              <div className="ap-sitem"><label>Priority</label><div><span className="ap-chip" style={{ background: (PRIORITY[sel.priority] || PRIORITY.medium).bg, color: (PRIORITY[sel.priority] || PRIORITY.medium).c }}>{sel.priority}</span></div></div>
            </div>
            <div className="ap-sitem full" style={{ marginTop: 18 }}><label>Attachments</label>
              {[sel.q.file, ...(sel.q.attachments || [])].filter(Boolean).map((f) => (
                <div key={f.id} className="drawer-row"><span className="dr-k">{f.name}</span><span className="dr-v"><button className="link" onClick={() => openFile(f)}>Open</button> · <button className="link" onClick={() => downloadFile(f)}>Download</button></span></div>
              ))}
              {!sel.q.file && !sel.q.attachments?.length && <div className="ap-sval">{sel.q.fileName || 'No file was attached to this quotation.'}</div>}
            </div>
            <div className="ap-sitem full" style={{ marginTop: 18 }}><label>Approval chain</label>
              <div className="drawer-row"><span className="dr-k">{sel.requester.name} (requested)</span><span className="dr-v">{sel.dateRaised}</span></div>
              <div className="drawer-row"><span className="dr-k">{sel.q.reviewedBy || 'Sales Head'} ({sel.status})</span><span className="dr-v">{sel.q.reviewedAt ? dmyt(sel.q.reviewedAt) : 'Waiting for a decision'}</span></div>
            </div>
            {sel.status === 'pending' && (
              <div className="ap-dacts">
                <button className="ap-reject" onClick={() => decideQuotation(sel.q, 'Rejected', () => setSel(null))}>Reject</button>
                <button className="ap-reject" onClick={() => decideQuotation(sel.q, 'Changes Requested', () => setSel(null))}>Request changes</button>
                <button className="ap-approve" onClick={() => decideQuotation(sel.q, 'Approved', () => setSel(null))}>Approve</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
