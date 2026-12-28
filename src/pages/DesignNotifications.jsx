import { useNavigate } from 'react-router-dom'
import { roleLabel } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { useInbox } from '../lib/inbox.js'
import { ListState } from '../components/ListPage.jsx'
import { getDesignRole } from '../lib/role.js'

const ICONS = { approval: ['checkcircle', '#16a34a'],  task: ['check', '#2563eb'], alert: ['alert', '#f59e0b'] }

export default function DesignNotifications() {
  const team = getDesignRole() === 'Design Team'
  const nav = useNavigate()
  const { items, unread, loading, error, reload, markAll, markOne } = useInbox('design')
  const open = (n) => { markOne(n); if (n.link) nav(n.link) }
  const refOf = (n) => /open=([^&]+)/.exec(n.link || '')?.[1]

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Notifications</div>
          <div className="page-sub">{team ? 'Tesco Structures Design Workspace · Logged in as ' : 'Design department alerts and updates'}{team ? <b>{personIn('design')?.name} · {roleLabel(personIn('design'))}</b> : (unread ? ` · ${unread} unread` : '')}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><div className="panel-title">{team ? 'Recent Alerts & Updates' : 'Notification History'}</div>{team && <div className="page-sub">{unread} unread notifications</div>}</div>
          {unread > 0 && <button data-edit className="btn" onClick={markAll}>Mark All Read</button>}
        </div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!items.length && <ListState loading={loading} error={error} onRetry={reload} text="No notifications yet." />}
          {items.map((n) => {
            const [ic, col] = team ? (ICONS[n.type] || ICONS.task) : ['bell', '#94a3b8']
            return (
              <div className={'notif' + (!n.read ? ' unread' : '')} key={n.id}>
                <span className={'notif-ic' + (!n.read ? ' on' : '')} style={team ? { background: col + '18', borderColor: col + '30' } : undefined}><Icon name={ic} size={18} color={!n.read && !team ? '#fff' : col} /></span>
                <div className="notif-main">
                  <div className="notif-top"><b>{n.title}</b></div>
                  <p className="notif-body">{n.message}</p>
                  {refOf(n) && <button className="notif-link" onClick={() => open(n)}>{refOf(n)} → open {team ? 'task' : 'request'}</button>}
                </div>
                <span className="notif-time">{n.at}</span>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
