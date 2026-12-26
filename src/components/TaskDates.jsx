// "Filter Tasks by Date" on the design team's pages. The range stays while they move between pages.
import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toISO } from '../lib/format.js'

const range = { from: '', to: '' }
export function useTaskDates() {
  const [, redraw] = useState(0)
  const set = (patch) => { Object.assign(range, patch); redraw((n) => n + 1) }
  const inRange = (day) => (!range.from || day >= range.from) && (!range.to || day <= range.to)
  return { ...range, set, inRange, ofTask: (r) => inRange(r.assignedDate || toISO(r.createdAt)) }
}

export default function TaskDates({ dates: { from, to, set } }) {
  const pick = (label, k, v, limit) => (
    <label className="sd-date mini date-pick"><span className="sd-date-l">{label}</span><span className="sd-date-v"><Icon name="cal" size={13} /><input type="date" className="sd-date-inp" value={v} {...limit} onChange={(e) => set({ [k]: e.target.value })} onClick={(e) => e.currentTarget.showPicker?.()} /></span></label>
  )
  return (
    <div className="panel" style={{ marginBottom: 18 }}>
      <div className="panel-body" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <span className="statc-i" style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--acc-soft)', color: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="cal" size={20} /></span>
        <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontWeight: 700 }}>Filter Tasks by Date</div><div className="page-sub">Select a custom date range</div></div>
        {pick('Start', 'from', from, { max: to || undefined })}
        {pick('End', 'to', to, { min: from || undefined })}
        {(from || to) && <button className="btn sm" onClick={() => set({ from: '', to: '' })}><Icon name="x" size={13} /> Clear Filter</button>}
      </div>
    </div>
  )
}
