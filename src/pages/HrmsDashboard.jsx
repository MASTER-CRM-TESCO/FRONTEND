import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import '../styles/hrms.css'

/* small self-contained donut matching the HRMS pie */
function Donut({ data, total, centerNum, centerLbl }) {
  const size = 150, r = 50, sw = 20, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r
  let off = 0
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: 150, height: 150 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={sw} />
      {data.map((d, i) => {
        const len = C * d.value / total
        const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color} strokeWidth={sw}
          strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="butt" />
        off += len; return el
      })}
      <text x={cx} y={cy - 1} textAnchor="middle" fontSize="20" fontWeight="800" fill="#16a34a">{centerNum}</text>
      <text x={cx} y={cy + 16} textAnchor="middle" fontSize="10" fill="#64748b">{centerLbl}</text>
    </svg>
  )
}

const DEPTS = [
  { name: 'Software Development', color: '#43a047', value: 34, present: 28 },
  { name: 'Execution', color: '#3b82f6', value: 42, present: 31 },
  { name: 'Sales', color: '#8b5cf6', value: 26, present: 22 },
  { name: 'Design', color: '#f59e0b', value: 14, present: 11 },
  { name: 'Digital Marketing', color: '#14b8a6', value: 8, present: 6 },
  { name: 'Finance', color: '#ef4444', value: 4, present: 3 },
]

