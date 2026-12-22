import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'

const SEED = [
  { kind: 'pending', title: 'Daily update pending for 1 site(s)', body: 'fghj', time: 'Today', unread: true },
  { kind: 'reassign', title: 'Project reassigned', body: 'PEB has been moved to another team member.', time: '17 Dec 2026, 11:36 am', unread: false },
  { kind: 'reassign', title: 'Project reassigned', body: 'PEB has been moved to another team member.', time: '02 Dec 2026, 04:51 pm', unread: true },
  { kind: 'task', title: 'New task assigned', body: 'SAMPLE — PEB', time: '21 Nov 2026, 12:19 pm', unread: false },
  { kind: 'assigned', title: 'Project assigned to you (PEB)', body: 'PEB has been assigned to you.', time: '21 Nov 2026, 12:18 pm', unread: false },
  { kind: 'material', title: 'Material ordered', body: 'fghj: peb', time: '19 Nov 2026, 06:07 pm', unread: false },
  { kind: 'task', title: 'New task assigned', body: 'ABOUT ROOFING — fghj', time: '18 Nov 2026, 06:11 pm', unread: false },
]
const DOT = { pending: '#ef4444', reassign: '#6366f1', task: '#2563eb', assigned: '#16a34a', material: '#f59e0b' }

export default function ExecutionAlerts() {
  const [items, setItems] = useState(SEED)
  const unread = items.filter(i => i.unread).length
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Notifications</div><div className="page-sub">{unread} unread</div></div>
        <div className="ph-actions"><button className="btn" onClick={() => { setItems(items.map(i => ({ ...i, unread: false }))); toast('All marked read', 'info') }}>Mark all read</button></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((n, i) => (
          <div key={i} onClick={() => setItems(items.map((x, k) => k === i ? { ...x, unread: false } : x))} style={{ cursor: 'pointer', border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px', background: n.unread ? (n.kind === 'pending' ? '#fef2f2' : 'var(--acc-soft)') : 'var(--card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                {n.unread && <span style={{ width: 8, height: 8, borderRadius: '50%', background: DOT[n.kind] || '#6366f1', marginTop: 6, flex: 'none' }} />}
                <div><div style={{ fontWeight: 700 }}>{n.title}</div><div className="page-sub" style={{ marginTop: 2 }}>{n.body}</div><div className="cell-sub" style={{ marginTop: 4 }}>{n.time}</div></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
