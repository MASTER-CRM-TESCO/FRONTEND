import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'
import { act } from '../lib/act.js'
import { uploadFile } from '../lib/files.js'
import { dmy, todayISO } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState } from '../components/ListPage.jsx'
import Photos from '../components/Photos.jsx'
import { X_STATUS, MAT_STATUS, mine } from '../lists/execution.jsx'

const WORK = ['Site Surveying', 'Site Marking', 'Soil Excavation', 'Foundation Work', 'Flooring Work', 'Fabrication Work', 'Painting', 'Erection Work', 'Sheet Measurement', 'Sheet Installation']
const MAX_PHOTOS = 20
const inp = { border: '1px solid var(--line)', borderRadius: 10, height: 46, padding: '0 14px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 14 }
const two = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 18 }
const EMPTY = { projectId: '', notes: '', workCompleted: '', tomorrowNotes: '', materialRequired: '', materialStatus: 'Required', status: '', issues: '', remarks: '', todaysWork: [], tomorrowPlan: [], photos: [] }

function Chips({ value, onToggle }) {
  return (
    <div className="chip-row" style={{ flexWrap: 'wrap' }}>
      {WORK.map((w) => <button type="button" key={w} className={'chip-opt' + (value.includes(w) ? ' on' : '')} onClick={() => onToggle(w)}>{w}</button>)}
    </div>
  )
}

