import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'

// entityType → icon + colour (mirrors the real Sales Coordinator Notifications)
const TYPE_META = {
  appointment: { icon: 'cal', color: '#4F46E5' },
  quotation: { icon: 'doc', color: '#F59E0B' },
  payment: { icon: 'money', color: '#DC2626' },
  lead: { icon: 'people', color: '#22C55E' },
  project: { icon: 'folder', color: '#64748B' },
}

const INITIAL = [
  { id: 1, type: 'lead', title: 'New lead assigned', message: 'LD-1775 · SMI Industries assigned to Thariq', when: '2h ago', at: 'Dec 23, 2026, 9:10 AM', read: false },
  { id: 2, type: 'quotation', title: 'Quotation approved', message: 'Rasha Karambaya quotation approved by Sales Head', when: '5h ago', at: 'Dec 23, 2026, 6:30 AM', read: false },
  { id: 3, type: 'appointment', title: 'Appointment scheduled', message: 'Site visit with Hosur Marriage Hall on 23-Dec, 11:30 AM', when: '1d ago', at: 'Dec 22, 2026, 2:15 PM', read: false },
  { id: 4, type: 'payment', title: 'Payment received', message: '₹1.28 Lakhs collected from Rasha Karambaya', when: '2d ago', at: 'Dec 21, 2026, 11:40 AM', read: true },
  { id: 5, type: 'project', title: 'Order confirmed', message: 'SMI Industries order handed over to projects', when: '3d ago', at: 'Dec 20, 2026, 4:05 PM', read: true },
]

const timeAgo = (d) => {
  if (!d) return ''
  const diff = Date.now() - new Date(d).getTime()
  if (isNaN(diff)) return ''
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${Math.max(1, m)}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function SalesNotifications() {
  const [notifs, setNotifs] = useState(INITIAL)
  // Live notifications from the backend when reachable; otherwise static sample.
  useEffect(() => {
    let active = true
    api.get('/sales/notifications')
      .then((r) => { if (active && r && r.success && r.data.length) setNotifs(r.data.map((n) => ({ id: n._id, type: n.entityType || 'lead', title: n.title, message: n.message, when: timeAgo(n.eventAt || n.createdAt), at: new Date(n.eventAt || n.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }), read: !!n.isRead }))) })
      .catch(() => {})
    return () => { active = false }
  }, [])
  const unread = notifs.filter(n => !n.read).length
  const markAll = () => { setNotifs(prev => prev.map(n => ({ ...n, read: true }))); api.post('/sales/notifications/read-all').catch(() => {}) }
  const markOne = id => { setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n)); api.patch(`/sales/notifications/${id}/read`).catch(() => {}) }

  return (
    <div className="sn">
      <div className="sn-head">
        <h2 className="sn-title"><Icon name="bell" size={22} /> Notifications{unread > 0 ? ` (${unread})` : ''}</h2>
        {unread > 0 && <button className="sn-markall" onClick={markAll}>Mark all as read</button>}
      </div>

      <div className="sn-list">
        {notifs.length === 0 && <div className="card sn-empty">You're all caught up — no notifications.</div>}
        {notifs.map(n => {
          const meta = TYPE_META[n.type] || { icon: 'bell', color: '#64748B' }
          return (
            <div key={n.id} className="card sn-card" style={{ opacity: n.read ? 0.6 : 1, borderLeft: n.read ? '1px solid var(--line)' : `4px solid ${meta.color}` }}>
              <div className="sn-ic" style={{ background: meta.color + '22', color: meta.color }}><Icon name={meta.icon} size={20} color={meta.color} /></div>
              <div className="sn-body">
                <div className="sn-row">
                  <p className="sn-ntitle" style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</p>
                  <span className="sn-when" title={n.at}>{n.when}</span>
                </div>
                <p className="sn-msg">{n.message}</p>
                <div className="sn-at">{n.at}</div>
                {!n.read && <div className="sn-mark"><button onClick={() => markOne(n.id)}>Mark as read</button></div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
