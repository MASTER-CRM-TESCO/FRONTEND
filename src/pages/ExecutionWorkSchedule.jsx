import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { exportCsv } from '../lib/exportCsv.js'

const PROJECTS = ['— Choose a project —', 'PEB — SAMPLE', 'tensile — suresh', 'TENSILE — EXAMPLE', 'fghj — wertyu']
const DEFAULT_NOTES = [
  'Schedule is subject to timely site clearance and uninterrupted access to the work area.',
  'Sundays are excluded from the working day count. Duration is calculated on working days only.',
  'All activities are sequential; each activity commences only on completion of the preceding one.',
  'Any delay in material supply, adverse weather, power failure or client-side hold will extend the schedule accordingly.',
  'Safety measures and PPE compliance are mandatory for all personnel throughout the execution period.',
]

export default function ExecutionWorkSchedule() {
  const [tab, setTab] = useState('build')
  const [proj, setProj] = useState('— Choose a project —')
  const [acts, setActs] = useState([{ name: 'Structure Erection', desc: '', start: '', end: '', remarks: '' }])
  const [notes, setNotes] = useState(DEFAULT_NOTES)
  const picked = proj !== '— Choose a project —'

  const setAct = (i, k, v) => setActs(a => a.map((x, j) => j === i ? { ...x, [k]: v } : x))
  const addAct = () => setActs(a => [...a, { name: '', desc: '', start: '', end: '', remarks: '' }])
  const delAct = i => setActs(a => a.filter((_, j) => j !== i))

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Work Schedule</div>
          <div className="page-sub">Share work schedules with team members, or build a project schedule</div>
        </div>
      </div>

      <div className="tabrow" style={{ marginBottom: 16 }}>
        <button className={'tab' + (tab === 'build' ? ' on' : '')} onClick={() => setTab('build')}>Build project schedule</button>
        <button className={'tab' + (tab === 'share' ? ' on' : '')} onClick={() => setTab('share')}>Share with team members</button>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-body">
          <label className="auth-l">Select a project</label>
          <select className="sel full" style={{ width: '100%', height: 46, padding: '0 14px', border: '1px solid var(--line)', borderRadius: 10, background: 'var(--card)' }} value={proj} onChange={e => setProj(e.target.value)}>
            {PROJECTS.map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {!picked ? (
        <div className="panel"><div className="empty" style={{ padding: '48px 0' }}><Icon name="cal" size={32} /><p>Select a project to build its work schedule<br /><span className="mut" style={{ fontWeight: 400 }}>Choose a project above to add activities and generate the schedule.</span></p></div></div>
      ) : (
        <div className="panel">
          <div className="panel-body">
            <div className="acct-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 6 }}>
              <div className="field"><label>Sub-title (e.g. Fabric Structure — 950 Sq.ft)</label><input placeholder="Structure type — area" /></div>
              <div className="field"><label>Total Area</label><input placeholder="950 Sq.ft" /></div>
              <div className="field"><label>Scope of Work</label><input defaultValue={`${proj.split(' — ')[0]} · Design: 3D`} /></div>
              <div className="field"><label>Schedule Ref</label><input defaultValue="TS/WS/2026/001" /></div>
              <div className="field"><label>Date of Issue</label><input type="date" defaultValue="2026-12-22" onClick={e => e.currentTarget.showPicker?.()} /></div>
              <div className="field"><label>Revision</label><input defaultValue="R0" /></div>
              <div className="field"><label>Start Date</label><input type="date" defaultValue="2026-11-20" onClick={e => e.currentTarget.showPicker?.()} /></div>
              <div className="field"><label>Completion (auto from last activity if blank)</label><input type="date" onClick={e => e.currentTarget.showPicker?.()} /></div>
            </div>

            <div className="panel-head" style={{ padding: '12px 0', borderBottom: 'none' }}>
              <div className="panel-title" style={{ fontSize: 15 }}><Icon name="cal" size={15} /> Schedule of Activities</div>
              <button className="btn" onClick={addAct}><Icon name="plus" size={14} /> Add activity</button>
            </div>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr>{['#', 'Activity', 'Description / Scope', 'Start', 'End', 'Days', 'Remarks', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
                <tbody>
                  {acts.map((a, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><input value={a.name} onChange={e => setAct(i, 'name', e.target.value)} placeholder="Activity" style={inp} /></td>
                      <td><input value={a.desc} onChange={e => setAct(i, 'desc', e.target.value)} placeholder="Erection, alignment & fixing…" style={inp} /></td>
                      <td><input type="date" value={a.start} onChange={e => setAct(i, 'start', e.target.value)} onClick={e => e.currentTarget.showPicker?.()} style={inp} /></td>
                      <td><input type="date" value={a.end} onChange={e => setAct(i, 'end', e.target.value)} onClick={e => e.currentTarget.showPicker?.()} style={inp} /></td>
                      <td className="mut">—</td>
                      <td><input value={a.remarks} onChange={e => setAct(i, 'remarks', e.target.value)} placeholder="auto" style={inp} /></td>
                      <td><button className="icon-btn" onClick={() => delAct(i)}><Icon name="trash" size={14} /></button></td>
                    </tr>
                  ))}
                  <tr><td /><td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, color: 'var(--mut)' }}>Total Duration</td><td style={{ fontWeight: 800 }}>0</td><td colSpan={2} className="mut">working days</td></tr>
                </tbody>
              </table>
            </div>

            <div className="panel-head" style={{ padding: '14px 0 10px', borderBottom: 'none' }}>
              <div className="panel-title" style={{ fontSize: 15 }}>Notes &amp; Conditions</div>
              <button className="btn" onClick={() => setNotes(n => [...n, ''])}><Icon name="plus" size={14} /> Add note</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              {notes.map((n, i) => (
                <div key={i} style={{ display: 'flex', gap: 8 }}>
                  <input value={n} onChange={e => setNotes(ns => ns.map((x, j) => j === i ? e.target.value : x))} style={{ ...inp, flex: 1, border: '1px solid var(--line)', borderRadius: 10, height: 44, padding: '0 14px' }} />
                  <button className="icon-btn" onClick={() => setNotes(ns => ns.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn pri" onClick={() => { try { localStorage.setItem('exec-ws-' + proj, JSON.stringify({ acts, notes })) } catch { /* noop */ } toast('Work schedule saved') }}><Icon name="doc" size={14} color="#fff" /> Save Schedule</button>
              <button className="btn" onClick={() => exportCsv('work-schedule', ['#', 'Activity', 'Description', 'Start', 'End', 'Remarks'], acts.map((a, i) => [i + 1, a.name, a.desc, a.start, a.end, a.remarks]))}><Icon name="download" size={14} /> Download / Print Work Schedule</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

const inp = { border: '1px solid var(--line)', borderRadius: 8, height: 38, padding: '0 10px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 13.5 }
