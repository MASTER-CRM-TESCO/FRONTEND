import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { api } from '../lib/api.js'
import { createAt } from '../lib/crudApi.js'
import { refreshLive } from '../live/useLive.js'
import { exportCsv } from '../lib/exportCsv.js'

const PRIORITY_COLOR = { Urgent: 'red', High: 'amber', Medium: 'gray', Low: 'blue' }

const inp = { border: '1px solid var(--line)', borderRadius: 8, height: 40, padding: '0 11px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 13.5 }
const L = ({ children }) => <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: .5, textTransform: 'uppercase', color: 'var(--faint)', marginBottom: 4 }}>{children}</div>

const PROJECTS = [
  { name: 'PEB', client: 'SAMPLE', loc: 'CHENNAI', eng: 'SATHISH', priority: ['Urgent', 'red'], status: 'Work In Progress', value: '₹50,000', start: '18-11-2026', due: '30-11-2026', updates: 1, ho: 'HO-2026-001', assigned: '02-12-2026', overdue: true },
  { name: 'PEB', client: 'SAMPLE', loc: 'CHENNAI', eng: 'SATHISH', priority: ['Urgent', 'red'], status: 'Work In Progress', value: '₹80,000', start: '17-12-2026', due: '05-01-2027', updates: 0, ho: 'HO-2026-002', assigned: '17-12-2026' },
  { name: 'tensile', client: 'suresh', loc: 'ecr', eng: 'SURESH', priority: ['High', 'amber'], status: 'Work In Progress', value: '₹1,05,022', start: '19-11-2026', due: '31-01-2027', updates: 2, ho: 'HO-2026-003', assigned: '19-11-2026' },
  { name: 'TENSILE', client: 'EXAMPLE', loc: 'TRICHY', eng: 'SATHISH', priority: ['High', 'amber'], status: 'Work In Progress', value: '₹3,46,684', start: '02-12-2026', due: '30-11-2026', updates: 0, ho: 'HO-2026-008', assigned: '02-12-2026', overdue: true },
  { name: 'fghj', client: 'wertyu', loc: 'fghj', eng: 'MUGESH', priority: ['Medium', 'gray'], status: 'Work In Progress', value: '₹90,000', start: '17-12-2026', due: '29-01-2027', updates: 1, ho: 'HO-2026-010', assigned: '17-12-2026' },
]

const TABS = [['daily-updates', 'Daily Updates (1)'], ['site-photos', 'Site Photos (1)'], ['daily-tasks', 'Daily Tasks (0)'], ['materials', 'Materials'], ['project-history', 'Project History'], ['assignment-history', 'Assignment History'], ['work-schedule', 'Work Schedule']]

