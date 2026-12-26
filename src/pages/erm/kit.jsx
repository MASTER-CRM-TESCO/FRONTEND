// Pieces shared by the ERM pages.
import '../../styles/erm.css'
import { MONTHS, words } from '../../lib/format.js'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { monthNow } from '../hrms/kit.jsx'

const card = { textAlign: 'center', color: '#334155', padding: 30 }
// Loading, failed or empty.
export const Empty = ({ res, children, className = 'history-card' }) => (
  <div className={className} style={card}>{res?.error && !res.data ? <>{res.error} <button className="link" onClick={res.reload}>Try again</button></> : res?.loading ? 'Loading…' : children}</div>
)
const TONE = { approved: ['#DFF5D3', '#1E5F00'], processed: ['#DFF5D3', '#1E5F00'], resolved: ['#DFF5D3', '#1E5F00'], active: ['#DFF5D3', '#1E5F00'], present: ['#DFF5D3', '#1E5F00'], rejected: ['#fee2e2', '#b91c1c'], absent: ['#fee2e2', '#b91c1c'], pending: ['#fef3c7', '#92400e'], late: ['#ffedd5', '#9a3412'], idle: ['#fef3c7', '#92400e'], 'in-progress': ['#dbeafe', '#1e40af'] }
export function Tag({ s, text }) {
  const [bg, fg] = TONE[String(s).toLowerCase()] || ['#f1f5f9', '#475569']
  return <span style={{ background: bg, color: fg, fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap', height: 'fit-content' }}>{(text || words(s)).toUpperCase()}</span>
}
// Where a request stands: the manager first, then HR.
export function Progress({ r }) {
  const line = r.status === 'pending' ? (r.managerStatus === 'Rejected' ? `Rejected by ${r.managerStatusBy || 'your manager'}, waiting for HR` : r.managerStatus === 'Approved' ? `Approved by ${r.managerStatusBy || 'your manager'}, waiting for HR` : 'Waiting for your manager') : r.reviewedBy ? `${words(r.status)} by ${r.reviewedBy}` : words(r.status)
  const note = [r.managerComment || r.amountComment, r.hrComment && `HR: ${r.hrComment}`].filter(Boolean)
  return <div style={{ fontSize: 12.5, color: '#64748b' }}>{line}{note.map((n, i) => <div key={i}>“{n}”</div>)}</div>
}
export async function cancelRequest(path, r) {
  if (await confirmDialog({ title: 'Cancel this request?', message: 'It will be withdrawn and removed from your history.', confirmLabel: 'Cancel Request', danger: true })) act(() => api.del(`/erm/${path}/${r._id}`), 'Request cancelled')
}
export const CancelBtn = ({ path, r }) => (r.status === 'pending' && !r.managerStatus ? <button className="link" style={{ color: '#dc2626' }} onClick={() => cancelRequest(path, r)}>Cancel request</button> : null)

// Month and year of a history. ERM started in June 2026; months ahead only where they can hold something.
export function MonthYear({ value, onChange, floor = '2026-06', ahead }) {
  const now = monthNow(), key = (y, m) => `${y}-${String(m).padStart(2, '0')}`, last = ahead ? key(now.year + 1, 12) : key(now.year, now.month)
  const fits = (y, m) => key(y, m) >= floor && key(y, m) <= last
  const years = []
  for (let y = +floor.slice(0, 4); y <= +last.slice(0, 4); y++) years.push(y)
  const months = MONTHS.map((m, i) => [i + 1, m]).filter(([n]) => fits(value.year, n))
  const setYear = (year) => { const open = MONTHS.map((_, i) => i + 1).filter((n) => fits(year, n)); onChange({ year, month: open.includes(value.month) ? value.month : open[open.length - 1] }) }
  return (
    <div className="filters" style={{ display: 'flex', gap: 8 }}>
      <select className="form-control" aria-label="Month" value={value.month} onChange={(e) => onChange({ ...value, month: +e.target.value })}>{months.map(([n, m]) => <option key={m} value={n}>{m}</option>)}</select>
      <select className="form-control" aria-label="Year" value={value.year} onChange={(e) => setYear(+e.target.value)}>{years.map((x) => <option key={x}>{x}</option>)}</select>
    </div>
  )
}
export const HistHead = ({ title, children }) => <div className="section-header-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><h3 className="section-title">{title}</h3>{children}</div>
export const Err = ({ children }) => (children ? <span role="alert" style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 600 }}>{children}</span> : null)
export const CardTop = ({ children, s }) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}><div>{children}</div><Tag s={s} /></div>
