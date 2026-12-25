import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { createAt } from '../lib/crudApi.js'
import { refreshLive } from '../live/useLive.js'
import { pickFile } from '../lib/pickFile.js'

const WORK = ['Site Surveying', 'Site Marking', 'Soil Excavation', 'Foundation Work', 'Flooring Work', 'Fabrication Work', 'Painting', 'Erection Work', 'Sheet Measurement', 'Sheet Installation']
const inp = { border: '1px solid var(--line)', borderRadius: 10, height: 46, padding: '0 14px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 14 }

function Chips({ value, onToggle }) {
  return (
    <div className="chip-row" style={{ flexWrap: 'wrap' }}>
      {WORK.map(w => <button type="button" key={w} className={'chip-opt' + (value.includes(w) ? ' on' : '')} onClick={() => onToggle(w)}>{w}</button>)}
    </div>
  )
}

export default function ExecutionSubmitUpdate() {
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
  const [today1, setToday1] = useState([])
  const [tom, setTom] = useState([])
  const [f, setF] = useState({ site: '', todayNotes: '', workCompleted: '', tomNotes: '', material: '', materialStatus: 'Required', projectStatus: 'Work In Progress', issues: '', remarks: '' })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  const bind = (k) => ({ value: f[k], onChange: e => set(k, e.target.value) })
  const tog = (set) => (w) => set(v => v.includes(w) ? v.filter(x => x !== w) : [...v, w])

  async function submit() {
    if (!f.site || f.site.startsWith('—')) { toast('Please select a site / project', 'error'); return }
    if (!today1.length) { toast("Select at least one of today's work items", 'error'); return }
    setBusy(true)
    const res = await createAt('/execution/daily-reports', {
      engineerName: 'MUGESH', siteName: f.site, projectName: f.site, date: today,
      todaysWork: today1, notes: f.todayNotes, workCompleted: f.workCompleted,
      tomorrowPlan: tom, materialRequired: f.material, materialStatus: f.materialStatus,
      status: f.projectStatus, issues: f.issues, remarks: f.remarks,
    })
    setBusy(false)
    if (res.ok) {
      toast('Daily update submitted')
      setToday1([]); setTom([]); setF({ site: '', todayNotes: '', workCompleted: '', tomNotes: '', material: '', materialStatus: 'Required', projectStatus: 'Work In Progress', issues: '', remarks: '' })
      refreshLive()
    } else toast(`Could not submit: ${res.error}`, 'error')
  }

  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Daily Site Update</div><div className="page-sub">You can submit updates for multiple sites today</div></div>
      </div>
      <div className="panel"><div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <div className="field"><label>Engineer Name</label><input value="MUGESH" disabled style={{ background: 'var(--soft)' }} /></div>
          <div className="field"><label>Report Date</label><input value={today} disabled style={{ background: 'var(--soft)' }} /></div>
        </div>
        <div className="field"><label>Site / Project Name<span className="req">*</span></label><select style={inp} {...bind('site')}><option value="">— Select site —</option><option>fghj — wertyu</option><option>PEB — SAMPLE</option></select></div>

        <div><label className="auth-l">Today's Work<span className="req">*</span></label><Chips value={today1} onToggle={tog(setToday1)} /></div>
        <div className="field"><label>Today's Work – Notes (optional)</label><textarea rows={3} placeholder="Any extra detail about today's work" {...bind('todayNotes')} /></div>
        <div className="field"><label>Work Completed Today</label><textarea rows={3} {...bind('workCompleted')} /></div>

        <div><label className="auth-l">Tomorrow's Work Plan</label><Chips value={tom} onToggle={tog(setTom)} /></div>
        <div className="field"><label>Tomorrow's Plan – Notes (optional)</label><textarea rows={3} placeholder="Any extra detail about tomorrow's plan" {...bind('tomNotes')} /></div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <div className="field"><label>Material Required</label><input placeholder="e.g. MS Flat, Fabric" {...bind('material')} /></div>
          <div className="field"><label>Material Status</label><select style={inp} {...bind('materialStatus')}><option>Required</option><option>Ordered</option><option>Delivered</option></select></div>
        </div>
        <div className="field" style={{ maxWidth: 420 }}><label>Project Status</label><select style={inp} {...bind('projectStatus')}><option>Not Started</option><option>Work In Progress</option><option>On Hold</option><option>Completed</option><option>Delayed</option></select></div>
        <div className="field"><label>Issues or Challenges</label><textarea rows={3} {...bind('issues')} /></div>
        <div className="field"><label>Additional Remarks</label><textarea rows={3} {...bind('remarks')} /></div>

        <div>
          <label className="auth-l">Site Visit Photos (0/20)</label>
          <div style={{ display: 'flex', gap: 14 }}>
            {[['camera', 'Camera'], ['image', 'Gallery']].map(([ic, t]) => (
              <button key={t} type="button" className="btn" onClick={() => pickFile((file) => toast(`${file.name} attached`), 'image/*')} style={{ flexDirection: 'column', width: 120, height: 92, border: '1px dashed var(--line)', background: 'var(--soft)', gap: 6 }}><Icon name={ic === 'camera' ? 'image' : 'image'} size={22} /> {t}</button>
            ))}
          </div>
        </div>

        <button className="btn pri auth-btn" disabled={busy} onClick={submit}><Icon name="send" size={15} color="#fff" /> {busy ? 'Submitting…' : 'Submit Update'}</button>
      </div></div>
    </>
  )
}
