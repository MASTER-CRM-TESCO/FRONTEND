import { useState, useRef, useEffect } from 'react'
import Icon from './icons.jsx'

export function Dropdown({ label, options, value, onChange, className = 'sel', icon }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(null)
  const ref = useRef(null)
  const cur = value ?? label
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  // A filter bar scrolls sideways and would cut its list off, so there the list is placed on the
  // screen itself and follows its button; it closes once the button has scrolled out of sight.
  const place = () => {
    const bar = ref.current?.closest('.toolbar, .sd-bar')
    if (!bar) return setAt(null)
    const b = ref.current.getBoundingClientRect(), r = bar.getBoundingClientRect()
    if (b.right < r.left + 20 || b.left > r.right - 20 || b.bottom < 60 || b.bottom > window.innerHeight) return setOpen(false)
    const below = window.innerHeight - b.bottom - 16, up = below < 160
    return setAt({ position: 'fixed', left: Math.max(8, Math.min(b.left, window.innerWidth - 268)), minWidth: Math.max(180, b.width), maxWidth: 260,
      ...(up ? { top: 'auto', bottom: window.innerHeight - b.top + 6 } : { top: b.bottom + 6 }), maxHeight: Math.min(280, up ? b.top - 16 : below) })
  }
  useEffect(() => {
    if (!open) return undefined
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place) }
  }, [open])
  const toggle = () => { if (!open) place(); setOpen(!open) }
  return (
    <div className="dd" ref={ref}>
      <button type="button" className={className} onClick={toggle}>
        {icon && <Icon name={icon} size={13} />}{cur}<Icon name="chev" size={13} />
      </button>
      {open && (
        <div className="dd-menu" style={at || undefined}>
          {options.map(o => (
            <button type="button" key={o} className={'dd-i' + (o === cur ? ' on' : '')}
              onClick={() => { onChange && onChange(o); setOpen(false) }}>
              {o}{o === cur && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const AVC = ['#4f46e5','#0d9488','#7c3aed','#2563eb','#ea7317','#e11d48','#0891b2','#be185d','#15803d','#b45309']
export function avColor(s='') { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return AVC[h % AVC.length] }
function initials(n='') { return n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() }

export function Avatar({ name, sub }) {
  return (
    <span className="u">
      <span className="av-sm" style={{ background: avColor(name) }}>{initials(name)}</span>
      {sub ? <span className="u-txt"><span className="u-nm">{name}</span><span className="cell-sub">{sub}</span></span> : name}
    </span>
  )
}
export function Tag({ text, kind = 'gray' }) { return <span className={`tag t-${kind}`}>{text}</span> }

export function Bar({ pct, color = '#43b02a' }) {
  return <span><span className="lbar"><i style={{ width: pct + '%', background: color, display: 'block', height: '100%', borderRadius: 6 }} /></span> <span style={{ fontSize: 11.5, color: 'var(--mut)' }}>{pct}%</span></span>
}

export function Panel({ title, right, children }) {
  return (
    <div className="panel">
      <div className="panel-head"><div className="panel-title">{title}</div>{right}</div>
      <div className="panel-body">{children}</div>
    </div>
  )
}

export function Table({ cols, rows }) {
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

const GRAD = {
  orange:'linear-gradient(135deg,#ff7a45,#ef4a2b)', blue:'linear-gradient(135deg,#3b82f6,#1d4ed8)',
  teal:'linear-gradient(135deg,#17b6c9,#0e8ab0)', green:'linear-gradient(135deg,#2bc769,#15a04b)',
  teal2:'linear-gradient(135deg,#10c3ab,#0a9488)', orange2:'linear-gradient(135deg,#ff9f43,#f2741b)',
  purple:'linear-gradient(135deg,#7c5cf0,#5a3fd6)', greenbrand:'linear-gradient(135deg,#5bc23f,#33941f)',
}
export function MetricRow({ items }) {
  return (
    <div className="metrics">
      {items.map((m, i) => (
        <div className="mcard" key={i} style={{ background: GRAD[m.grad] }}>
          <div className="mc-bg"><Icon name={m.icon} size={84} color="#fff" /></div>
          <div className="mc-ic"><Icon name={m.icon} size={19} color="#fff" /></div>
          <div className="mc-val">{m.val}</div>
          <div className="mc-lab">{m.label}</div>
          <div className="mc-sub">{m.sub}</div>
        </div>
      ))}
    </div>
  )
}

const HUE = { orange:'#ef6c3b', blue:'#2563eb', teal:'#0ea5a5', green:'#16a34a', teal2:'#0d9488', orange2:'#ea7317', purple:'#7c3aed', greenbrand:'#43b02a' }
export function StatCards({ items, cols }) {
  return (
    <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${cols || items.length}, 1fr)` }}>
      {items.map((m, i) => {
        const c = HUE[m.grad] || '#4f46e5'
        return (
          <div className="statc" key={i} style={{ background: c + '12', borderColor: c + '24' }}>
            <div className="statc-top">
              <span className="statc-l">{m.label}</span>
              <span className="statc-i" style={{ color: c }}><Icon name={m.icon} size={18} color={c} /></span>
            </div>
            <div className="statc-v">{m.val}</div>
            <div className="statc-s">{m.sub}</div>
          </div>
        )
      })}
    </div>
  )
}

export function FinRow({ items }) {
  return (
    <div className="fin-grid">
      {items.map((i, k) => (
        <div className="fincard" key={k}>
          <span className="fstrip" style={{ background: i.color }} />
          <div className="fl">{i.label}</div><div className="fv">{i.val}</div><div className="fs">{i.sub}</div>
          {i.pct != null && <div className="fbar"><i style={{ width: i.pct + '%', background: i.color, display: 'block', height: '100%' }} /></div>}
        </div>
      ))}
    </div>
  )
}

export function KpiCards({ items }) {
  return (
    <div className="kcards">
      {items.map((k, i) => (
        <div className="kc" key={i}>
          <div className="kci" style={{ background: k.acc + '1f', color: k.acc }}><Icon name={k.icon} size={19} color={k.acc} /></div>
          <div className="kcv">{k.val}</div><div className="kcl">{k.label}</div><div className="kcs">{k.sub}</div>
        </div>
      ))}
    </div>
  )
}

export function Feed({ rows, color = '#43b02a' }) {
  return (
    <div className="feed">
      {rows.map((r, i) => (
        <div className="frow" key={i}>
          <span className="fic" style={{ background: color + '1f', color }}><Icon name={r.icon} size={17} color={color} /></span>
          <div><div className="ft">{r.title}</div><div className="fd">{r.sub}</div></div>
          <span className="fm">{r.time}</span>
        </div>
      ))}
    </div>
  )
}

export function SecHd({ icon, children }) {
  return <div className="sec-hd"><span className="si"><Icon name={icon} size={15} /></span>{children}</div>
}
