import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'

// Status pill styles — mirror the real Sales Coordinator Appointments page
const STATUS = {
  Upcoming: { bg: '#DBEAFE', color: '#1E40AF', label: 'UPCOMING' },
  Waiting: { bg: '#FEF3C7', color: '#92400E', label: 'WAITING' },
  Assigned: { bg: '#D1FAE5', color: '#065F46', label: 'ASSIGNED' },
  Completed: { bg: '#DCFCE7', color: '#166534', label: 'COMPLETED' },
  Started: { bg: '#EDE9FE', color: '#5B21B6', label: 'STARTED' },
}

const APPTS = [
  { id: 1, date: '23-Dec-2026', start: '11:30 AM', end: '12:30 PM', title: 'Hosur Marriage Hall — Site Visit', lead: 'LD-1771', status: 'Upcoming', manager: 'Thariq', phone: '9003xxxxxx', location: 'Hosur site' },
  { id: 2, date: '24-Dec-2026', start: '04:00 PM', end: '05:00 PM', title: 'Nikhil Kumar — PEB Discussion', lead: 'LD-1760', status: 'Upcoming', manager: 'Agsal', phone: '7708xxxxxx', location: 'Client office, Bengaluru' },
  { id: 3, date: '21-Dec-2026', start: '10:00 AM', end: '11:00 AM', title: 'Rasha Karambaya — Measurement', lead: 'LD-1754', status: 'Completed', manager: 'Madhan', phone: '9500xxxxxx', location: 'Salem' },
  { id: 4, date: '20-Dec-2026', start: '02:30 PM', end: '03:30 PM', title: 'SMI Industries — Tensile Review', lead: 'LD-1775', status: 'Started', manager: 'Saravanan', phone: '9842xxxxxx', location: 'Hosur' },
]

const MANAGERS = ['All Managers', 'Thariq', 'Madhan', 'Agsal', 'Saravanan']

const TILES = [
  { label: 'Total Appointments', value: '8', sub: 'All scheduled appointments', icon: 'calcheck', color: '#4F46E5', bg: '#EEF4FF', border: '#C7D2FE' },
  { label: 'Completed Appointments', value: '1', sub: 'Successfully completed', icon: 'checkcircle', color: '#22C55E', bg: '#ECFDF5', border: '#BBF7D0' },
]

export default function SalesAppointments() {
  const [from, setFrom] = useState('2026-11-21')
  const [to, setTo] = useState('2026-12-21')
  const [mgr, setMgr] = useState('All Managers')
  const [appts, setAppts] = useState(APPTS)
  // Live data from the backend when reachable; otherwise the static sample list.
  useEffect(() => {
    let active = true
    api.get('/sales/appointments')
      .then((r) => { if (active && r && r.success && r.data.length) setAppts(r.data.map((a, i) => ({ id: a._id || i, date: a.date, start: a.timeStart, end: a.timeEnd, title: a.title, lead: a.leadId, status: a.status, manager: a.manager, phone: a.phone, location: a.location }))) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  return (
    <div className="sa">
      {/* Header */}
      <div className="sa-head">
        <h2 className="sa-title">Appointments</h2>
        <button className="sa-btn-primary"><Icon name="cal" size={16} /> Schedule Appointment</button>
      </div>

      {/* Stat cards */}
      <div className="sa-tiles">
        {TILES.map(t => (
          <div key={t.label} className="sa-tile" style={{ background: t.bg, borderColor: t.border }}>
            <div className="sa-tile-top"><span className="sa-tile-l">{t.label}</span><Icon name={t.icon} size={18} color={t.color} /></div>
            <div><div className="sa-tile-v">{t.value}</div><span className="sa-tile-s">{t.sub}</span></div>
          </div>
        ))}
      </div>

      {/* Filter row */}
      <div className="sa-filter">
        <label className="sd-date date-pick"><span className="sd-date-l">From</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={from} max={to} onChange={e => setFrom(e.target.value)} onClick={e => e.currentTarget.showPicker?.()} /></span></label>
        <label className="sd-date date-pick"><span className="sd-date-l">To</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={to} min={from} onChange={e => setTo(e.target.value)} onClick={e => e.currentTarget.showPicker?.()} /></span></label>
        <select className="sa-mgr" value={mgr} onChange={e => setMgr(e.target.value)}>
          {MANAGERS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="sa-divider" />

      {/* Appointment cards */}
      <div className="sa-list">
        {appts.map(a => {
          const s = STATUS[a.status] || STATUS.Waiting
          return (
            <div key={a.id} className="sa-card">
              <div className="sa-date">
                <div className="sa-date-d">{a.date}</div>
                <div className="sa-date-t">{a.start} - {a.end}</div>
              </div>
              <div className="sa-vdiv" />
              <div className="sa-info">
                <div className="sa-info-top">
                  <span className="sa-info-title">{a.title}</span>
                  <span className="sa-lead">{a.lead}</span>
                  <span className="sa-status" style={{ background: s.bg, color: s.color }}>{s.label}</span>
                </div>
                <div className="sa-meta">
                  <span><Icon name="user" size={12} /> {a.manager}</span>
                  <span><Icon name="phone" size={12} /> {a.phone}</span>
                  <span><Icon name="pin" size={12} /> {a.location}</span>
                </div>
              </div>
              <div className="sa-acts">
                <button className="sa-act">Reschedule</button>
                {a.status !== 'Completed' && <button className="sa-act sa-act-done">Mark Complete</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
