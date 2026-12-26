// Dates are stored as YYYY-MM-DD (or YYYY-MM-DDTHH:mm) and shown as DD-MM-YYYY.
const pad = (n) => String(n).padStart(2, '0')
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const nowHM = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const toISO = (s) => {
  if (!s) return ''
  const v = String(s)
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = /^(\d{2})[-/.](\d{2})[-/.](\d{4})/.exec(v); if (m) return `${m[3]}-${m[2]}-${m[1]}`
  return ''
}
export function dmy(s, empty = '—') {
  if (!s) return empty
  if (s instanceof Date || /T.*Z$/.test(s)) { const d = new Date(s); return Number.isNaN(d.getTime()) ? empty : todayISO(d).split('-').reverse().join('-') }
  const iso = toISO(s)
  return iso ? iso.split('-').reverse().join('-') : String(s)
}
// Date with time, for timestamps and "YYYY-MM-DDTHH:mm" values.
export function dmyt(s, empty = '—') {
  if (!s) return empty
  if (/Z$/.test(s)) { const d = new Date(s); return `${dmy(s)}, ${nowHM(d)}` }
  const m = /T(\d{2}:\d{2})/.exec(s)
  return m ? `${dmy(s)}, ${m[1]}` : dmy(s)
}
export const num = (v) => (typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0)
export const inr = (v, empty = '—') => (v === '' || v == null ? empty : '₹' + num(v).toLocaleString('en-IN'))
// Short form for tiles: ₹4.67 Lakhs, ₹1.2 Cr
export function short(v) {
  const n = num(v)
  if (Math.abs(n) >= 1e7) return `₹${+(n / 1e7).toFixed(2)} Cr`
  if (Math.abs(n) >= 1e5) return `₹${+(n / 1e5).toFixed(2)} Lakhs`
  return inr(n)
}
export function timeAgo(d) {
  const ms = Date.now() - new Date(d).getTime()
  if (!d || Number.isNaN(ms)) return ''
  const m = Math.floor(ms / 60000)
  if (m < 60) return `${Math.max(1, m)}m ago`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`
}
export const uniq = (list) => [...new Set(list.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)))
// Clock time of a timestamp, as at the office: 09:50 AM
export const clock = (d, empty = '—') => (d ? new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : empty)
// Hours as a decimal (9.12) shown as 09:07
export const hhmm = (h) => { const m = Math.round((h || 0) * 60); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}` }
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const monthName = (m, y) => `${MONTHS[m - 1]} ${y}`
// 'in-progress' → 'In Progress'
export const words = (s) => String(s || '').split(/[-\s]+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
export const fmtRange = (r) => (r.requestType === 'permission' || !r.startDate ? dmy(r.date) : r.startDate === r.endDate ? dmy(r.startDate) : `${dmy(r.startDate)} → ${dmy(r.endDate)}`)
