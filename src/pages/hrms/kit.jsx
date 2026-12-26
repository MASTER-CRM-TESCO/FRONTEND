// Pieces shared by the HRMS pages.
import { useState, useEffect, useMemo } from 'react'
import Icon from '../../lib/icons.jsx'
import '../../styles/hrms.css'
import { formDialog, confirmDialog } from '../../lib/dialog.jsx'
import { ListState, Pager } from '../../components/ListPage.jsx'
import { MONTHS, todayISO, clock } from '../../lib/format.js'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'

const COLORS = ['#43a047', '#3b82f6', '#8b5cf6', '#f59e0b', '#14b8a6', '#ef4444', '#0ea5e9', '#ec4899']
export const avColor = (s) => COLORS[(s || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]
export const initials = (n) => String(n || '?').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
export const nameOf = (e) => `${e.firstName || ''} ${e.lastName || ''}`.trim()

export function HHead({ title, sub, children }) {
  return (
    <div className="h-head">
      <div><div className="h-title">{title}</div>{sub && <div className="h-sub">{sub}</div>}</div>
      {children && <div className="h-head-actions">{children}</div>}
    </div>
  )
}
const KIND = { active: 'green', present: 'green', approved: 'green', resolved: 'green', assigned: 'green', processed: 'green', low: 'green', terminated: 'red', rejected: 'red', absent: 'red', open: 'red', high: 'red', critical: 'red', urgent: 'red', lost: 'red', inactive: 'gray', closed: 'gray', retired: 'gray', expired: 'gray', offline: 'gray', pending: 'amber', late: 'amber', medium: 'amber', available: 'amber', idle: 'amber', 'in progress': 'amber', 'under repair': 'amber', requested: 'amber', 'awaiting manager': 'amber', 'on leave': 'blue', leave: 'blue', holiday: 'blue', permission: 'violet', 'half day': 'violet' }
export const Pill = ({ text, kind }) => <span className={`h-badge ${kind || KIND[String(text).toLowerCase()] || 'gray'}`}>{text}</span>
export const DAY = { present: 'Present', late: 'Late', absent: 'Absent', halfday: 'Half Day', permission: 'Permission', leave: 'On Leave', holiday: 'Holiday', '': '—' }

export function Emp({ name, sub }) {
  return <div className="h-emp"><span className="h-av" style={{ background: avColor(name) }}>{initials(name)}</span>
    <div><div className="h-emp-nm">{name}</div>{sub && <div className="h-emp-sub">{sub}</div>}</div></div>
}
export const SearchBox = ({ value, onChange, placeholder }) => <div className="h-search"><Icon name="search" size={15} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></div>
export const matches = (q, ...parts) => parts.join(' ').toLowerCase().includes(q.trim().toLowerCase())

// A table with its loading, error and empty states, ten rows a page.
export function HTable({ cols, rows, row, res, empty, size = 10, bare }) {
  const [page, setPage] = useState(0)
  const cur = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1))
  const body = rows.length ? (
    <>
      <div className="h-table-wrap"><table className="h-table">
        <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows.slice(cur * size, cur * size + size).map(row)}</tbody>
      </table></div>
      {rows.length > size && <Pager total={rows.length} page={cur} size={size} onPage={setPage} />}
    </>
  ) : <ListState loading={res.loading} error={res.data ? '' : res.error} onRetry={res.reload} text={empty} />
  return bare ? body : <div className="h-table-card">{body}</div>
}
export const Acts = ({ children }) => <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{children}</div>
export const Btn = ({ red, green, children, ...p }) => <button className="hbtn sm" style={red ? { color: '#dc2626' } : green ? { color: '#15803d' } : undefined} {...p}>{children}</button>

// Add / Edit in the slide-over panel these pages use.
export const drawerForm = (o) => formDialog({ drawer: true, module: 'hrms', ...o })
export async function removeRecord(path, name, more = '') {
  if (await confirmDialog({ title: `Delete ${name}?`, message: `${more || `${name} will be permanently deleted.`} This cannot be undone.`, confirmLabel: 'Delete', danger: true })) return act(() => api.del(path), 'Deleted')
  return null
}

export const monthNow = () => { const t = todayISO(); return { month: +t.slice(5, 7), year: +t.slice(0, 4) } }
export const shiftMonth = ({ month, year }, n) => { const d = new Date(year, month - 1 + n, 1); return { month: d.getMonth() + 1, year: d.getFullYear() } }
export const lastMonths = (n) => Array.from({ length: n }, (_, i) => shiftMonth(monthNow(), -i))
export function MonthSelect({ value, onChange, count = 12, ...p }) {
  return <select className="h-select" {...p} value={`${value.year}-${value.month}`} onChange={(e) => { const [y, m] = e.target.value.split('-').map(Number); onChange({ month: m, year: y }) }}>
    {lastMonths(count).map((m) => <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>{MONTHS[m.month - 1]} {m.year}</option>)}
  </select>
}

