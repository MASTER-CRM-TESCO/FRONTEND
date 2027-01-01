import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { ListState } from '../components/ListPage.jsx'
import { useApi } from '../live/useLive.js'
import { dmy, toISO, todayISO, uniq } from '../lib/format.js'
import { getSalesRole } from '../lib/role.js'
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
const RESCHEDULE = { Pending: { background: '#FEF3C7', color: '#92400E' }, Accepted: { background: '#DCFCE7', color: '#166534' }, Declined: { background: '#FEE2E2', color: '#991B1B' } }
const url = (a, step) => `/sales/appointments/${a._id}${step ? `/${step}` : ''}`

const isVisit = (a) => a.type === 'Site Visit'
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
// A manager's Visits tab is everything they go out for: site visits, and meetings the office gave
// them. The Appointment tab holds the ones they made themselves. The office sorts by type only.
const inVisits = (a, office) => isVisit(a) || (!office && !same(a.createdBy, a.manager))
const now = () => new Date().toTimeString().slice(0, 5)

function Moves({ a, n = 4 }) {
  const list = (a.rescheduleHistory || []).slice(-n)
  if (!list.length) return null
  return <div style={{ marginTop: 14 }}><div className="dlg-sec">Reschedule history</div>{list.map((h, i) => <p key={i} className="cell-sub" style={{ margin: '6px 0' }}>{dmy(h.oldDate)} ({h.oldTime}) to {dmy(h.newDate)} ({h.newTime}): {h.reason} · {h.by}{h.answer === 'Declined' ? ' · declined' : ''}</p>)}</div>
}
function reschedule(a) {
  formDialog({
    title: `Reschedule ${isVisit(a) ? 'Visit' : 'Appointment'}`, message: a.title, submitLabel: 'Confirm Reschedule', values: { date: toISO(a.date) >= todayISO() ? toISO(a.date) : '', timeStart: a.timeStart, timeEnd: a.timeEnd }, foot: <Moves a={a} />,
    fields: [
      { k: 'date', label: 'New Date', type: 'date', required: true, min: todayISO(), minMessage: 'The date cannot be in the past', wide: true },
      { k: 'timeStart', label: 'Start Time', type: 'time', required: true },
      { k: 'timeEnd', label: 'End Time', type: 'time', required: true, check: (t, v) => (t <= v.timeStart ? 'Must be after the start time' : '') },
      { k: 'reason', label: 'Reason for Reschedule', type: 'textarea', required: true, wide: true, placeholder: 'Why is this being rescheduled?' },
    ],
    onSubmit: async (v) => { await api.post(url(a, 'reschedule'), v); saved(`${a.type} rescheduled to ${dmy(v.date)}`) },
  })
}
function start(a) {
  const label = isVisit(a) ? 'Start Visit' : 'Start Appointment'
  formDialog({
    title: label, message: a.title, submitLabel: label, values: { googleLocation: a.location, startTime: now() },
    fields: [
      { k: 'googleLocation', label: 'Google Location URL / Address', wide: true, placeholder: 'Paste Google Maps link or enter location', help: 'Change the address here if the meeting is somewhere else.' },
      { k: 'startTime', label: 'Start Time', type: 'time', required: true, now: true, wide: true },
    ],
    onSubmit: async (v) => { await api.post(url(a, 'start'), v); saved(`${a.type} started`) },
  })
}
function complete(a) {
  const visit = isVisit(a), label = visit ? 'End Visit' : 'End Appointment'
  formDialog({
    title: `${label} Details`, message: a.title, submitLabel: label, module: 'sales', values: { designRequest: 'None' },
    fields: [
      { k: 'measurement', label: 'Measurement Note (Sq.ft)', type: 'textarea', wide: true, required: visit, placeholder: 'Enter measurement value in square feet' },
      { k: 'measurementImage', label: 'Measurement Image (Optional)', type: 'file', accept: 'image/*' },
      { k: 'siteImage', label: 'Site Image', type: 'file', accept: 'image/*', required: visit },
      { k: 'designRequest', label: 'Design Request', type: 'select', options: ['None', '2D', '3D', 'Both'] },
      { k: 'outcome', label: 'Remarks', type: 'textarea', wide: true, required: visit, placeholder: 'Enter feedback and remarks...' },
    ],
    onSubmit: async (v) => { await api.post(url(a, 'complete'), v); saved(`${a.type} completed`) },
  })
}
const decide = (a, decision) => act(() => api.post(url(a, 'reschedule-decision'), { decision }), decision === 'accept' ? 'Reschedule accepted' : 'Reschedule declined. The earlier date is kept.')
async function cancel(a) {
  if (await confirmDialog({ title: `Cancel this ${a.type.toLowerCase()}?`, message: `${a.title}, ${dmy(a.date)}. It stays in the list as cancelled.`, confirmLabel: 'Yes, cancel it', danger: true })) act(() => api.post(url(a, 'cancel')), `${a.type} cancelled`)
}

