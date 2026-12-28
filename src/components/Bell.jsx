// Top bar bell: the latest notifications from every module the user can open.
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES } from '../data.js'
import { pref } from '../lib/prefs.js'
import { useInbox } from '../lib/inbox.js'
import { useErmSession } from '../lib/ermAuth.js'
import { leaveAccount } from '../lib/department.js'
import { useHrmsSession } from '../lib/hrmsAuth.js'

export default function Bell() {
  const nav = useNavigate()
  const box = useRef(null)
  const known = useRef(null) // ids already seen in this tab, so a browser alert is shown once
  const [open, setOpen] = useState(false)
  // The ERM and HRMS ones come from the original portals, for whoever is signed in there.
  const erm = useErmSession()?.token, hrms = useHrmsSession()?.token, crm = useInbox('all'), own = useInbox(erm ? 'erm' : null), hr = useInbox(hrms ? 'hrms' : null)
  const items = useMemo(() => [...crm.items, ...own.items, ...hr.items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [crm.items, own.items, hr.items])
  const unread = crm.unread + own.unread + hr.unread, loading = crm.loading || own.loading || hr.loading, { error, markOne } = crm
  const reload = useCallback(() => [crm, own, hr].forEach((x) => x.reload()), [crm.reload, own.reload, hr.reload])
  const markAll = () => [crm, own, hr].forEach((x) => x.unread && x.markAll())
  useEffect(() => { known.current = null }, [erm, hrms])

  useEffect(() => { const t = setInterval(() => { if (!document.hidden || pref('browserAlerts')) reload() }, 60000); return () => clearInterval(t) }, [reload])
  useEffect(() => {
    if (loading || error) return
    const fresh = known.current && items.filter((n) => !n.read && !known.current.has(n.id))
    known.current = new Set(items.map((n) => n.id))
    if (!fresh?.length || !pref('browserAlerts') || window.Notification?.permission !== 'granted') return
    for (const n of fresh.slice(0, 3)) {
      const alert = new window.Notification(n.title, { body: n.message, icon: '/favicon.png' })
      alert.onclick = () => { window.focus(); if (n.link) { leaveAccount(n.module); nav(n.link) } }
    }
  }, [items, loading, error, nav])
  useEffect(() => {
    const h = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  return (
    <div ref={box} style={{ position: 'relative' }}>
      <button className="tbtn" title={unread ? `${unread} unread notifications` : 'Notifications'} onClick={() => setOpen((o) => !o)}><Icon name="bell" size={19} />{unread > 0 && <i className="dot" />}</button>
      {open && (
        <div className="pmenu" style={{ width: 340, maxWidth: '90vw', maxHeight: 460, overflowY: 'auto' }}>
          <div className="pmenu-head" style={{ justifyContent: 'space-between' }}>
            <div className="pn">Notifications{unread ? ` (${unread})` : ''}</div>
            {unread > 0 && <button className="link" onClick={markAll}>Mark all as read</button>}
          </div>
          {!items.length && <div className="pmenu-i" style={{ color: 'var(--mut)', cursor: 'default' }}>{error || (loading ? 'Loading…' : "You're all caught up.")}</div>}
          {items.slice(0, 20).map((n) => (
            <button key={n.id} className="pmenu-i" style={{ alignItems: 'flex-start', background: n.read ? undefined : 'var(--acc-soft)', marginBottom: 3 }} onClick={() => { markOne(n); setOpen(false); if (n.link) { leaveAccount(n.module); nav(n.link) } }}>
              <span className="u-txt" style={{ whiteSpace: 'normal' }}><span className="u-nm">{n.title}</span><span className="cell-sub" style={{ whiteSpace: 'normal' }}>{n.message}</span><span className="cell-sub">{MODULES[n.module]?.short} · {n.when}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
