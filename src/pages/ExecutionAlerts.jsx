import { useNavigate } from 'react-router-dom'
import { useInbox } from '../lib/inbox.js'
import { ListState } from '../components/ListPage.jsx'

const DOT = { pending: '#ef4444', reassigned: '#6366f1', task: '#2563eb', assigned: '#16a34a', material: '#f59e0b' }

export default function ExecutionAlerts() {
  const nav = useNavigate()
  const { items, unread, loading, error, reload, markAll, markOne } = useInbox('execution')
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Notifications</div><div className="page-sub">{unread ? `${unread} unread` : 'All caught up'}</div></div>
        {unread > 0 && <div className="ph-actions"><button data-edit className="btn" onClick={markAll}>Mark all read</button></div>}
      </div>
      {!items.length && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="No notifications yet." /></div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((n) => (
          <div key={n.id} onClick={() => { markOne(n); if (n.link) nav(n.link) }} style={{ cursor: 'pointer', border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px', background: n.read ? 'var(--card)' : n.type === 'pending' ? '#fef2f2' : 'var(--acc-soft)' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              {!n.read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: DOT[n.type] || '#6366f1', marginTop: 6, flex: 'none' }} />}
              <div><div style={{ fontWeight: 700 }}>{n.title}</div><div className="page-sub" style={{ marginTop: 2 }}>{n.message}</div><div className="cell-sub" style={{ marginTop: 4 }}>{n.at}</div></div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