/* month calendar with a mark on days that have meetings; a click shows that day */
function Calendar({ items, day, onDay }) {
  const [m, setM] = useState(() => todayISO().slice(0, 7))
  const [y, mo] = m.split('-').map(Number)
  const first = new Date(y, mo - 1, 1).getDay(), n = new Date(y, mo, 0).getDate()
  const move = (d) => { const x = new Date(y, mo - 1 + d, 1); setM(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`) }
  const busy = new Set(items.map((a) => toISO(a.date)))
  return (
    <div className="panel sa-cal">
      <div className="panel-title" style={{ marginBottom: 12 }}>Calendar View</div>
      <div className="sa-cal-nav">
        <button className="pg" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <b>{new Date(y, mo - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
        <button className="pg" aria-label="Next month" onClick={() => move(1)}>›</button>
      </div>
      <div className="sa-cal-grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d} className="sa-cal-h">{d}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: n }, (_, i) => {
          const d = `${m}-${String(i + 1).padStart(2, '0')}`
          return <button key={d} className={'sa-cal-d' + (d === todayISO() ? ' today' : '') + (busy.has(d) ? ' busy' : '') + (d === day ? ' on' : '')} onClick={() => onDay(d === day ? '' : d)}>{i + 1}</button>
        })}
      </div>
    </div>
  )
}

export default function SalesAppointments() {
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi('/sales/appointments')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [mgr, setMgr] = useState('')
  const [tab, setTab] = useState(0)
  const all = data || []
  const office = getSalesRole() !== 'Sales Manager'
  const inView = all.filter((a) => (!from || toISO(a.date) >= from) && (!to || toISO(a.date) <= to) && (!mgr || a.manager === mgr))
  const appts = inView.filter((a) => inVisits(a, office) === (tab === 1))
    .sort((a, b) => (toISO(b.date) + (b.timeStart || '')).localeCompare(toISO(a.date) + (a.timeStart || '')))
  const live = inView.filter((a) => a.status !== 'Cancelled')
  const meets = live.filter((a) => !isVisit(a)), visits = live.filter(isVisit), done = (l) => l.filter((a) => a.status === 'Completed')
  const today = done(meets).filter((a) => a.completedAt && toISO(new Date(a.completedAt)) === todayISO()).length
  const TILES = [
    { label: 'Total Appointments', value: meets.length, sub: 'All scheduled appointments', icon: 'calcheck', color: '#4F46E5', bg: '#EEF4FF', border: '#C7D2FE' },
    { label: 'Total Visit Planned', value: visits.length, sub: 'Planned site visits', icon: 'pin', color: '#0EA5A5', bg: '#ECFEFF', border: '#A5F3FC' },
    { label: 'Completed Appointments', value: done(meets).length, sub: `+${today} Completed Today`, icon: 'checkcircle', color: '#22C55E', bg: '#ECFDF5', border: '#BBF7D0' },
    { label: 'Total Visit Completed', value: done(visits).length, sub: 'Successfully completed', icon: 'flag', color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A' },
  ]
  const day = from && from === to ? from : ''
  const pickDay = (d) => { setFrom(d); setTo(d) }
  const summary = [['Site Visits', `${visits.length} scheduled`], ['Appointments', `${meets.length} scheduled`], ['Pending', `${live.filter((a) => ['Waiting', 'Upcoming'].includes(a.status)).length} awaiting confirmation`], ['Completed', `${done(live).length} done`]]
  return (
    <div className="sa">
      <div className="sa-head">
        <h2 className="sa-title">Appointments &amp; Visits</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button data-edit className="btn" onClick={() => nav('/sales/schedule-appointment?type=visit')}><Icon name="pin" size={15} /> Create Visit Plan</button>
          <button data-edit className="sa-btn-primary" onClick={() => nav('/sales/schedule-appointment')}><Icon name="cal" size={16} /> Schedule Appointment</button>
        </div>
      </div>

      <div className="sa-tiles four">
        {TILES.map((t) => (
          <div key={t.label} className="sa-tile" style={{ background: t.bg, borderColor: t.border }}>
            <div className="sa-tile-top"><span className="sa-tile-l">{t.label}</span><Icon name={t.icon} size={18} color={t.color} /></div>
            <div><div className="sa-tile-v">{t.value}</div><span className="sa-tile-s">{t.sub}</span></div>
          </div>
        ))}
      </div>

      <div className="sa-filter">
        <div className="tabrow" style={{ margin: 0, marginRight: 'auto' }}>{['Appointment', 'Visits'].map((l, i) => { const n = inView.filter((a) => inVisits(a, office) === (i === 1)).length; return <button key={l} className={'tab' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>{l}{n ? <span className="tab-n">{n}</span> : null}</button> })}</div>
        <label className="sd-date date-pick"><span className="sd-date-l">From</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} /></span></label>
        <label className="sd-date date-pick"><span className="sd-date-l">To</span><span className="sd-date-v"><Icon name="cal" size={14} /><input type="date" className="sd-date-inp lg" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} /></span></label>
        <select className="sa-mgr" value={mgr} onChange={(e) => setMgr(e.target.value)}>
          <option value="">All Managers</option>
          {uniq(all.map((a) => a.manager)).map((m) => <option key={m}>{m}</option>)}
        </select>
        {(from || to || mgr) && <button className="btn sm" onClick={() => { setFrom(''); setTo(''); setMgr('') }}><Icon name="x" size={13} /> Clear</button>}
      </div>

      <div className="sa-divider" />

      <div className="sa-body">
      <div className="sa-list">
        {!appts.length && <ListState loading={loading} error={error} onRetry={reload} text={from || to || mgr ? 'No active records found for the selected filters.' : tab ? 'No visits yet. Click Create Visit Plan to add one.' : 'No appointments yet. Click Schedule Appointment to add one.'} />}
        {appts.map((a) => {
          const s = STATUS[a.status] || STATUS.Waiting
          const open = !['Completed', 'Cancelled'].includes(a.status)
          const word = isVisit(a) ? 'Visit' : 'Appointment'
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
                  {a.rescheduledAt && <span className="sa-status" style={RESCHEDULE[a.rescheduleStatus] || RESCHEDULE.Pending}>{a.rescheduleStatus === 'Pending' ? 'RESCHEDULE REQUEST' : a.rescheduleStatus ? `RESCHEDULE ${a.rescheduleStatus.toUpperCase()}` : 'RESCHEDULED'}</span>}
                </div>
                <div className="sa-meta">
                  <span><Icon name="user" size={12} /> {a.manager || 'Not assigned'}</span>
                  <span><Icon name="phone" size={12} /> {a.phone ? <a className="link" href={`tel:${a.phone.replace(/[^\d+]/g, '')}`}>{a.phone}</a> : '—'}</span>
                  <span><Icon name="pin" size={12} /> {a.location || '—'}</span>
                </div>
                {(a.rescheduleHistory || []).slice(-2).map((h, i) => <div className="sa-meta" key={i}><span>{h.answer === 'Declined' ? 'Declined move' : 'Rescheduled'} from {dmy(h.oldDate)} to {dmy(h.newDate)} ({h.newTime}) by {h.by}: {h.reason}</span></div>)}
                {a.startTime && <div className="sa-meta"><span><Icon name="clock" size={12} /> Start Time: {a.startTime}</span>{a.googleLocation && a.googleLocation !== a.location && <span><Icon name="pin" size={12} /> Changed Location: {/^https:\/\//.test(a.googleLocation) ? <a className="link" href={a.googleLocation} target="_blank" rel="noreferrer">Open map</a> : a.googleLocation}</span>}</div>}
                {a.status === 'Completed' && (a.measurement || a.outcome || a.siteImage || a.measurementImage) && <div className="sa-visit">
                  <b>{isVisit(a) ? 'Site Visit Details' : 'Appointment Details'}</b>
                  {a.measurement && <span>Measurement: {a.measurement}</span>}
                  {a.designRequest && a.designRequest !== 'None' && <span>Design Request: {a.designRequest}</span>}
                  {a.outcome && <span>Remarks: {a.outcome}</span>}
                  {a.measurementImage && <button className="link" onClick={() => openFile(a.measurementImage)}>Measurement image</button>}
                  {a.siteImage && <button className="link" onClick={() => openFile(a.siteImage)}>Site image</button>}
                </div>}
              </div>
              {open && <div data-edit className="sa-acts">
                {office && a.rescheduleStatus === 'Pending' && <><button className="sa-act sa-act-done" onClick={() => decide(a, 'accept')}>Accept</button><button className="sa-act" onClick={() => decide(a, 'decline')}>Decline</button></>}
                {a.status !== 'Started' ? <button className="sa-act sa-act-done" onClick={() => start(a)}>Start {word}</button> : <button className="sa-act sa-act-done" onClick={() => complete(a)}>End {word}</button>}
                {a.status !== 'Started' && <button className="sa-act" onClick={() => reschedule(a)}>Reschedule</button>}
                <button className="sa-act" onClick={() => nav(`/sales/schedule-appointment?id=${a._id}`)}>Edit</button>
                <button className="sa-act" onClick={() => cancel(a)}>Cancel</button>
              </div>}
              {a.status === 'Completed' && !isVisit(a) && a.leadId && <div data-edit className="sa-acts"><button className="sa-act" onClick={() => nav(`/sales/schedule-appointment?type=visit&lead=${a.leadId}`)}>Plan Site Visit</button></div>}
            </div>
          )
        })}
      </div>
      <aside>
        <Calendar items={all.filter((a) => a.status !== 'Cancelled' && (!mgr || a.manager === mgr))} day={day} onDay={pickDay} />
        <div className="panel sa-cal"><div className="panel-title" style={{ marginBottom: 6 }}>Quick Summary</div>{summary.map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v">{v}</span></div>)}</div>
      </aside>
      </div>
    </div>
  )
}
