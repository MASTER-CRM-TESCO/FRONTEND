import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { getDesignRole } from '../lib/role.js'

/* Design Team (Design Engineer) alerts */
const TEAM = [
  { kind: 'task', title: 'New task assigned', ref: 'REQ-2026-023', time: '09 Dec 2026, 11:40 am', unread: false, body: 'LD-PR0611-14 – Comfort Modulars Pallikaranai PEB Factory with Mezzanine Office (HO-2026-007) assigned to you · due 2026-12-11' },
  { kind: 'task', title: 'New task assigned', ref: 'REQ-2026-023', time: '09 Dec 2026, 11:40 am', unread: false, body: 'LD-PR0611-14 – Comfort Modulars Pallikaranai PEB Factory with Mezzanine Office (HO-2026-007) assigned to you · due 2026-12-11' },
  { kind: 'task', title: 'New task assigned', ref: 'REQ-2026-020', time: '17 Nov 2026, 04:15 pm', unread: false, body: 'TENSILE assigned to you · due 2026-11-17' },
  { kind: 'alert', title: 'Design rejected', ref: 'REQ-2026-020', time: '17 Nov 2026, 04:11 pm', unread: false, body: 'TENSILE: DRAWING REVISIED AND SHARE' },
  { kind: 'alert', title: 'Changes requested', ref: 'REQ-2026-020', time: '17 Nov 2026, 04:11 pm', unread: false, body: 'TENSILE: REVISIED DRAWING SEND ME' },
]

const SEED = [
  {
    title: 'New design request from Sales', tag: 'Assignments', ref: 'REQ-2026-024', time: '17 Dec 2026, 06:18 pm', unread: true,
    body: 'LD-PR2711-14 – Balakumar Tirupati 8 mm Compact Polycarbonate Canopy 56 × 8 ft (HO-2026-008) — REVISED 3D view for client approval + 2D GA drawing (plan, front & side elevation, section) + anchor-bolt / footing layout, exactly as per quote TES/PC/BALA/2026-R5. · High · due 2026-12-18',
  },
  {
    title: 'New design request from Sales', tag: 'Assignments', ref: 'REQ-2026-023', time: '04 Dec 2026, 05:08 pm', unread: false,
    body: 'LD-PR0611-14 – Comfort Modulars Pallikaranai PEB Factory with Mezzanine Office (HO-2026-007) — Structural design (STAAD) + design basis report; GA drawings (plan, elevations, sections); anchor-bolt plan with base reactions; foundation drawings; fabrication & erection drawings; bill of materials; 3D view for client. · High · due 2026-12-11',
  },
  {
    title: 'New design request from Sales', tag: 'Assignments', ref: 'REQ-2026-022', time: '04 Dec 2026, 04:54 pm', unread: false,
    body: 'Comfort Modulars Pallikaranai PEB Factory with Mezzanine Office — Structural design (STAAD) + design basis report; GA drawings; anchor-bolt plan with base reactions; foundation drawings (as per soil test SBC); fabrication & erection drawings; bill of materials. · High · due 2026-12-11',
  },
  {
    title: 'New design request from Execution', tag: 'Assignments', ref: 'REQ-2026-025', time: '20 Nov 2026, 06:54 pm', unread: false,
    body: 'testing — 2345 × 2345 · Medium · due 2026-11-27',
  },
]

const ICONS = { task: ['check', '#2563eb'], alert: ['alert', '#f59e0b'] }

export default function DesignNotifications() {
  const team = getDesignRole() === 'Design Team'
  const [items, setItems] = useState(team ? TEAM : SEED)
  const unread = items.filter(i => i.unread).length
  const markAll = () => { setItems(items.map(i => ({ ...i, unread: false }))); toast('All notifications marked read', 'info') }
  const open = i => setItems(items.map((n, k) => k === i ? { ...n, unread: false } : n))

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Notifications</div>
          <div className="page-sub">{team ? 'Tesco Structures Design Workspace · Logged in as ' : 'Design department alerts and updates'}{team ? <b>Yasar Arafath A · Design Engineer</b> : (unread ? ` · ${unread} unread` : '')}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><div className="panel-title">{team ? 'Recent Alerts & Updates' : 'Notification History'}</div>{team && <div className="page-sub">{unread} unread notifications</div>}</div>
          {!team && <button className="btn" onClick={markAll}>Mark All Read</button>}
        </div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((n, i) => {
            const [ic, col] = team ? (ICONS[n.kind] || ICONS.task) : ['bell', '#94a3b8']
            return (
              <div className={'notif' + (n.unread ? ' unread' : '')} key={i}>
                <span className={'notif-ic' + (n.unread ? ' on' : '')} style={team ? { background: col + '18', borderColor: col + '30' } : undefined}><Icon name={ic} size={18} color={n.unread && !team ? '#fff' : col} /></span>
                <div className="notif-main">
                  <div className="notif-top"><b>{n.title}</b>{n.tag ? <span className="notif-tag"> ({n.tag})</span> : null}</div>
                  <p className="notif-body">{n.body}</p>
                  <button className="notif-link" onClick={() => open(i)}>{n.ref} → open {team ? 'task' : 'request'}</button>
                </div>
                <span className="notif-time">{n.time}</span>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
