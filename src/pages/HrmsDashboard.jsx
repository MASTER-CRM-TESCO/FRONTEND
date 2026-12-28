import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import { todayISO, monthName } from '../lib/format.js'
import { CalGrid, MonthSelect, monthNow } from './hrms/kit.jsx'
import TrackMap from './hrms/TrackMap.jsx'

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

const COLORS = ['#43a047', '#3b82f6', '#8b5cf6', '#f59e0b', '#14b8a6', '#ef4444', '#0ea5e9', '#ec4899']
const PENDING = { leaves: ['leave requests', 'approvals'], allowances: ['allowance claims', 'allowance'], attendance: ['attendance requests', 'approvals?tab=attendance'], complaints: ['open complaints', 'complaint-register'] }

export default function HrmsDashboard() {
  const nav = useNavigate()
  const go = s => nav(`/hrms/${s}`)
  const [month, setMonth] = useState(monthNow()), [day, setDay] = useState(todayISO())
  const { data: d, loading, error, reload } = useApi(`/hrms/dashboard?date=${day}`)
  if (!d) return <div className="hrms-scope"><div className="card"><ListState loading={loading} error={error} onRetry={reload} /></div></div>

  const c = d.counts, isToday = day === todayISO()
  const label = new Date(`${day}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const at = (show) => `attendance?date=${day}&show=${show}`
  const STAT = [
    { label: 'Total Employees', value: d.totalEmployees, trend: `+${d.joinedThisMonth} this month`, up: true, sub: 'active roster', icon: 'users', color: '#43a047', bg: '#e8f5e9', to: 'employees' },
    { label: 'Present', value: c.present, trend: label, up: true, sub: d.holiday ? 'holiday' : isToday ? 'checked in today' : 'checked in', icon: 'checkcircle', color: '#16a34a', bg: '#f0fdf4', to: at('present') },
    { label: 'Absent', value: c.absent, trend: label, up: false, sub: 'not checked in', icon: 'xcircle', color: '#dc2626', bg: '#fef2f2', to: at('absent') },
    { label: 'Late', value: c.late, trend: label, up: false, sub: 'after cut-off', icon: 'clock', color: '#d97706', bg: '#fffbeb', to: at('late') },
    { label: 'Half Day', value: c.halfDay, trend: label, up: false, sub: 'worked < 6.5 h', icon: 'clock', color: '#7c3aed', bg: '#f5f3ff', to: `attendance?date=${day}` },
  ]
  const CAL = [
    { lbl: 'Present', num: c.present, color: '#16a34a', bg: '#f0fdf4' },
    { lbl: 'Absent', num: c.absent, color: '#dc2626', bg: '#fef2f2' },
    { lbl: 'Perm', num: c.permission, color: '#6b7280', bg: '#f8fafc' },
  ]
  const depts = d.departments.map((x, i) => ({ ...x, color: COLORS[i % COLORS.length] }))
  const present = depts.filter(x => x.present > 0)
  const presentTotal = present.reduce((s, x) => s + x.present, 0)
  const waiting = Object.entries(PENDING).filter(([k]) => d.pending[k] > 0)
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
              <div className="card-subtitle">{monthName(month.month, month.year)}</div>
            </div>
            <MonthSelect value={month} onChange={setMonth} count={2} style={{ height: 34 }} aria-label="Month" />
          </div>
          <CalGrid month={month} selected={day} onSelect={(x) => x <= todayISO() && setDay(x)} />
          <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', margin: '18px 0 2px', textTransform: 'uppercase', letterSpacing: .4 }}>{isToday ? 'Live · Today' : <>{label} <button type="button" className="link" style={{ textTransform: 'none', marginLeft: 6 }} onClick={() => { setDay(todayISO()); setMonth(monthNow()) }}>Back to today</button></>}</div>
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
              <div className="card-subtitle">Present {isToday ? 'today' : `on ${label}`} · all departments</div>
            </div>
            <span className="card-action" onClick={() => go(`attendance?date=${day}`)}>View attendance <Icon name="chev" size={13} /></span>
          </div>
          <div className="donut-wrap">
            <Donut data={present.map(d => ({ color: d.color, value: d.present }))} total={presentTotal || 1} centerNum={presentTotal} centerLbl={isToday ? 'Present Today' : 'Present'} />
            <div className="donut-legend-list">
              {!present.length && <span className="h-emp-sub">Nobody has checked in{isToday ? ' yet' : ''}.</span>}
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
          <TrackMap points={d.live.points} height={230} labels={false} note={d.live.points.length ? '' : 'Nobody is sharing a position right now.'} legend={<><span style={{ color: '#16a34a' }}>● {d.live.active} active</span><span style={{ color: '#64748b' }}>● {d.live.idle} idle</span></>} />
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
            {depts.map(x => (
              <div key={x.name}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: x.color }} />{x.name}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 800 }}>{x.count}</span>
                </div>
                <div className="dept-bar-bg"><div className="dept-bar-fill" style={{ width: `${(x.count / (d.totalEmployees || 1) * 100).toFixed(1)}%`, background: x.color }} /></div>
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
            <div className="card-subtitle">{waiting.length ? <>Waiting for you: {waiting.map(([k, [l, to]], i) => <span key={k}>{i > 0 && ', '}<button type="button" className="link" onClick={() => go(to)}>{d.pending[k]} {l}</button></span>)}</> : 'Jump to the most-used HR tasks'}</div>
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
