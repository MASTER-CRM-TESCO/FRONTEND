import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { ListState } from '../components/ListPage.jsx'
import { useApi } from '../live/useLive.js'
import { dmy, toISO, todayISO, uniq } from '../lib/format.js'
import { openFile } from '../lib/files.js'

// Status pill styles — mirror the real Sales Coordinator Appointments page
const STATUS = {
  Upcoming: { bg: '#DBEAFE', color: '#1E40AF', label: 'UPCOMING' },
  Waiting: { bg: '#FEF3C7', color: '#92400E', label: 'WAITING' },
  Assigned: { bg: '#D1FAE5', color: '#065F46', label: 'ASSIGNED' },
  Completed: { bg: '#DCFCE7', color: '#166534', label: 'COMPLETED' },
  Started: { bg: '#EDE9FE', color: '#5B21B6', label: 'STARTED' },
  Cancelled: { bg: '#FEE2E2', color: '#991B1B', label: 'CANCELLED' },
}
const url = (a, step) => `/sales/appointments/${a._id}${step ? `/${step}` : ''}`

function reschedule(a) {
  formDialog({
    title: `Reschedule: ${a.title}`, submitLabel: 'Reschedule', values: { date: toISO(a.date) >= todayISO() ? toISO(a.date) : '', timeStart: a.timeStart, timeEnd: a.timeEnd },
    fields: [
      { k: 'date', label: 'New date', type: 'date', required: true, min: todayISO(), minMessage: 'The date cannot be in the past', wide: true },
      { k: 'timeStart', label: 'Start time', type: 'time', required: true },
      { k: 'timeEnd', label: 'End time', type: 'time', required: true, check: (t, v) => (t <= v.timeStart ? 'Must be after the start time' : '') },
      { k: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(a, 'reschedule'), v); saved(`${a.type} rescheduled to ${dmy(v.date)}`) },
  })
}
function complete(a) {
  const visit = a.type === 'Site Visit'
  formDialog({
    title: `Complete: ${a.title}`, submitLabel: 'Mark Complete', module: 'sales',
    fields: [
      { k: 'outcome', label: 'Meeting remarks', type: 'textarea', wide: true },
      { k: 'measurement', label: 'Measurement (sq ft)', type: 'amount', money: false },
      { k: 'designRequest', label: 'Design request', type: 'select', options: ['None', '2D Design', '3D Design', '2D & 3D Design'] },
      { k: 'siteImage', label: 'Site image', type: 'file', accept: 'image/*', required: visit, wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(a, 'complete'), v); saved(`${a.type} completed`) },
  })
}
async function cancel(a) {
  if (await confirmDialog({ title: `Cancel this ${a.type.toLowerCase()}?`, message: `${a.title}, ${dmy(a.date)}. It stays in the list as cancelled.`, confirmLabel: 'Yes, cancel it', danger: true })) act(() => api.post(url(a, 'cancel')), `${a.type} cancelled`)
}

