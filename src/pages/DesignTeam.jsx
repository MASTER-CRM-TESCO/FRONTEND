import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag, avColor } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { useLiveRows } from '../live/useLive.js'
import { designerRows } from '../live/design.js'
import { exportCsv } from '../lib/exportCsv.js'

const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const TILES = [
  ['Pending Assignment', '3', 'Allocating', '#f59e0b', 'userx'],
  ['Active Projects', '6', 'In production', '#2563eb', 'clock'],
  ['Pending Review', '0', 'Drawing submittals', '#7c3aed', 'alert'],
  ['Completed', '9', 'Approved drawings', '#16a34a', 'checkcircle'],
]

const DESIGNERS = [
  { name: 'Sathya', role: 'PEB Detailer', exp: '1', avail: 'Available', active: 0, review: 0, revisions: 0, completed: 0, activeRows: [], doneRows: [] },
  { name: 'Karthick M', role: 'Structural Engineer', exp: '6', avail: 'Available', active: 0, review: 0, revisions: 0, completed: 0, activeRows: [], doneRows: [] },
  {
    name: 'Parthiban A', role: 'Structural Design Engineer', exp: '4', avail: 'Busy', active: 4, review: 0, revisions: 0, completed: 4,
    activeRows: [
      ['REQ-2026-023', 'Comfort Modulars PEB Factory', 'PEB', 'GA + Structural', '11 Dec 2026', ['In Progress', 'blue']],
      ['REQ-2026-018', 'AVR Warehouse', 'PEB', 'Working Drawings', '02 Jan 2027', ['In Progress', 'blue']],
      ['REQ-2026-016', 'Hosur Cold Storage', 'Cold Storage', 'Foundation Plan', '28 Dec 2026', ['Assigned', 'teal']],
      ['REQ-2026-012', 'Zenith Mezzanine', 'PEB', 'Anchor-bolt Layout', '05 Jan 2027', ['Assigned', 'teal']],
    ],
    doneRows: [
      ['REQ-2026-009', 'Tensile Canopy · BSH', 'Other', '18 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-007', 'Tensile Canopy · BSH', 'PEB', '12 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-004', 'Sunrise G+4', 'PEB', '04 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-002', 'Greenfield Shed', 'PEB', '28 Oct 2026', ['Approved', 'green']],
    ],
  },
  {
    name: 'Yasar Arafath', role: 'Design Engineer', exp: '3', avail: 'Busy', active: 3, review: 0, revisions: 0, completed: 5,
    activeRows: [
      ['REQ-2026-021', 'Tensile Canopy · Sidharth', 'Other', '3D Exterior Render', '24 Dec 2026', ['In Progress', 'blue']],
      ['REQ-2026-020', 'Tensile Canopy · Sidharth', 'Other', '3D Render', '28 Dec 2026', ['In Progress', 'blue']],
      ['REQ-2026-019', 'Tensile Canopy · Sidharth', 'Other', '2D + 3D', '30 Dec 2026', ['Assigned', 'teal']],
    ],
    doneRows: [
      ['REQ-2026-014', 'Tensile Roofing', 'Other', '20 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-011', 'GI Tuff Shed', 'Other', '16 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-008', 'Warehouse · Krishnan', 'PEB', '14 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-005', 'Comfort Interiors', 'Other', '06 Nov 2026', ['Approved', 'green']],
      ['REQ-2026-003', 'Zenith Facade', 'Other', '30 Oct 2026', ['Approved', 'green']],
    ],
  },
]

