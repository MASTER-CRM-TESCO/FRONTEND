// The street map of the HRMS pages: people's last positions, the office, and recorded routes.
// Map images come from OpenStreetMap, which needs no key.
import { useEffect, useRef, useState } from 'react'
import { clock } from '../../lib/format.js'
import { stateOf, mapLink } from './kit.jsx'

const HQ = [13.0412, 80.2127] // Tesco Structures HQ, shown when there is nobody to centre on
const GROUP = { active: ['Active', '#4caa17'], office: ['In Office', '#3b82f6'], offline: ['Offline', '#a0aec0'] }
const look = (p) => GROUP[p.group] || stateOf(p.state)

// Names come from the records, so they are set as text, never as HTML.
function el(tag, style, text = '') { const e = document.createElement(tag); e.style.cssText = style; e.textContent = text; return e }
const dot = (color, size, square, text = '') => el('span', `flex:none;box-sizing:border-box;width:${size}px;height:${size}px;border-radius:${square ? '6px' : '50%'};background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;line-height:1`, text)
function pin(color, size, { name, square, text } = {}) {
  const e = el('div', `display:flex;align-items:center;gap:5px;width:max-content;transform:translate(-${size / 2}px,-50%)`)
  e.append(dot(color, size, square, text))
  if (name) e.append(el('span', 'background:#fff;border-radius:12px;padding:3px 9px;font:700 11px/1.3 Inter,sans-serif;color:#1a1a1a;box-shadow:0 2px 8px rgba(0,0,0,.18);white-space:nowrap', name))
  return e
}
function card(p) {
  const e = el('div', 'font:12px/1.5 Inter,sans-serif;color:#475569;min-width:150px'), link = el('a', 'font-weight:700', 'Open in Google Maps')
  e.append(el('div', 'font-weight:800;font-size:13px;color:#0f172a', p.name), ...[[p.role, p.employeeId].filter(Boolean).join(' · '), look(p)[0], p.place, p.at && `Last seen: ${clock(p.at)}`].filter(Boolean).map((t) => el('div', '', t)), link)
  Object.assign(link, { href: mapLink(p), target: '_blank', rel: 'noreferrer' })
  return e
}

// `route` is one recorded path; `focus` is the employee ID to move to; `note` is shown on the map.
export default function TrackMap({ points = [], office, route, focus, note, height = 560, labels = true, legend }) {
  const box = useRef(null), map = useRef(null), fitted = useRef(''), pins = useRef({})
  const [L, setL] = useState(null), [trouble, setTrouble] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([m]) => { if (alive) setL(m.default) }).catch(() => { if (alive) setTrouble('The map could not be loaded. Please reload the page.') })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!L) return undefined
    const m = L.map(box.current, { scrollWheelZoom: height > 300 }).setView(HQ, 13)
    let loaded = false
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' })
      .on('tileload', () => { loaded = true; setTrouble('') }).on('tileerror', () => { if (!loaded) setTrouble('The street map images cannot be reached from this network. Positions are still shown.') }).addTo(m)
    map.current = { m, layer: L.layerGroup().addTo(m) }
    fitted.current = ''
    // The box changes size with the menu, the window and dialogs.
    const watch = new ResizeObserver(() => m.invalidateSize())
    watch.observe(box.current)
    return () => { watch.disconnect(); m.remove(); map.current = null }
  }, [L])

  useEffect(() => {
    if (!map.current) return
    const { m, layer } = map.current, open = Object.keys(pins.current).find((id) => pins.current[id].isPopupOpen()), all = []
    const put = (p, html, z = 0) => { all.push([p.lat, p.lng]); return L.marker([p.lat, p.lng], { icon: L.divIcon({ html, className: '', iconSize: [0, 0] }), zIndexOffset: z }).addTo(layer) }
    layer.clearLayers()
    pins.current = {}
    if (office) put(office, pin('#4caa17', 24, { square: true, name: labels && 'Office' }))
    points.forEach((p) => {
      const color = look(p)[1]
      if (p.route) L.polyline(p.route.map((x) => [x.lat, x.lng]), { color, weight: 3, opacity: .65 }).addTo(layer)
      pins.current[p.employeeId] = put(p, pin(color, 26, { name: labels && p.name }), 500).bindPopup(card(p))
    })
    if (route?.length) {
      if (route.length > 1) { const line = route.map((x) => [x.lat, x.lng]); all.push(...line); L.polyline(line, { color: '#3b82f6', weight: 4, opacity: .85 }).addTo(layer) }
      put(route[0], pin('#16a34a', 26, { text: 'S' }))
      if (route.length > 1) put(route[route.length - 1], pin('#dc2626', 26, { text: 'E' }), 500)
    }
    pins.current[open]?.openPopup()
    // Move the map when other people appear, not at each refresh, so a chosen view stays.
    const who = `${!!office}|${points.map((p) => p.employeeId).sort()}|${route ? `${route.length}${route[0]?.at}` : ''}`
    if (who !== fitted.current && all.length) { m.fitBounds(all, { padding: [50, 50], maxZoom: 15, animate: false }); fitted.current = who }
  }, [L, points, office, route, labels])

  useEffect(() => {
    const p = focus && pins.current[focus.id]
    if (p) { map.current.m.setView(p.getLatLng(), Math.max(15, map.current.m.getZoom())); p.openPopup() }
  }, [focus])

  const text = trouble || note
  return (
    <div style={{ position: 'relative', height, isolation: 'isolate', background: '#eef2f0', overflow: 'hidden' }}>
      <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 0 }} />
      {text && <div style={{ position: 'absolute', top: 12, left: 56, right: 56, zIndex: 1, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ background: '#fff', borderRadius: 10, padding: '8px 14px', boxShadow: '0 2px 8px rgba(0,0,0,.15)', color: '#475569', fontWeight: 600, fontSize: 12.5, textAlign: 'center' }}>{text}</span></div>}
      {legend && <div style={{ position: 'absolute', left: 16, bottom: 16, background: '#fff', borderRadius: 10, padding: '10px 14px', boxShadow: '0 2px 8px rgba(0,0,0,.12)', fontSize: 12.5, fontWeight: 700, display: 'flex', gap: 16, zIndex: 1 }}>{legend}</div>}
    </div>
  )
}