export default function SalesAppointments() {
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi('/sales/appointments')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [mgr, setMgr] = useState('')
  const all = data || []
  const appts = all
    .filter((a) => (!from || toISO(a.date) >= from) && (!to || toISO(a.date) <= to) && (!mgr || a.manager === mgr))
    .sort((a, b) => (toISO(b.date) + (b.timeStart || '')).localeCompare(toISO(a.date) + (a.timeStart || '')))
  const live = appts.filter((a) => a.status !== 'Cancelled')
  const TILES = [
    { label: 'Total Appointments', value: live.length, sub: 'All scheduled appointments', icon: 'calcheck', color: '#4F46E5', bg: '#EEF4FF', border: '#C7D2FE' },
    { label: 'Completed Appointments', value: live.filter((a) => a.status === 'Completed').length, sub: 'Successfully completed', icon: 'checkcircle', color: '#22C55E', bg: '#ECFDF5', border: '#BBF7D0' },
  ]
  return (
    <div className="sa">
      <div className="sa-head">
        <h2 className="sa-title">Appointments</h2>
        <button className="sa-btn-primary" onClick={() => nav('/sales/schedule-appointment')}><Icon name="cal" size={16} /> Schedule Appointment</button>
      </div>

      <div className="sa-tiles">
        {TILES.map((t) => (
          <div key={t.label} className="sa-tile" style={{ background: t.bg, borderColor: t.border }}>
            <div className="sa-tile-top"><span className="sa-tile-l">{t.label}</span><Icon name={t.icon} size={18} color={t.color} /></div>
            <div><div className="sa-tile-v">{t.value}</div><span className="sa-tile-s">{t.sub}</span></div>
          </div>
        ))}
      </div>

      <div className="sa-filter">
        <label className="sd-date date-pick"><span className="sd-date-l">From</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} /></span></label>
        <label className="sd-date date-pick"><span className="sd-date-l">To</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} /></span></label>
        <select className="sa-mgr" value={mgr} onChange={(e) => setMgr(e.target.value)}>
          <option value="">All Managers</option>
          {uniq(all.map((a) => a.manager)).map((m) => <option key={m}>{m}</option>)}
        </select>
        {(from || to || mgr) && <button className="btn sm" onClick={() => { setFrom(''); setTo(''); setMgr('') }}><Icon name="x" size={13} /> Clear</button>}
      </div>

      <div className="sa-divider" />

      <div className="sa-list">
        {!appts.length && <ListState loading={loading} error={error} onRetry={reload} text={all.length ? 'No appointments match these filters.' : 'No appointments yet. Click Schedule Appointment to add one.'} />}
        {appts.map((a) => {
          const s = STATUS[a.status] || STATUS.Waiting
          const open = !['Completed', 'Cancelled'].includes(a.status)
          const last = (a.rescheduleHistory || []).at(-1)
          return (
            <div key={a._id} className="sa-card">
              <div className="sa-date">
                <div className="sa-date-d">{dmy(a.date)}</div>
                <div className="sa-date-t">{[a.timeStart, a.timeEnd].filter(Boolean).join(' - ')}</div>
              </div>
              <div className="sa-vdiv" />
              <div className="sa-info">
                <div className="sa-info-top">
                  <span className="sa-info-title">{a.title}</span>
                  {a.leadId && <span className="sa-lead" style={{ cursor: 'pointer' }} onClick={() => nav(`/sales/lead-management?open=${a.leadId}`)}>{a.leadId}</span>}
                  <span className="sa-status" style={{ background: s.bg, color: s.color }}>{s.label}</span>
                  <span className="sa-lead">{a.type}</span>
                </div>
                <div className="sa-meta">
                  <span><Icon name="user" size={12} /> {a.manager || 'Not assigned'}</span>
                  <span><Icon name="phone" size={12} /> {a.phone || '—'}</span>
                  <span><Icon name="pin" size={12} /> {a.location || '—'}</span>
                  {a.siteImage && <span className="link" onClick={() => openFile(a.siteImage)}><Icon name="image" size={12} /> Site image</span>}
                </div>
                {last && <div className="sa-meta"><span>Moved from {dmy(last.oldDate)} by {last.by}: {last.reason}</span></div>}
                {a.outcome && <div className="sa-meta"><span>{a.outcome}</span></div>}
              </div>
              {open && <div className="sa-acts" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 270 }}>
                {a.status !== 'Started' && <button className="sa-act" onClick={() => act(() => api.post(url(a, 'start')), `${a.type} started`)}>Start</button>}
                <button className="sa-act sa-act-done" onClick={() => complete(a)}>Mark Complete</button>
                <button className="sa-act" onClick={() => reschedule(a)}>Reschedule</button>
                <button className="sa-act" onClick={() => nav(`/sales/schedule-appointment?id=${a._id}`)}>Edit</button>
                <button className="sa-act" onClick={() => cancel(a)}>Cancel</button>
              </div>}
              {a.status === 'Completed' && a.type !== 'Site Visit' && a.leadId && <div className="sa-acts"><button className="sa-act" onClick={() => nav(`/sales/schedule-appointment?type=visit&lead=${a.leadId}`)}>Plan Site Visit</button></div>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
