// The work schedule of one project: details, activities, notes; save it and print it.
import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { api } from '../lib/api.js'
import { act } from '../lib/act.js'
import { toast } from '../lib/toast.jsx'
import { todayISO } from '../lib/format.js'
import { withDays, printSchedule } from '../lib/schedulePrint.js'

const inp = { border: '1px solid var(--line)', borderRadius: 8, height: 38, padding: '0 10px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 13.5 }
const DEFAULT_NOTES = [
  'Schedule is subject to timely site clearance and uninterrupted access to the work area.',
  'Sundays are excluded from the working day count. Duration is calculated on working days only.',
  'All activities are sequential; each activity commences only on completion of the preceding one.',
  'Any delay in material supply, adverse weather, power failure or client-side hold will extend the schedule accordingly.',
  'Safety measures and PPE compliance are mandatory for all personnel throughout the execution period.',
]
const blank = () => ({ activity: '', description: '', start: '', end: '', remarks: '' })
const META = [
  ['subtitle', 'Sub-title (e.g. Fabric Structure — 950 Sq.ft)', 'Structure type — area'], ['totalArea', 'Total Area', '950 Sq.ft'], ['scopeOfWork', 'Scope of Work'], ['scheduleRef', 'Schedule Ref'],
  ['dateOfIssue', 'Date of Issue', 'date'], ['revision', 'Revision'], ['startDate', 'Start Date', 'date'], ['completion', 'Completion (auto from last activity if blank)', 'date'],
]
const pickDay = (e) => e.currentTarget.showPicker?.()

export default function ScheduleEditor({ project, readOnly }) {
  const old = project.workSchedule || {}
  const [f, setF] = useState({
    subtitle: '', totalArea: project.size || '', scopeOfWork: project.scope || '', scheduleRef: `TS/WS/${todayISO().slice(0, 4)}/001`, dateOfIssue: todayISO(), revision: 'R0', startDate: project.startDate || '', completion: '',
    ...old, activities: old.activities?.length ? old.activities : [{ ...blank(), activity: 'Structure Erection' }], notes: old.savedAt ? old.notes || [] : DEFAULT_NOTES,
  })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const setAct = (i, k, v) => set('activities', f.activities.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const rows = withDays(f.activities)
  const auto = rows.map((r, i) => (f.activities[i].remarks ? '' : r.remarks))

  async function save() {
    const bad = f.activities.find((a) => a.start && a.end && a.end < a.start)
    if (bad) { toast(`${bad.activity || 'An activity'}: the end date is before the start date.`, 'error'); return }
    setBusy(true)
    await act(() => api.put(`/execution/projects/${project.id}/work-schedule`, { ...f, activities: rows }), 'Work schedule saved')
    setBusy(false)
  }
  return (
    <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <div className="acct-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', marginBottom: 6 }}>
        {META.map(([k, label, ph]) => <div className="field" key={k}><label>{label}</label>{ph === 'date' ? <input type="date" value={f[k] || ''} onClick={pickDay} onChange={(e) => set(k, e.target.value)} /> : <input value={f[k] || ''} placeholder={ph} onChange={(e) => set(k, e.target.value)} />}</div>)}
      </div>
      <div className="panel-head" style={{ padding: '12px 0', borderBottom: 'none' }}>
        <div className="panel-title" style={{ fontSize: 15 }}><Icon name="cal" size={15} /> Schedule of Activities</div>
        <button className="btn" onClick={() => set('activities', [...f.activities, blank()])}><Icon name="plus" size={14} /> Add activity</button>
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr>{['#', 'Activity', 'Description / Scope', 'Start', 'End', 'Days', 'Remarks', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {f.activities.map((a, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td><input value={a.activity} onChange={(e) => setAct(i, 'activity', e.target.value)} placeholder="Structure Erection" style={{ ...inp, minWidth: 130 }} /></td>
                <td><input value={a.description} onChange={(e) => setAct(i, 'description', e.target.value)} placeholder="Erection, alignment & fixing…" style={{ ...inp, minWidth: 150 }} /></td>
                <td><input type="date" value={a.start} onClick={pickDay} onChange={(e) => setAct(i, 'start', e.target.value)} style={inp} /></td>
                <td><input type="date" value={a.end} onClick={pickDay} onChange={(e) => setAct(i, 'end', e.target.value)} style={inp} /></td>
                <td style={{ fontWeight: 700 }}>{rows[i].days || '—'}</td>
                <td><input value={a.remarks} onChange={(e) => setAct(i, 'remarks', e.target.value)} placeholder={auto[i] || 'auto'} style={{ ...inp, minWidth: 110 }} /></td>
                <td><button className="icon-btn" title="Remove" onClick={() => set('activities', f.activities.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button></td>
              </tr>
            ))}
            <tr><td /><td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, color: 'var(--mut)' }}>Total Duration</td><td style={{ fontWeight: 800 }}>{rows.reduce((s, r) => s + r.days, 0)}</td><td colSpan={2} className="mut">working days</td></tr>
          </tbody>
        </table>
      </div>
      <div className="panel-head" style={{ padding: '14px 0 10px', borderBottom: 'none' }}>
        <div className="panel-title" style={{ fontSize: 15 }}>Notes &amp; Conditions</div>
        <button className="btn" onClick={() => set('notes', [...f.notes, ''])}><Icon name="plus" size={14} /> Add note</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {f.notes.map((n, i) => (
          <div key={i} style={{ display: 'flex', gap: 8 }}>
            <input value={n} onChange={(e) => set('notes', f.notes.map((x, j) => (j === i ? e.target.value : x)))} style={{ ...inp, flex: 1, borderRadius: 10, height: 44, padding: '0 14px' }} />
            <button className="icon-btn" title="Remove" onClick={() => set('notes', f.notes.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {!readOnly && <button className="btn pri" disabled={busy} onClick={save}><Icon name="doc" size={14} color="#fff" /> {busy ? 'Saving…' : 'Save Schedule'}</button>}
        <button className="btn" onClick={() => printSchedule(project, f)}><Icon name="download" size={14} /> Download / Print Work Schedule</button>
      </div>
    </fieldset>
  )
}