export default function HrmsDashboard() {
  const nav = useNavigate()
  const go = s => nav(`/hrms/${s}`)

  const today = new Date()
  const y = today.getFullYear(), m = today.getMonth(), todayD = today.getDate()
  const monthLabel = today.toLocaleString('default', { month: 'long', year: 'numeric' })
  const grid = useMemo(() => {
    const first = new Date(y, m, 1).getDay()
    const dim = new Date(y, m + 1, 0).getDate()
    const g = []
    for (let i = 0; i < first; i++) g.push(null)
    for (let d = 1; d <= dim; d++) g.push(d)
    return g
  }, [y, m])

  const STAT = [
    { label: 'Total Employees', value: '128', trend: '+4', up: true, sub: 'active roster', icon: 'users', color: '#43a047', bg: '#e8f5e9', to: 'employees' },
    { label: 'Present', value: '101', trend: 'Dec 22', up: true, sub: 'checked in today', icon: 'checkcircle', color: '#16a34a', bg: '#f0fdf4', to: 'attendance' },
    { label: 'Absent', value: '27', trend: 'Dec 22', up: false, sub: 'not checked in', icon: 'xcircle', color: '#dc2626', bg: '#fef2f2', to: 'attendance' },
    { label: 'Late', value: '6', trend: 'Dec 22', up: false, sub: 'after cut-off', icon: 'clock', color: '#d97706', bg: '#fffbeb', to: 'attendance' },
    { label: 'Half Day', value: '2', trend: 'Dec 22', up: false, sub: 'worked < 5 h', icon: 'clock', color: '#7c3aed', bg: '#f5f3ff', to: 'attendance' },
  ]
  const CAL = [
    { lbl: 'Present', num: 101, color: '#16a34a', bg: '#f0fdf4' },
    { lbl: 'Late', num: 6, color: '#d97706', bg: '#fffbeb' },
    { lbl: 'Absent', num: 27, color: '#dc2626', bg: '#fef2f2' },
    { lbl: 'Perm', num: 3, color: '#6b7280', bg: '#f8fafc' },
  ]
  const present = DEPTS.filter(d => d.present > 0)
  const presentTotal = present.reduce((s, d) => s + d.present, 0)
  const headTotal = DEPTS.reduce((s, d) => s + d.value, 0)
  const QA = [
    { label: 'Add Employee', icon: 'plus', color: '#43a047', bg: '#f0fdf4', to: 'new-employee' },
    { label: 'Run Payroll', icon: 'doc', color: '#2563eb', bg: '#eff6ff', to: 'payroll' },
    { label: 'Complaints', icon: 'pin', color: '#8b5cf6', bg: '#f5f3ff', to: 'complaint-register' },
    { label: 'Approvals', icon: 'checkcircle', color: '#f97316', bg: '#fff7ed', to: 'approvals' },
    { label: 'Assets', icon: 'cube', color: '#0ea5e9', bg: '#e0f2fe', to: 'assets' },
  ]

  return (
    <div className="hrms-scope">
      {/* stat cards */}
      <div className="stats-row">
        {STAT.map((s, i) => (
          <div className="stat-card clk" key={i} onClick={() => go(s.to)}>
            <div className="stat-card-top">
              <div className="stat-icon-wrap" style={{ background: s.bg }}><Icon name={s.icon} size={20} color={s.color} /></div>
              <div className={`stat-trend-badge ${s.up ? 'up' : 'down'}`}>{s.trend}</div>
            </div>
            <div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-sub">{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* middle row: calendar + overview */}
      <div className="middle-row">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Attendance &amp; Leave</div>
              <div className="card-subtitle">{monthLabel}</div>
            </div>
            <select className="h-select" style={{ height: 34 }}><option>{monthLabel}</option></select>
          </div>
          <div className="mini-calendar">
            <div className="cal-grid">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="cal-dow">{d}</div>)}
              {grid.map((d, i) => (
                <div key={i} className={`cal-day ${!d ? 'empty' : ''} ${d === todayD ? 'today' : ''}`}>{d || ''}</div>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', margin: '18px 0 2px', textTransform: 'uppercase', letterSpacing: .4 }}>Live · Today</div>
          <div className="cal-stats">
            {CAL.map(s => (
              <div className="cal-stat" key={s.lbl} style={{ background: s.bg }}>
                <span className="cal-stat-num" style={{ color: s.color }}>{s.num}</span>
                <span className="cal-stat-lbl">{s.lbl}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Employee Overview</div>
              <div className="card-subtitle">Present today · all departments</div>
            </div>
            <span className="card-action" onClick={() => go('attendance')}>View attendance <Icon name="chev" size={13} /></span>
          </div>
          <div className="donut-wrap">
            <Donut data={present.map(d => ({ color: d.color, value: d.present }))} total={presentTotal} centerNum={presentTotal} centerLbl="Present Today" />
            <div className="donut-legend-list">
              {present.map(d => (
                <div key={d.name}>
                  <div className="donut-legend-item">
                    <div className="donut-legend-left"><div className="donut-legend-dot" style={{ background: d.color }} />{d.name}</div>
                    <span className="donut-legend-count">{d.present}</span>
                  </div>
                  <div className="donut-bar-bg"><div className="donut-bar-fill" style={{ width: `${(d.present / presentTotal * 100).toFixed(1)}%`, background: d.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* secondary row: live tracking teaser + dept headcounts */}
      <div className="dash-secondary">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '16px 20px', marginBottom: 0, borderBottom: '1px solid var(--h-line)' }}>
            <div>
              <div className="card-title">Live Tracking</div>
              <div className="card-subtitle">Field staff · last known location</div>
            </div>
            <span className="card-action" onClick={() => go('live-tracking')}>Open map <Icon name="chev" size={13} /></span>
          </div>
          <div style={{ position: 'relative', height: 230, background: 'linear-gradient(135deg,#eef2f0,#e8f5e9,#eff6ff)' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#e2e8f0 1px,transparent 1px),linear-gradient(90deg,#e2e8f0 1px,transparent 1px)', backgroundSize: '32px 32px', opacity: .6 }} />
            {[['28%', '34%', '#43a047'], ['55%', '58%', '#3b82f6'], ['72%', '40%', '#f59e0b'], ['42%', '70%', '#ef4444']].map(([l, t, c], i) => (
              <span key={i} style={{ position: 'absolute', left: l, top: t }}>
                <span style={{ display: 'block', width: 16, height: 16, borderRadius: '50%', background: c, border: '3px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,.25)' }} />
              </span>
            ))}
            <div style={{ position: 'absolute', left: 16, bottom: 16, background: '#fff', borderRadius: 10, padding: '8px 12px', boxShadow: '0 2px 8px rgba(0,0,0,.12)', fontSize: 12, fontWeight: 700, display: 'flex', gap: 14 }}>
              <span style={{ color: '#16a34a' }}>● 24 active</span>
              <span style={{ color: '#64748b' }}>● 6 idle</span>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '16px 20px', marginBottom: 0, borderBottom: '1px solid var(--h-line)' }}>
            <div>
              <div className="card-title">Department Headcounts</div>
              <div className="card-subtitle">Active employees per department</div>
            </div>
            <span className="card-action" onClick={() => go('department')}>Manage <Icon name="chev" size={13} /></span>
          </div>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {DEPTS.map(d => (
              <div key={d.name}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color }} />{d.name}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 800 }}>{d.value}</span>
                </div>
                <div className="dept-bar-bg"><div className="dept-bar-fill" style={{ width: `${(d.value / headTotal * 100).toFixed(1)}%`, background: d.color }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* quick actions */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Quick Actions</div>
            <div className="card-subtitle">Jump to the most-used HR tasks</div>
          </div>
        </div>
        <div className="quick-actions-row">
          {QA.map((q, i) => (
            <button key={i} className="quick-action-btn" onClick={() => go(q.to)}>
              <div className="quick-action-icon" style={{ background: q.bg, color: q.color }}><Icon name={q.icon} size={20} color={q.color} /></div>
              {q.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