function Detail({ p, onBack }) {
  const [tab, setTab] = useState('daily-updates')
  const [acts, setActs] = useState([
    { name: 'testing', desc: 'fghjk', start: '2026-12-12', end: '2026-12-13', days: '1', rem: 'Sat – Thu' },
    { name: 'fabrication', desc: 'dfghj', start: '2026-12-13', end: '2026-12-15', days: '2', rem: 'Sun – Tue' },
  ])
  const setAct = (i, k, v) => setActs(a => a.map((x, j) => j === i ? { ...x, [k]: v } : x))
  const [mat, setMat] = useState({ category: '', material: '', spec: '', qty: '', unit: '', neededBy: '', notes: '' })
  const mset = (k) => (e) => setMat(s => ({ ...s, [k]: e.target.value }))
  const [matBusy, setMatBusy] = useState(false)
  const requestMaterial = async () => {
    if (!mat.material.trim()) return toast('Material / item is required', 'info')
    setMatBusy(true)
    const res = await createAt('/execution/materials', { projectName: p.name, engineerName: p.eng, category: mat.category, material: mat.material.trim(), specification: mat.spec, qty: mat.qty, unit: mat.unit, requiredDate: mat.neededBy, notes: mat.notes, status: 'Pending Approval' })
    setMatBusy(false)
    if (res.ok) { toast('Material requested to Procurement'); setMat({ category: '', material: '', spec: '', qty: '', unit: '', neededBy: '', notes: '' }); refreshLive() } else toast(res.error || 'Could not request', 'info')
  }
  return (
    <>
      <div style={{ marginBottom: 16 }}><button className="btn" onClick={onBack}><Icon name="chev" size={14} style={{ transform: 'rotate(180deg)' }} /> Back to Projects</button></div>
      <div className="page-head">
        <div>
          <div className="page-title" style={{ marginBottom: 6 }}>{p.name}</div>
          <div className="page-sub" style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <span><Icon name="folder" size={13} /> {p.client}</span><span><Icon name="pin" size={13} /> {p.loc}</span><span><Icon name="id" size={13} /> {p.eng}</span>
          </div>
        </div>
        <div className="ph-actions">
          <button className="btn" onClick={() => toast('Opening handover form')}><Icon name="doc" size={14} /> View Handover Form</button>
          <button className="btn pri" onClick={() => toast('Edit / reassign')}><Icon name="pencil" size={14} color="#fff" /> Edit / Reassign</button>
        </div>
      </div>

      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <div className="panel"><div className="panel-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18, marginBottom: 16 }}>
            <div><L>Status</L><select defaultValue={p.status} style={inp}><option>Work In Progress</option><option>Completed</option><option>On Hold</option><option>Delayed</option></select>{p.overdue && <div style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 600, marginTop: 6 }}>Past expected completion date</div>}</div>
            <div><L>Priority</L><Tag text={p.priority[0]} kind={p.priority[1]} /></div>
            <div><L>Total Value</L><div style={{ fontWeight: 700 }}>{p.value}</div></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18, marginBottom: 16 }}>
            <div><L>Start Date</L><div style={{ fontWeight: 600 }}>{p.start}</div></div>
            <div><L>Expected Completion</L><div style={{ fontWeight: 600 }}>{p.due}</div></div>
            <div><L>Total Updates</L><div style={{ fontWeight: 600 }}>{p.updates}</div></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18, marginBottom: 18 }}>
            <div><L>From Sales Handover</L><div style={{ fontWeight: 600 }}>{p.ho}</div></div>
            <div><L>Assigned On</L><div style={{ fontWeight: 600 }}>{p.assigned}</div></div>
          </div>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Scope of Work</div>
          <div className="page-sub" style={{ marginBottom: 16 }}>arrange scuffolding</div>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Work Instructions</div>
          <div style={{ background: '#fdf6e3', border: '1px solid #f1e3b6', borderRadius: 12, padding: '14px 16px', fontSize: 13.5, lineHeight: 1.7, marginBottom: 18 }}>
            From Sales handover {p.ho}<br />Salesperson: AKASH<br />Contact: monica.tescodigitals@gmail.com<br />Lead time promised: 6 days
          </div>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Handover Attachments</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}><Icon name="doc" size={16} /> AIRTEL PO NEW.pdf</span>
            <button className="btn sm" onClick={() => toast('Download started')}><Icon name="download" size={13} /> Download</button>
          </div>
        </div></div>

        <div className="panel"><div className="panel-body">
          <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Icon name="doc" size={15} /> Comments &amp; Instructions</div>
          <div style={{ background: '#fdf6e3', border: '1px solid #f1e3b6', borderRadius: 12, padding: '12px 14px', marginBottom: 14 }}>
            <div style={{ fontSize: 13 }}><b>Vishnu</b> <span className="cell-sub">18 Nov 2026, 03:13 pm</span></div>
            <div style={{ marginTop: 4 }}>site update</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input placeholder="Add instruction for engineer…" style={{ ...inp, flex: 1 }} />
            <button className="btn pri" onClick={() => toast('Instruction sent')}>Send</button>
          </div>
        </div></div>
      </div>

      {/* tabs */}
      <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid var(--line)', marginBottom: 18, overflowX: 'auto' }}>
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, fontSize: 14, color: tab === k ? 'var(--acc)' : 'var(--mut)', borderBottom: '2px solid ' + (tab === k ? 'var(--acc)' : 'transparent'), whiteSpace: 'nowrap', cursor: 'pointer' }}>{label}</button>
        ))}
      </div>

      <div className="panel"><div className="panel-body">
        {tab === 'daily-updates' && (
          <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ minWidth: 110 }}><div style={{ fontWeight: 700 }}>17-11-2026</div><div className="cell-sub">07:17 pm</div></div>
            <div style={{ flex: 1, minWidth: 220 }}><div style={{ fontWeight: 800 }}>MUGESH</div><div style={{ marginTop: 4 }}>Construction work</div><div className="cell-sub">Tomorrow: continuation of basemant</div><div style={{ marginTop: 4 }}>Material: Cement <Tag text="Required" kind="red" /></div></div>
            <Tag text="Work In Progress" kind="blue" /><span className="tag t-gray">25%</span><span className="tag t-gray"><Icon name="image" size={12} /> 1</span>
          </div>
        )}
        {tab === 'site-photos' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><div style={{ fontWeight: 700 }}>17-11-2026 · MUGESH</div><button className="link" style={{ background: 'none', border: 0 }}>Open update</button></div>
            <div style={{ width: 170, height: 120, border: '1px solid var(--line)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--faint)', background: 'var(--soft)' }}><Icon name="image" size={28} /></div>
          </div>
        )}
        {tab === 'daily-tasks' && (
          <>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Icon name="check" size={15} /> Daily Tasks</div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 12, alignItems: 'end', marginBottom: 14 }}>
              <div className="field"><label>New task</label><input placeholder="e.g. Complete column footing" /></div>
              <div className="field"><label>Assign to</label><select style={inp}><option>— Select member —</option><option>SATHISH</option><option>MUGESH</option><option>SURESH</option></select></div>
              <div className="field"><label>Due date</label><input type="date" onClick={e => e.currentTarget.showPicker?.()} /></div>
              <button className="btn pri" onClick={() => toast('Task added')}><Icon name="plus" size={14} color="#fff" /> Add</button>
            </div>
            <div className="field" style={{ marginBottom: 16 }}><label>Description (optional)</label><textarea rows={3} placeholder="Add any detail or instructions for this task…" /></div>
            <div className="empty" style={{ padding: '34px 0' }}><Icon name="check" size={26} /><p>No tasks yet</p></div>
          </>
        )}
        {tab === 'materials' && (
          <>
            <div style={{ fontWeight: 800, marginBottom: 14 }}><Icon name="doc" size={15} /> Material Requirements <span className="cell-sub">· to Procurement</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 1fr .6fr .6fr 1fr auto', gap: 12, alignItems: 'end', marginBottom: 14 }}>
              <div className="field"><label>Category</label><select style={inp} value={mat.category} onChange={mset('category')}><option value="">— Select —</option><option>Steel</option><option>Cement</option><option>Sheet Material</option></select></div>
              <div className="field"><label>Material / item<span className="req">*</span></label><input placeholder="e.g. PU insulated roof sheet" value={mat.material} onChange={mset('material')} /></div>
              <div className="field"><label>Specification</label><input placeholder="e.g. 40mm, Blue" value={mat.spec} onChange={mset('spec')} /></div>
              <div className="field"><label>Qty</label><input value={mat.qty} onChange={mset('qty')} /></div>
              <div className="field"><label>Unit</label><input placeholder="nos / sqft" value={mat.unit} onChange={mset('unit')} /></div>
              <div className="field"><label>Needed by</label><input type="date" onClick={e => e.currentTarget.showPicker?.()} value={mat.neededBy} onChange={mset('neededBy')} /></div>
              <button className="btn pri" onClick={requestMaterial} disabled={matBusy}><Icon name="plus" size={14} color="#fff" /> {matBusy ? 'Requesting…' : 'Request'}</button>
            </div>
            <div className="field" style={{ marginBottom: 12 }}><label>Notes (optional)</label><input placeholder="Any detail for the purchase team" value={mat.notes} onChange={mset('notes')} /></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr>{['Ref', 'Category', 'Material', 'Qty', 'Needed By', 'BOQ', 'Status', 'PO'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
              <tbody><tr>
                <td style={{ fontWeight: 600 }}>MR-2026-001</td><td className="mut">—</td>
                <td><span className="u-txt"><span className="u-nm">roof sheet</span><span className="cell-sub">40mm · Rejected: unavailable · need it immediately</span></span></td>
                <td>40 500</td><td>20-11-2026</td><td><button className="link" style={{ background: 'none', border: 0 }}>Add</button></td><td><Tag text="Rejected" kind="red" /></td><td className="mut">—</td>
              </tr></tbody>
            </table></div>
          </>
        )}
        {tab === 'project-history' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><div style={{ fontWeight: 800 }}><Icon name="clock" size={15} /> Project History <span className="cell-sub">· 1 update(s) over 1 day(s)</span></div><button className="btn" onClick={() => exportCsv(`project-history-${p.name}`, ['Date', 'Engineer', 'Status', 'Progress', "Today's Work", 'Tomorrow', 'Material'], [['17-11-2026', 'MUGESH', 'Work In Progress', '25%', 'Construction work', 'continuation of basemant', 'Cement (Required)']])}><Icon name="download" size={13} /> Download PDF</button></div>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>17-11-2026 <span className="cell-sub">· 1 update</span></div>
            <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><b>MUGESH</b><Tag text="Work In Progress" kind="blue" /><span className="tag t-gray">25%</span><span className="cell-sub">07:17 pm</span></div>
              <div style={{ marginTop: 6 }}>Construction work</div><div className="cell-sub">Tomorrow: continuation of basemant</div><div style={{ marginTop: 4 }}>Material: Cement <Tag text="Required" kind="red" /></div>
            </div>
          </>
        )}
        {tab === 'assignment-history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[['SATHISH', '02 Dec 2026, 04:51 pm'], ['MUGESH', '17 Nov 2026, 07:02 pm']].map(([n, t], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px' }}>
                <span style={{ fontWeight: 600 }}><Icon name="clock" size={14} /> Assigned to <b>{n}</b></span><span className="cell-sub">{t} by Vimal</span>
              </div>
            ))}
          </div>
        )}
        {tab === 'work-schedule' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 6 }}>
              <div className="field"><label>Sub-title</label><input defaultValue="SAMPLE" /></div>
              <div className="field"><label>Total Area</label><input defaultValue="1000SQFT" /></div>
              <div className="field"><label>Scope of Work</label><input defaultValue="arrange scuffolding" /></div>
              <div className="field"><label>Schedule Ref</label><input defaultValue="TS/WS/2026/001" /></div>
              <div className="field"><label>Date of Issue</label><input type="date" defaultValue="2026-11-18" onClick={e => e.currentTarget.showPicker?.()} /></div>
              <div className="field"><label>Revision</label><input defaultValue="R0" /></div>
              <div className="field"><label>Start Date</label><input type="date" defaultValue="2026-11-18" onClick={e => e.currentTarget.showPicker?.()} /></div>
              <div className="field"><label>Completion</label><input type="date" onClick={e => e.currentTarget.showPicker?.()} /></div>
            </div>
            <div className="panel-head" style={{ padding: '12px 0', borderBottom: 'none' }}><div className="panel-title" style={{ fontSize: 15 }}><Icon name="cal" size={15} /> Schedule of Activities</div><button className="btn" onClick={() => setActs(a => [...a, { name: '', desc: '', start: '', end: '', days: '', rem: '' }])}><Icon name="plus" size={14} /> Add activity</button></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr>{['#', 'Activity', 'Description / Scope', 'Start', 'End', 'Days', 'Remarks', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
              <tbody>
                {acts.map((a, i) => (
                  <tr key={i}><td>{i + 1}</td>
                    <td><input value={a.name} onChange={e => setAct(i, 'name', e.target.value)} style={inp} /></td>
                    <td><input value={a.desc} onChange={e => setAct(i, 'desc', e.target.value)} style={inp} /></td>
                    <td><input type="date" value={a.start} onChange={e => setAct(i, 'start', e.target.value)} onClick={e => e.currentTarget.showPicker?.()} style={inp} /></td>
                    <td><input type="date" value={a.end} onChange={e => setAct(i, 'end', e.target.value)} onClick={e => e.currentTarget.showPicker?.()} style={inp} /></td>
                    <td style={{ fontWeight: 700 }}>{a.days || '—'}</td>
                    <td><input value={a.rem} onChange={e => setAct(i, 'rem', e.target.value)} style={inp} /></td>
                    <td><button className="icon-btn" onClick={() => setActs(x => x.filter((_, j) => j !== i))}><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
                <tr><td /><td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, color: 'var(--mut)' }}>Total Duration</td><td style={{ fontWeight: 800 }}>{acts.reduce((s, a) => s + (+a.days || 0), 0)}</td><td colSpan={2} className="mut">working days</td></tr>
              </tbody>
            </table></div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn pri" onClick={() => { try { localStorage.setItem(`exec-schedule-${p.name}`, JSON.stringify(acts)) } catch { /* noop */ } toast('Work schedule saved') }}><Icon name="doc" size={14} color="#fff" /> Save Schedule</button>
              <button className="btn" onClick={() => exportCsv(`work-schedule-${p.name}`, ['#', 'Activity', 'Description', 'Start', 'End', 'Days', 'Remarks'], acts.map((a, i) => [i + 1, a.name, a.desc, a.start, a.end, a.days, a.rem]))}><Icon name="download" size={14} /> Download / Print Work Schedule</button>
            </div>
          </>
        )}
      </div></div>
    </>
  )
}

