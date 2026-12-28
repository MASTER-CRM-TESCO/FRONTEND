// Top bar search across every module the user can open.
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES } from '../data.js'
import { api } from '../lib/api.js'
import { ermSession } from '../lib/ermAuth.js'
import { leaveAccount } from '../lib/department.js'
import { hrmsSession } from '../lib/hrmsAuth.js'

export default function Search() {
  const nav = useNavigate()
  const box = useRef(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [res, setRes] = useState(null) // { q, rows } or { q, error }
  const text = q.trim()
  useEffect(() => {
    if (text.length < 2) return undefined
    let alive = true
    const t = setTimeout(() => {
      const q = encodeURIComponent(text), portals = [hrmsSession() && 'hrms', ermSession() && 'erm'].filter(Boolean)
      api.get(`/search?q=${q}`)
        .then((r) => { if (alive) setRes({ q: text, rows: r.data }); portals.forEach((p) => api.get(`/${p}/search?q=${q}`).then((e) => { if (alive && e.data.length) setRes((s) => ({ q: text, rows: [...(s.rows || []), ...e.data] })) }).catch(() => {})) })
        .catch((e) => { if (alive) setRes({ q: text, error: e.message }) })
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [text])
  useEffect(() => {
    const h = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const go = (r) => { setOpen(false); setQ(''); leaveAccount(r.module); nav(`${r.link}${r.link.includes('?') ? '&' : '?'}open=${encodeURIComponent(r.id)}`) }
  const ready = res?.q === text ? res : null
  return (
    <div className="search" ref={box} style={{ position: 'relative' }}>
      <Icon name="search" size={17} />
      <input placeholder="Search across all modules…" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); if (e.key === 'Enter' && ready?.rows?.[0]) go(ready.rows[0]) }} />
      {open && text.length >= 2 && (
        <div className="dd-menu" style={{ left: 0, right: 0, maxHeight: 420 }}>
          {!ready && <div className="dd-i" style={{ color: 'var(--mut)', cursor: 'default' }}>Searching…</div>}
          {ready?.error && <div className="dd-i" style={{ color: '#e11d48', cursor: 'default' }}>{ready.error}</div>}
          {ready?.rows?.length === 0 && <div className="dd-i" style={{ color: 'var(--mut)', cursor: 'default' }}>Nothing found for “{text}”</div>}
          {ready?.rows?.map((r) => (
            <button type="button" key={r.link + r.id} className="dd-i" style={{ whiteSpace: 'normal' }} onClick={() => go(r)}>
              <span className="u-txt"><span className="u-nm">{r.title || r.id}</span><span className="cell-sub">{MODULES[r.module].short} · {r.kind} {r.id}{r.sub ? ` · ${r.sub}` : ''}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