export default function ExecutionSubmitUpdate() {
  const [params] = useSearchParams()
  const { data, loading, error, reload } = useApi('/execution/projects')
  const sites = (data || []).filter((p) => mine(p.engineerName) && p.status !== 'Completed')
  const [f, setF] = useState({ ...EMPTY, projectId: params.get('project') || '' })
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sent, setSent] = useState(null)
  const site = sites.find((p) => p.id === f.projectId)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const bind = (k) => ({ value: f[k], onChange: (e) => set(k, e.target.value) })
  const tog = (k) => (w) => set(k, f[k].includes(w) ? f[k].filter((x) => x !== w) : [...f[k], w])

  async function addPhotos(e) {
    const files = [...e.target.files]
    e.target.value = ''
    const room = MAX_PHOTOS - f.photos.length
    if (files.length > room) toast(`Only ${MAX_PHOTOS} photos can be added to one update.`, 'error')
    setUploading(true)
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith('image/')) { toast(`${file.name} is not a photo.`, 'error'); continue }
      try { const ref = await uploadFile('execution', file); setF((s) => ({ ...s, photos: [...s.photos, ref] })) } catch (x) { toast(x.message, 'error') }
    }
    setUploading(false)
  }

  async function submit() {
    if (!site) { toast('Please select a site / project', 'error'); return }
    if (!f.todaysWork.length && !f.notes.trim() && !f.workCompleted.trim()) { toast("Select today's work or write what was done", 'error'); return }
    setBusy(true)
    const ok = await act(() => api.post('/execution/daily-reports', { ...f, status: f.status || site.status }), 'Daily update submitted')
    setBusy(false)
    if (ok) { setSent({ id: ok.data.id, site: site.projectName, photos: f.photos.length, projectId: site.id }); setF(EMPTY); window.scrollTo(0, 0) }
  }

  const left = sites.filter((p) => !p.updatedToday && p.id !== sent?.projectId)
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Daily Site Update</div><div className="page-sub">You can submit updates for multiple sites today</div></div>
      </div>
      {sent && (
        <div role="status" style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', borderRadius: 12, padding: '14px 16px', marginBottom: 16, lineHeight: 1.7 }}>
          <b>Update for {sent.site} submitted{sent.photos ? ` with ${sent.photos} photo(s)` : ''}.</b> <Link to={`/execution/my-updates?open=${sent.id}`} style={{ color: 'inherit', textDecoration: 'underline', fontWeight: 600 }}>View submitted update</Link>
          {left.length > 0 && <div>Still pending today: {left.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<button style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }} onClick={() => set('projectId', p.id)}>{p.projectName}</button></span>)}</div>}
        </div>
      )}
      {!sites.length ? <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="No active site is assigned to you." /></div> : (
        <div className="panel"><div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={two}>
            <div className="field"><label>Engineer Name</label><input value={personIn('execution')?.name || ''} disabled style={{ background: 'var(--soft)' }} /></div>
            <div className="field"><label>Report Date</label><input value={dmy(todayISO())} disabled style={{ background: 'var(--soft)' }} /></div>
          </div>
          <div className="field"><label>Site / Project Name<span className="req">*</span></label><select style={inp} {...bind('projectId')}><option value="">— Select site —</option>{sites.map((p) => <option key={p.id} value={p.id}>{p.projectName}{p.location ? ` – ${p.location}` : ''}{p.updatedToday ? ' ✓ updated today' : ''}</option>)}</select></div>
          {site?.instructions && <div style={{ background: '#fdf6e3', color: '#3f3a2a', border: '1px solid #f1e3b6', borderRadius: 10, padding: '12px 14px', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>📌 <b>Instructions:</b> {site.instructions}</div>}

          <div><label className="auth-l">Today's Work<span className="req">*</span></label><Chips value={f.todaysWork} onToggle={tog('todaysWork')} /></div>
          <div className="field"><label>Today's Work – Notes (optional)</label><textarea rows={3} placeholder="Any extra detail about today's work" {...bind('notes')} /></div>
          <div className="field"><label>Work Completed Today</label><textarea rows={3} {...bind('workCompleted')} /></div>

          <div><label className="auth-l">Tomorrow's Work Plan</label><Chips value={f.tomorrowPlan} onToggle={tog('tomorrowPlan')} /></div>
          <div className="field"><label>Tomorrow's Plan – Notes (optional)</label><textarea rows={3} placeholder="Any extra detail about tomorrow's plan" {...bind('tomorrowNotes')} /></div>

          <div style={two}>
            <div className="field"><label>Material Required</label><input placeholder="e.g. MS Flat, Fabric" {...bind('materialRequired')} /></div>
            <div className="field"><label>Material Status</label><select style={inp} disabled={!f.materialRequired.trim()} {...bind('materialStatus')}>{MAT_STATUS.map(([s]) => <option key={s}>{s}</option>)}</select></div>
          </div>
          <div className="field" style={{ maxWidth: 420 }}><label>Project Status</label><select style={inp} value={f.status || site?.status || 'Work In Progress'} onChange={(e) => set('status', e.target.value)}>{X_STATUS.map(([s]) => <option key={s}>{s}</option>)}</select></div>
          <div className="field"><label>Issues or Challenges</label><textarea rows={3} {...bind('issues')} /></div>
          <div className="field"><label>Additional Remarks</label><textarea rows={3} {...bind('remarks')} /></div>

          <div>
            <label className="auth-l">Site Visit Photos ({f.photos.length}/{MAX_PHOTOS})</label>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              {['Camera', 'Gallery'].map((t) => (
                <label key={t} className="btn" style={{ flexDirection: 'column', width: 120, height: 92, border: '1px dashed var(--line)', background: 'var(--soft)', gap: 6, cursor: 'pointer' }}>
                  <Icon name="image" size={22} /> {uploading ? 'Uploading…' : t}
                  <input type="file" accept="image/*" multiple={t === 'Gallery'} capture={t === 'Camera' ? 'environment' : undefined} disabled={uploading || f.photos.length >= MAX_PHOTOS} onChange={addPhotos} style={{ display: 'none' }} />
                </label>
              ))}
              <Photos list={f.photos} onRemove={(i) => set('photos', f.photos.filter((_, j) => j !== i))} />
            </div>
          </div>

          <button className="btn pri auth-btn" disabled={busy || uploading} onClick={submit}><Icon name="send" size={15} color="#fff" /> {busy ? 'Submitting…' : 'Submit Update'}</button>
        </div></div>
      )}
    </>
  )
}
