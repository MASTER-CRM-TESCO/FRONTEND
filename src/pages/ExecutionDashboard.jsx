import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api.js'
import { Panel, Table, Avatar } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { getExecRole } from '../lib/role.js'
import ExecutionTeamDashboard from './ExecutionTeamDashboard.jsx'

/* [label, value, sub (colored), note, icon, tint] */
const CARDS = [
  ['Total Projects', '5', 'All sites', 'Projects', 'folder', '#6366f1'],
  ['Completed Projects', '0', 'Delivered', 'Done', 'checkcircle', '#16a34a'],
  ['Projects In Progress', '5', 'Active', 'On site', 'wrench', '#0d9488'],
]

const HANDOVERS = [
  ['HO-2026-010', 'Tensile fabric structure – add-on to the PEB roofing order (same site)', 'Sholinghur', 'Mr. John Prabhakaran – Tensile add-on', '₹90,000', '18 Dec 2026, 03:04 pm'],
  ['HO-2026-009', 'Tensile fabric roofing with GI rain-water gutter – work completed; final value revised', 'Thoraipakkam / Karapakkam, Chennai', 'Mr. Saravanan (Saravanan Residence)', '₹1,05,022', '18 Dec 2026, 03:03 pm'],
  ['HO-2026-008', '8 mm clear compact polycarbonate roofing (canopy) on MS structure', 'Tirupati, Andhra Pradesh', 'Mr. Balakumar (Muni Bala Kumar Pavuluri)', '₹3,46,684', '17 Dec 2026, 06:16 pm'],
]

const PENDING = [['tensile', 'SURESH'], ['fghj', 'MUGESH'], ['PEB', 'SATHISH'], ['TENSILE', 'SATHISH'], ['PEB', 'SATHISH']]
const MATERIAL = [
  ['tensile', 'cement', 'SURESH · 19-11-2026'], ['PEB', 'Cement', 'MUGESH · 17-11-2026'],
  ['TENSILE', 'Fabric', 'SATHISH · 02-12-2026'], ['PEB', 'Steel 90*40*3mm-2nos', '—'], ['fghj', '20 sheets', '—'],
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

export default function ExecutionDashboard() {
  if (getExecRole() === 'Execution Team') return <ExecutionTeamDashboard />
  const nav = useNavigate()
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
  // Live KPI overlay from the backend (falls back to static when unreachable).
  const [cards, setCards] = useState(CARDS)
  useEffect(() => {
    let a = true
    api.get('/execution/dashboard').then((r) => {
      if (!a || !r || !r.success) return
      const m = { 'Total Projects': r.projects.total, 'Completed Projects': r.projects.completed, 'Projects In Progress': r.projects.inProgress }
      setCards(CARDS.map((c) => (c[0] in m && m[c[0]] != null ? [c[0], String(m[c[0]]), ...c.slice(2)] : c)))
    }).catch(() => {})
    return () => { a = false }
  }, [])
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">Tesco Structures Execution Workspace · Logged in as <b>Vimal · Execution Head</b> · Today {today}</div>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 18 }}>
        {cards.map((d, i) => <Stat d={d} key={i} />)}
      </div>

      <Panel title="Handovers from Sales — pending review (5)" right={<button className="link" style={{ background: 'none', border: 0 }} onClick={() => nav('/execution/handovers')}>Open Handovers ›</button>}>
        <Table cols={['Reference', 'Project', 'Client', 'Value', 'From (Sales)', 'Received', 'Action']} rows={HANDOVERS.map(h => [
          <b>{h[0]}</b>,
          <span className="u-txt"><span className="u-nm" style={{ whiteSpace: 'normal' }}>{h[1]}</span><span className="cell-sub">{h[2]}</span></span>,
          h[3], h[4], <Avatar name="Saleem Khan A" />, h[5],
          <button className="btn pri sm" onClick={() => nav('/execution/handovers')}>Review ›</button>,
        ])} />
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title="Today's Site Updates" right={<button className="link" style={{ background: 'none', border: 0 }} onClick={() => nav('/execution/daily-reports')}>Open in Daily Reports ›</button>}>
        <div className="empty" style={{ padding: '34px 0' }}><Icon name="pin" size={28} /><p>No updates submitted yet today.<br /><span className="mut" style={{ fontWeight: 400 }}>Updates appear here as engineers submit them from site.</span></p></div>
      </Panel>

      <div style={{ height: 18 }} />
      <div className="grid g-2" style={{ gridTemplateColumns: '1fr 1fr', gap: 18, display: 'grid' }}>
        <Panel title="Pending Daily Updates (5)">
          <div className="panel-body" style={{ padding: 0 }}>
            {PENDING.map(([p, e], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: i < PENDING.length - 1 ? '1px solid var(--line2)' : 'none' }}>
                <button className="link" style={{ background: 'none', border: 0 }} onClick={() => nav('/execution/daily-updates')}>{p}</button>
                <span style={{ fontWeight: 700, color: 'var(--mut)' }}>{e}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Open Material Requirements (5)">
          <div className="panel-body" style={{ padding: 0 }}>
            {MATERIAL.map(([p, m, meta], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, padding: '14px 18px', borderBottom: i < MATERIAL.length - 1 ? '1px solid var(--line2)' : 'none' }}>
                <div><button className="link" style={{ background: 'none', border: 0, display: 'block' }} onClick={() => nav('/execution/material-requests')}>{p}</button><span className="cell-sub">{m}</span></div>
                <div style={{ textAlign: 'right' }}><span className="tag t-red" style={{ fontSize: 11 }}>Required</span><div className="cell-sub" style={{ marginTop: 4 }}>{meta}</div></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  )
}
