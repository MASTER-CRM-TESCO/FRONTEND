import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { useInbox } from '../lib/inbox.js'
import { ListState } from '../components/ListPage.jsx'

// type → icon + colour (mirrors the real Sales Coordinator Notifications)
const TYPE_META = {
  appointment: { icon: 'cal', color: '#4F46E5' },
  quotation: { icon: 'doc', color: '#F59E0B' },
  payment: { icon: 'money', color: '#DC2626' },
  lead: { icon: 'people', color: '#22C55E' },
  project: { icon: 'folder', color: '#64748B' },
}

export default function SalesNotifications() {
  const nav = useNavigate()
  const { items, unread, loading, error, reload, markAll, markOne } = useInbox('sales')
  return (
    <div className="sn">
      <div className="sn-head">
        <h2 className="sn-title"><Icon name="bell" size={22} /> Notifications{unread > 0 ? ` (${unread})` : ''}</h2>
        {unread > 0 && <button data-edit className="sn-markall" onClick={markAll}>Mark all as read</button>}
      </div>
      <div className="sn-list">
        {!items.length && <div className="card sn-empty"><ListState loading={loading} error={error} onRetry={reload} text="You're all caught up — no notifications." /></div>}
        {items.map((n) => {
          const meta = TYPE_META[n.type] || { icon: 'bell', color: '#64748B' }
          return (
            <div key={n.id} className="card sn-card" style={{ opacity: n.read ? 0.6 : 1, borderLeft: n.read ? '1px solid var(--line)' : `4px solid ${meta.color}`, cursor: n.link ? 'pointer' : undefined }} onClick={() => { markOne(n); if (n.link) nav(n.link) }}>
              <div className="sn-ic" style={{ background: meta.color + '22', color: meta.color }}><Icon name={meta.icon} size={20} color={meta.color} /></div>
              <div className="sn-body">
                <div className="sn-row">
                  <p className="sn-ntitle" style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</p>
                  <span className="sn-when" title={n.at}>{n.when}</span>
                </div>
                <p className="sn-msg">{n.message}</p>
                <div className="sn-at">{n.at}</div>
                {!n.read && <div data-edit className="sn-mark"><button onClick={(e) => { e.stopPropagation(); markOne(n) }}>Mark as read</button></div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
