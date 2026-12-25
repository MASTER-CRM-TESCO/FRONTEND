import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'
import { toast } from '../lib/toast.jsx'

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
const inr = (n) => '₹' + Number(String(n).replace(/[^\d.]/g, '') || 0).toLocaleString('en-IN')
// Map a backend quotation (awaiting approval) to the card shape this page renders.
const mapApproval = (q) => ({
  id: q.id, leadId: q.leadId || '—', type: 'quotation', title: q.description || `Quotation — ${q.client || ''}`,
  requester: { name: q.manager || '—', avatar: initials(q.manager || '—'), role: 'Sales Manager', team: '' },
  age: '', dateRaised: q.updatedAt ? new Date(q.updatedAt).toLocaleString('en-IN') : '',
  amount: inr(q.amount), priority: 'medium', status: String(q.approvalStatus || 'pending').toLowerCase(),
  current: inr(q.amount), next: inr(q.amount),
})

const TYPE_COLOR = { quotation: '#F59E0B', discount: '#4F46E5', payment: '#DC2626', lead: '#22C55E' }
const PRIORITY = { high: { bg: '#fee2e2', c: '#b91c1c' }, medium: { bg: '#fef3c7', c: '#d97706' }, low: { bg: '#f1f5f9', c: '#475569' } }
const STATUS = { pending: { bg: '#fef3c7', c: '#d97706' }, approved: { bg: '#dcfce7', c: '#15803d' }, rejected: { bg: '#fee2e2', c: '#b91c1c' } }

const DATA = [
  { id: 'AP-5012', leadId: 'LD-1771', type: 'quotation', title: 'Quotation — Hosur Marriage Hall', requester: { name: 'Praveenraja P', avatar: 'PR', role: 'Sales Manager', team: 'Team A' }, age: '2h ago', dateRaised: 'Dec 23, 2026, 9:10 AM', amount: '₹18,20,000', priority: 'high', status: 'pending', current: '₹19,40,000', next: '₹18,20,000' },
  { id: 'AP-5011', leadId: 'LD-1770', type: 'quotation', title: 'Quotation — Architect Siraj', requester: { name: 'Saravanan', avatar: 'SA', role: 'Sales Manager', team: 'Team B' }, age: '5h ago', dateRaised: 'Dec 23, 2026, 6:30 AM', amount: '₹9,50,000', priority: 'medium', status: 'pending', current: '₹10,10,000', next: '₹9,50,000' },
  { id: 'AP-5008', leadId: 'LD-1763', type: 'discount', title: 'Discount Approval — Jagdesh', requester: { name: 'Agsal A', avatar: 'AA', role: 'Sales Manager', team: 'Team A' }, age: '1d ago', dateRaised: 'Dec 22, 2026, 2:15 PM', amount: '₹4,30,000', priority: 'low', status: 'pending', current: '0%', next: '8%' },
  { id: 'AP-5004', leadId: 'LD-1760', type: 'quotation', title: 'Quotation — Nikhil Kumar', requester: { name: 'Mohamed Thariq', avatar: 'MT', role: 'Sales Manager', team: 'Team C' }, age: '2d ago', dateRaised: 'Dec 21, 2026, 11:40 AM', amount: '₹12,75,000', priority: 'medium', status: 'approved', current: '₹12,75,000', next: '₹12,75,000' },
  { id: 'AP-4998', leadId: 'LD-1611', type: 'quotation', title: 'Quotation — Rasha Karambaya', requester: { name: 'Madhan', avatar: 'MA', role: 'Sales Manager', team: 'Team B' }, age: '3d ago', dateRaised: 'Dec 20, 2026, 4:05 PM', amount: '₹6,40,000', priority: 'high', status: 'rejected', current: '₹7,10,000', next: '₹6,40,000' },
]

const TABS = ['All', 'Pending', 'Approved', 'Rejected', 'History']

export default function SalesApprovals() {
  const [tab, setTab] = useState('All')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const [rows, setRows] = useState(DATA)
  const [busy, setBusy] = useState(false)

  // Load real pending approvals from the backend; keep static sample if unreachable / not permitted.
  useEffect(() => {
    let active = true
    api.get('/sales/approvals')
      .then(r => { if (active && r && r.success && Array.isArray(r.data) && r.data.length) setRows(r.data.map(mapApproval)) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  async function decide(decision) {
    if (!sel) return
    setBusy(true)
    try {
      await api.post(`/sales/approvals/${encodeURIComponent(sel.id)}`, { decision })
      setRows(rs => rs.map(r => r.id === sel.id ? { ...r, status: decision.toLowerCase() } : r))
      toast(decision === 'Approved' ? 'Approved successfully' : 'Request rejected', decision === 'Approved' ? 'success' : 'info')
      setSel(null)
    } catch (e) { toast(`Could not ${decision.toLowerCase()}: ${e.message}`, 'error') }
    finally { setBusy(false) }
  }

  const pendingCount = rows.filter(r => r.status === 'pending').length
  const filtered = rows.filter(r => {
    if (tab === 'Pending') return r.status === 'pending'
    if (tab === 'Approved') return r.status === 'approved'
    if (tab === 'Rejected') return r.status === 'rejected'
    if (tab === 'History') return r.status !== 'pending'
    return true
  }).filter(r => !q || r.title.toLowerCase().includes(q.toLowerCase()) || r.leadId.toLowerCase().includes(q.toLowerCase()))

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
          <button className="ap-icon"><Icon name="download" size={18} /></button>
        </div>
      </div>

      <div className="ap-tablewrap">
        <table className="ap-table">
          <thead>
            <tr><th style={{ width: 36 }}><input type="checkbox" readOnly /></th><th>REQUEST DETAILS</th><th>AMOUNT</th><th>PRIORITY</th><th>STATUS</th></tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const p = PRIORITY[r.priority], s = STATUS[r.status]
              return (
                <tr key={r.id} className={'ap-row' + (sel?.id === r.id ? ' sel' : '')} onClick={() => setSel(r)}>
                  <td onClick={e => e.stopPropagation()}><input type="checkbox" readOnly /></td>
                  <td>
                    <div className="ap-reqtitle"><span className="ap-dot" style={{ background: TYPE_COLOR[r.type] }} />{r.title}</div>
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
              <div className="ap-sitem"><label>Requested by</label><div className="ap-reqinfo"><span className="ap-av lg">{sel.requester.avatar}</span><div><div className="ap-sval">{sel.requester.name}</div><div className="ap-ssub">{sel.requester.role} • {sel.requester.team}</div></div></div></div>
              <div className="ap-sitem"><label>Date raised</label><div className="ap-sval">{sel.dateRaised}</div></div>
              <div className="ap-sitem full"><label>Change requested</label><div className="ap-change"><span className="ap-strike">{sel.current}</span> <Icon name="chev" size={14} /> <strong>{sel.next}</strong></div></div>
              <div className="ap-sitem"><label>Amount</label><div className="ap-sval">{sel.amount}</div></div>
              <div className="ap-sitem"><label>Priority</label><div><span className="ap-chip" style={{ background: PRIORITY[sel.priority].bg, color: PRIORITY[sel.priority].c }}>{sel.priority}</span></div></div>
            </div>
            {sel.status === 'pending' && (
              <div className="ap-dacts">
                <button className="ap-reject" disabled={busy} onClick={() => decide('Rejected')}>Reject</button>
                <button className="ap-approve" disabled={busy} onClick={() => decide('Approved')}>{busy ? 'Saving…' : 'Approve'}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