export default function ExecutionProjects() {
  const [sel, setSel] = useState(null)
  const [q, setQ] = useState('')
  const [projects, setProjects] = useState(PROJECTS)
  // Live projects from the backend (falls back to static sample when unreachable).
  useEffect(() => {
    let a = true
    api.get('/execution/projects').then((r) => {
      if (!a || !r || !r.success || !r.data.length) return
      setProjects(r.data.map((p) => ({ name: p.projectName, client: p.clientName, loc: p.location, eng: p.engineerName, priority: [p.priority || 'Medium', PRIORITY_COLOR[p.priority] || 'gray'], status: p.status, value: '—', start: p.lastUpdate || '', due: p.dueDate || '', updates: 0, ho: p.handoverRef || '', assigned: '' })))
    }).catch(() => {})
    return () => { a = false }
  }, [])
  if (sel != null) return <Detail p={projects[sel]} onBack={() => setSel(null)} />
  const shown = projects.map((p, i) => ({ p, i })).filter(({ p }) => (p.name + ' ' + p.client + ' ' + p.loc).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Projects &amp; Sites</div><div className="page-sub">Assign accepted handovers to the team and monitor every site</div></div>
      </div>
      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search project, client, location" /></div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr>{['Project', 'Client', 'Assign Engineer', 'Priority', 'Status', 'Last Update', 'Due', 'Actions'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map(({ p, i }) => (
              <tr key={i} className="row-click" onClick={() => setSel(i)}>
                <td><span className="u-txt"><span className="u-nm">{p.name}</span><span className="cell-sub">{p.loc}</span></span></td>
                <td>{p.client}</td><td style={{ fontWeight: 600 }}>{p.eng}</td>
                <td><Tag text={p.priority[0]} kind={p.priority[1]} /></td>
                <td><Tag text={p.status} kind="blue" /></td>
                <td>{p.start}</td><td>{p.due}</td>
                <td><button className="btn sm" onClick={e => { e.stopPropagation(); setSel(i) }}><Icon name="pencil" size={13} /> Open / Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  )
}
