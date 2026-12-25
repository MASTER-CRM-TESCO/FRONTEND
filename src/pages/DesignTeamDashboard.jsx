import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { pickFile } from '../lib/pickFile.js'
import { createAt } from '../lib/crudApi.js'
import { refreshLive } from '../live/useLive.js'

const uploadForRow = (r) => pickFile(async (file) => {
  const res = await createAt('/design/documents', { name: file.name, projectName: r[2], category: 'Uploads', version: 'v1', uploadedBy: 'Design Team', uploadDate: new Date().toISOString().slice(0, 10) })
  if (res.ok) { toast(`Uploaded ${file.name}`); refreshLive() } else toast(res.error || 'Upload failed', 'info')
})

/* [label, value, sub (colored), note, icon, tint] */
const CARDS = [
  ['Assigned Design', '8', '3 Urgent', 'Needs drafting', 'inbox', '#6366f1'],
  ['In Progress', '3', 'Active draft', 'Drawing on board', 'clock', '#2563eb'],
  ['Waiting Review', '0', 'Awaiting Head', 'Submittals sent', 'doc', '#f59e0b'],
  ['Revision Needed', '0', 'Needs fix', 'Head feedback', 'alert', '#ef4444'],
  ['Approved Designs', '5', 'Fully ready', 'Release to site', 'checkcircle', '#16a34a'],
]

const REQS = [
  ['REQ-2026-021', 'TENSILE', 'TENSILE (AREA-3)', '3D Render', ['Urgent', 'red'], '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-020', 'TENSILE', 'TENSILE (AREA-2)', '3D Render', ['Urgent', 'red'], '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-015', 'TENSILE', 'TENSILE ROOFING', '3D Render', ['Medium', 'gray'], '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-014', 'TENSILE ROOFING', 'TENSILE', '3D Render', ['High', 'amber'], '2026-11-15', ['Approved', 'green']],
  ['REQ-2026-012', 'GI_TUFF', 'GI_ROOFING', '3D Render', ['Urgent', 'red'], '2026-11-13', ['Approved', 'green']],
]

const SUBMITTALS = [
  ['SIDHARTH (TENSILE) 3D.pdf', 'TENSILE · 2D Drawing', 'Submitted: 2026-11-17 09:54', 'Revision Requested', '#b45309'],
  ['SRIKANTH PONAMARAVATI.pdf', 'TENSILE · 3D Structural Model', 'Submitted: 2026-11-17 04:59', 'Approved by Head', '#15803d'],
  ['sherbin yesudhas (TENSILE).skp', 'TENSILE ROOFING · 2D Drawing', 'Submitted: 2026-11-16 09:45', 'Approved by Head', '#15803d'],
  ['HARI TENNIS COURT.pdf', 'TENSILE ROOFING · 2D Drawing', 'Submitted: 2026-11-16 04:37', 'Approved by Head', '#15803d'],
]

function Stat({ d }) {
  const [label, val, sub, note, icon, c] = d
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24' }}>
      <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
      <div className="statc-v">{val}</div>
      <div className="statc-s" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ color: c, fontWeight: 700 }}>{sub}</span><span>{note}</span>
      </div>
    </div>
  )
}

export default function DesignTeamDashboard() {
  const [q, setQ] = useState('')
  const shown = REQS.filter(r => (r[0] + ' ' + r[1] + ' ' + r[2]).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Design Team Dashboard</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>Yasar Arafath A · Design Engineer</b></div>
        </div>
      </div>

      {/* filter by date */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span className="statc-i" style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--acc-soft)', color: 'var(--acc)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="cal" size={20} /></span>
          <div style={{ flex: 1, minWidth: 180 }}><div style={{ fontWeight: 700 }}>Filter Tasks by Date</div><div className="page-sub">Select custom date range or use quick presets</div></div>
          <label className="sd-date mini date-pick"><span className="sd-date-l">Start</span><span className="sd-date-v"><Icon name="cal" size={13} /><input type="date" className="sd-date-inp" onClick={e => e.currentTarget.showPicker?.()} /></span></label>
          <label className="sd-date mini date-pick"><span className="sd-date-l">End</span><span className="sd-date-v"><Icon name="cal" size={13} /><input type="date" className="sd-date-inp" onClick={e => e.currentTarget.showPicker?.()} /></span></label>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', marginBottom: 18 }}>
        {CARDS.map((d, i) => <Stat d={d} key={i} />)}
      </div>

      {/* requirements list */}
      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <div><div className="panel-title">Design Requirements List</div><div className="page-sub">Requirements received from Design Head</div></div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="tb-search" style={{ maxWidth: 220 }}><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search tasks…" /></div>
            <button className="link" style={{ background: 'none', border: 0 }}>View All (8) ›</button>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['REQ ID / Project', 'Service / Scope', 'Priority', 'Due Date', 'Status', 'Actions'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i}>
                  <td><span className="u-txt"><span className="u-nm">{r[0]}</span><span className="cell-sub">{r[1]}</span></span></td>
                  <td><span className="u-txt"><span className="u-nm">{r[2]}</span><span className="cell-sub">{r[3]}</span></span></td>
                  <td><Tag text={r[4][0]} kind={r[4][1]} /></td>
                  <td>{r[5]}</td>
                  <td><Tag text={r[6][0]} kind={r[6][1]} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn sm" onClick={() => toast(`${r[2]} — ${r[3]}`, 'info')}>Specs</button>
                      <button className="btn pri sm" onClick={() => uploadForRow(r)}><Icon name="upload" size={13} color="#fff" /> Upload</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* recent submittals */}
      <div className="panel">
        <div className="panel-head">
          <div className="panel-title">Recent File Submittals</div>
          <button className="link" style={{ background: 'none', border: 0 }}>View All (25) ›</button>
        </div>
        <div className="panel-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {SUBMITTALS.map((s, i) => (
            <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 16, background: 'var(--soft)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ color: 'var(--acc)' }}>{s[0]}</b><span className="tag t-gray">v1.0</span></div>
              <div className="page-sub" style={{ margin: '6px 0' }}>{s[1]}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
                <span className="mut">{s[2]}</span><span style={{ color: s[4], fontWeight: 700 }}>{s[3]}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