function Profile({ d, onBack }) {
  const c = avColor(d.name)
  const metrics = [['Active Assignments', d.active], ['Completed Assignments', d.completed], ['Pending Review', d.review]]
  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn" onClick={onBack}><Icon name="chev" size={14} style={{ transform: 'rotate(180deg)' }} /> Back to Team</button>
          <div className="page-title" style={{ margin: 0 }}>{d.name} – Profile &amp; Metrics</div>
        </div>
        <Tag text={d.avail} kind={d.avail === 'Available' ? 'green' : 'amber'} />
      </div>

      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <div className="panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', justifyContent: 'center' }}>
          <span style={{ width: 86, height: 86, borderRadius: '50%', background: c, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 30, marginBottom: 16 }}>{initials(d.name)}</span>
          <div style={{ fontSize: 15 }}><b>Role:</b> {d.role}</div>
          <div style={{ fontSize: 15, marginTop: 6 }}><b>Experience:</b> {d.exp}</div>
        </div>
        <div>
          <div className="sec-hd"><Icon name="chart" size={15} /> Performance Analytics</div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
            {metrics.map(([l, v], i) => (
              <div className="statc" key={i} style={{ background: 'var(--soft)' }}>
                <div className="statc-l">{l}</div>
                <div className="statc-v" style={{ marginTop: 8 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="sec-hd"><Icon name="clock" size={15} /> Active Assignments</div>
      <div className="panel" style={{ marginBottom: 18 }}>
        {d.activeRows.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Project ID', 'Project Name', 'Type', 'Drawing Task', 'Due Date', 'Status'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>{d.activeRows.map((r, i) => (
              <tr key={i}><td style={{ fontWeight: 600 }}>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td><Tag text={r[5][0]} kind={r[5][1]} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="empty" style={{ padding: '30px 0' }}><Icon name="inbox" size={26} /><p>No active assignments.</p></div>}
      </div>

      <div className="sec-hd"><Icon name="checkcircle" size={15} /> Completed Assignments</div>
      <div className="panel">
        {d.doneRows.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Project ID', 'Project Name', 'Type', 'Approved On', 'Status'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>{d.doneRows.map((r, i) => (
              <tr key={i}><td style={{ fontWeight: 600 }}>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td><Tag text={r[4][0]} kind={r[4][1]} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="empty" style={{ padding: '30px 0' }}><Icon name="inbox" size={26} /><p>No completed assignments yet.</p></div>}
      </div>
    </>
  )
}

export default function DesignTeam() {
  const nav = useNavigate()
  const [sel, setSel] = useState(null)
  const [q, setQ] = useState('')
  const designers = useLiveRows('/design/designers', designerRows, DESIGNERS)
  if (sel != null) return <Profile d={designers[sel]} onBack={() => setSel(null)} />

  const shown = designers.map((d, i) => ({ d, i })).filter(({ d }) => d.name.toLowerCase().includes(q.trim().toLowerCase()) || d.role.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Design Team</div>
          <div className="page-sub">Designers, workloads and delivery metrics</div>
        </div>
        <div className="ph-actions">
          <button className="btn" onClick={() => exportCsv('design-team', ['Designer', 'Role', 'Current Tasks', 'Pending Review', 'Revisions', 'Completed'], designers.map(d => [d.name, d.role, d.active, d.review, d.revisions, d.completed]))}><Icon name="download" size={14} /> Export</button>
          <button className="btn pri" onClick={() => nav('/design/add-designer')}><Icon name="plus" size={15} color="#fff" /> Add Designer</button>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 18 }}>
        {TILES.map(([l, v, sub, c, ic], i) => (
          <div className="statc" key={i} style={{ background: c + '12', borderColor: c + '24' }}>
            <div className="statc-top"><span className="statc-l">{l}</span><span className="statc-i" style={{ color: c }}><Icon name={ic} size={18} color={c} /></span></div>
            <div className="statc-v">{v}</div>
            <div className="statc-s">{sub}</div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search design team…" /></div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{['Designer', 'Role', 'Current Tasks', 'Pending Review', 'Revisions', 'Completed', 'Action'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map(({ d, i }) => (
                <tr key={i}>
                  <td><span className="u"><span className="av-sm" style={{ background: avColor(d.name) }}>{initials(d.name)}</span>{d.name}</span></td>
                  <td>{d.role}</td>
                  <td>{d.active} Active</td>
                  <td>{d.review}</td>
                  <td>{d.revisions}</td>
                  <td>{d.completed}</td>
                  <td><button className="link" style={{ background: 'none', border: 0 }} onClick={() => setSel(i)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