// Days of a month in week rows starting on Sunday.
export function monthGrid({ month, year }) {
  const iso = (d) => `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return [...Array(new Date(year, month - 1, 1).getDay()).fill(null), ...Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => iso(i + 1))]
}
export function CalGrid({ month, selected, onSelect, marked, gap }) {
  return <div className="mini-calendar"><div className="cal-grid" style={gap ? { gap } : undefined}>
    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
    {monthGrid(month).map((d, i) => <div key={i} role={d ? 'button' : undefined} aria-label={d || undefined} className={`cal-day ${!d ? 'empty' : ''} ${d && d === selected ? 'today' : ''}`} style={d && marked?.has(d) && d !== selected ? { boxShadow: 'inset 0 -3px 0 #f59e0b' } : undefined} onClick={() => d && onSelect(d)}>{d ? +d.slice(8) : ''}</div>)}
  </div></div>
}
export function HCalendar({ selected, onSelect, marked }) {
  const [m, setM] = useState({ month: +selected.slice(5, 7), year: +selected.slice(0, 4) })
  const navBtn = { width: 28, height: 28, borderRadius: 8, border: '1px solid var(--h-mid)', background: '#fff', color: 'var(--h-ink)', cursor: 'pointer', fontWeight: 800 }
  return (
    <div className="card" style={{ padding: 20, alignSelf: 'start' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button style={navBtn} aria-label="Previous month" onClick={() => setM(shiftMonth(m, -1))}>‹</button>
          <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>{MONTHS[m.month - 1]} {m.year}</h3>
          <button style={navBtn} aria-label="Next month" onClick={() => setM(shiftMonth(m, 1))}>›</button>
        </div>
        <button className="hbtn sm" onClick={() => { setM(monthNow()); onSelect(todayISO()) }}>Today</button>
      </div>
      <CalGrid month={m} selected={selected} onSelect={onSelect} marked={marked} gap={6} />
    </div>
  )
}

export function StatCard({ label, value, sub, icon, color, bg = color + '18', badge, on, onClick }) {
  return (
    <div className={`stat-card ${onClick ? 'clk' : ''}`} onClick={onClick} style={{ outline: on ? `2px solid ${color}` : 'none' }}>
      <div className="stat-card-top"><div className="stat-icon-wrap" style={{ background: bg }}><Icon name={icon} size={20} color={color} /></div>{badge && <div className="stat-trend-badge up" style={{ background: color + '18', color }}>{badge}</div>}</div>
      <div><div className="stat-value">{value}</div><div className="stat-label">{label}</div>{sub && <div className="stat-sub">{sub}</div>}</div>
    </div>
  )
}

/* ---- live positions ---- */
const STATE = { active: ['Active', '#16a34a'], idle: ['Idle', '#f59e0b'], offline: ['Offline', '#94a3b8'] }
export const stateOf = (s) => STATE[s] || STATE.offline
export const mapLink = (p) => `https://www.google.com/maps?q=${p.lat},${p.lng}`
// People drawn on a plain grid, placed to scale from their coordinates. A pin opens the
// position in Google Maps.
export function TrackMap({ points, office, height = 560, labels = true, legend }) {
  const all = [...points, ...(office ? [{ ...office, office: true }] : [])]
  const at = useMemo(() => {
    const lat = all.map((p) => p.lat), lng = all.map((p) => p.lng), span = Math.max(0.01, Math.max(...lat) - Math.min(...lat), Math.max(...lng) - Math.min(...lng))
    const mid = [(Math.max(...lat) + Math.min(...lat)) / 2, (Math.max(...lng) + Math.min(...lng)) / 2]
    return (p) => ({ left: `${50 + ((p.lng - mid[1]) / span) * 76}%`, top: `${50 - ((p.lat - mid[0]) / span) * 66}%` })
  }, [points, office])
  return (
    <div style={{ position: 'relative', height, background: 'linear-gradient(135deg,#eef2f0,#e8f5e9,#eff6ff)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#dbe2ea 1px,transparent 1px),linear-gradient(90deg,#dbe2ea 1px,transparent 1px)', backgroundSize: '40px 40px', opacity: .7 }} />
      {all.map((p, i) => (
        <a key={p.office ? 'office' : p.employeeId || i} href={mapLink(p)} target="_blank" rel="noreferrer" title={`${p.office ? 'Office' : p.name}${p.at ? `, ${clock(p.at)}` : ''}. Open in Google Maps`} style={{ position: 'absolute', ...at(p), transform: 'translate(-50%,-100%)', zIndex: p.office ? 1 : 2, color: 'inherit', textDecoration: 'none' }}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {labels && <span style={{ background: '#fff', borderRadius: 8, padding: '3px 8px', fontSize: 11, fontWeight: 700, boxShadow: '0 2px 6px rgba(0,0,0,.15)', whiteSpace: 'nowrap', marginBottom: 3 }}>{p.office ? 'Office' : p.name.split(' ')[0]}</span>}
            <span style={{ width: 18, height: 18, borderRadius: p.office ? 5 : '50%', background: p.office ? '#1d4ed8' : stateOf(p.state)[1], border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,.3)' }} />
          </span>
        </a>
      ))}
      {!points.length && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--h-mut)', fontWeight: 600, fontSize: 13.5, textAlign: 'center', padding: 20 }}>Nobody is sharing a position right now.</div>}
      {legend && <div style={{ position: 'absolute', left: 16, bottom: 16, background: '#fff', borderRadius: 10, padding: '10px 14px', boxShadow: '0 2px 8px rgba(0,0,0,.12)', fontSize: 12.5, fontWeight: 700, display: 'flex', gap: 16, zIndex: 3 }}>{legend}</div>}
    </div>
  )
}
// Reload every `ms` while the page is visible.
export function useEvery(ms, fn) {
  useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') fn() }, ms); return () => clearInterval(t) }, [ms, fn])
}
