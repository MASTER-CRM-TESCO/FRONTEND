import { Fragment, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { openFile, downloadFile, pickAndUpload } from '../lib/files.js'
import { Field, validateFields } from '../lib/fields.jsx'
import { dmy, dmyt, inr, toISO, todayISO } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState, Pager, colorOf } from '../components/ListPage.jsx'
import ScheduleEditor from '../components/ScheduleEditor.jsx'
import { viewOnly } from '../lib/viewing.js'
import Photos from '../components/Photos.jsx'
import { X_STATUS, PRIORITY, MAT_STATUS, MR_STATUS, isHead, mine, mrTag, mrProgress, StatusCell, LastUpdate, workOf, planOf, printReports, materialFields, handoverDialog } from '../lists/execution.jsx'

const inp = { border: '1px solid var(--line)', borderRadius: 8, height: 40, padding: '0 11px', background: 'var(--card)', width: '100%', color: 'var(--ink)', fontSize: 13.5 }
const cols3 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 18, marginBottom: 16 }
const cream = { background: '#fdf6e3', color: '#3f3a2a', border: '1px solid #f1e3b6', borderRadius: 12, padding: '14px 16px', fontSize: 13.5, lineHeight: 1.7 }
const Fact = ({ label, children }) => <div><div style={{ fontSize: 11, fontWeight: 800, letterSpacing: .5, textTransform: 'uppercase', color: 'var(--faint)', marginBottom: 4 }}>{label}</div><div style={{ fontWeight: 600 }}>{children || '—'}</div></div>
const nobody = (n) => !n || n === 'Unassigned'
const TASKS = [['To Do', 'gray'], ['In Progress', 'blue'], ['Done', 'green']]

/* ---- edit / reassign ---- */
async function editProject(p) {
  let team
  try { team = (await api.get('/team/execution/names?role=Execution Team')).data } catch (e) { act(() => Promise.reject(e)); return }
  let sites = []
  try { sites = (await api.get('/execution/projects')).data } catch { /* the names work without the counts */ }
  const busy = (n) => sites.filter((x) => x.engineerName === n && x.status !== 'Completed').length
  const names = team.map((u) => [u.name, `${u.name} (${busy(u.name)} active)`])
  if (!nobody(p?.engineerName) && !names.some(([n]) => n === p.engineerName)) names.push([p.engineerName, `${p.engineerName} (no longer active)`])
  formDialog({
    title: p ? 'Edit / Reassign Project' : 'Assign New Project', submitLabel: p ? 'Save Changes' : 'Assign Project', width: 760,
    values: p ? { ...Object.fromEntries(['projectName', 'clientName', 'location', 'priority', 'status', 'scope', 'instructions'].map((k) => [k, p[k] || ''])), engineerName: p.engineerName || 'Unassigned', startDate: toISO(p.startDate), dueDate: toISO(p.dueDate) } : { priority: 'Medium', status: 'Not Started', engineerName: 'Unassigned' },
    fields: [
      { k: 'projectName', label: 'Project Name', required: true }, { k: 'clientName', label: 'Client Name' }, { k: 'location', label: 'Site Location' },
      { k: 'engineerName', label: 'Assigned Engineer', type: 'select', options: [['Unassigned', '— Unassigned —'], ...names], help: p && !nobody(p.engineerName) ? 'Changing this reassigns the project and informs both people' : 'The engineer is informed right away' },
      { k: 'startDate', label: 'Project Start Date', type: 'date' }, { k: 'dueDate', label: 'Expected Completion Date', type: 'date', min: (v) => v.startDate || '', minMessage: 'This is before the start date' },
      { k: 'priority', label: 'Priority', type: 'select', options: PRIORITY.map((x) => x[0]) }, { k: 'status', label: 'Project Status', type: 'select', options: X_STATUS.map((x) => x[0]) },
      { k: 'scope', label: 'Scope of Work', type: 'textarea', wide: true }, { k: 'instructions', label: 'Work Instructions', type: 'textarea', wide: true, placeholder: 'Instructions the engineer will see for this site' },
    ],
    onSubmit: async (v) => {
      if (p) await api.edit(`/execution/projects/${p.id}`, p, v); else await api.post('/execution/projects', v)
      saved(p ? (v.engineerName !== (p.engineerName || 'Unassigned') && !nobody(v.engineerName) ? `Assigned to ${v.engineerName}` : 'Project updated') : 'Project added')
    },
  })
}

/* ---- tabs ---- */
const Empty = ({ icon, text }) => <div className="empty" style={{ padding: '34px 0' }}><Icon name={icon} size={26} /><p>{text}</p></div>
const Material = ({ r }) => (r.materialRequired ? <div style={{ marginTop: 4 }}>Material: {r.materialRequired} <Tag text={r.materialStatus} kind={colorOf(MAT_STATUS, r.materialStatus)} /></div> : null)
const time = (at) => dmyt(at).split(', ')[1]

function Updates({ reports, open }) {
  if (!reports.length) return <Empty icon="activity" text="No updates yet." />
  return reports.map((r, i) => (
    <div key={r.id} onClick={() => open(r)} style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap', cursor: 'pointer', padding: '14px 0', borderTop: i ? '1px solid var(--line2)' : 0 }}>
      <div style={{ minWidth: 110 }}><div style={{ fontWeight: 700 }}>{dmy(r.date)}</div><div className="cell-sub">{time(r.createdAt)}</div></div>
      <div style={{ flex: 1, minWidth: 220 }}><div style={{ fontWeight: 800 }}>{r.engineerName}</div><div style={{ marginTop: 4 }}>{workOf(r)}</div>{planOf(r) && <div className="cell-sub">Tomorrow: {planOf(r)}</div>}<Material r={r} /></div>
      <Tag text={r.status} kind={colorOf(X_STATUS, r.status)} />{r.photos?.length > 0 && <span className="tag t-gray"><Icon name="image" size={12} /> {r.photos.length}</span>}
    </div>
  ))
}

function Tasks({ p, head }) {
  const team = useApi(head ? '/team/execution/names?role=Execution Team' : null).data || []
  const [f, setF] = useState({ title: '', assignee: nobody(p.engineerName) ? '' : p.engineerName, dueDate: '', details: '' })
  const [busy, setBusy] = useState(false)
  const bind = (k) => ({ value: f[k], onChange: (e) => setF((s) => ({ ...s, [k]: e.target.value })) })
  const url = `/execution/projects/${p.id}/tasks`
  async function add() {
    setBusy(true)
    if (await act(() => api.post(url, f), 'Task assigned')) setF((s) => ({ ...s, title: '', dueDate: '', details: '' }))
    setBusy(false)
  }
  const edit = (t) => formDialog({
    title: 'Edit task', values: { title: t.title, assignee: t.assignee, dueDate: t.dueDate, details: t.details },
    fields: [{ k: 'title', label: 'Task', required: true, wide: true }, { k: 'assignee', label: 'Assigned to', type: 'select', required: true, options: team.map((u) => u.name) }, { k: 'dueDate', label: 'Due date', type: 'date' }, { k: 'details', label: 'Description', type: 'textarea', wide: true }],
    onSubmit: async (v) => { await api.patch(`${url}/${t.id}`, v); saved('Task updated') },
  })
  const remove = async (t) => { if (await confirmDialog({ title: 'Delete this task?', message: t.title, confirmLabel: 'Delete', danger: true })) act(() => api.del(`${url}/${t.id}`), 'Task deleted') }
  const list = (p.dailyTasks || []).filter((t) => head || mine(t.assignee))
  const [hist, setHist] = useState(null)
  return (
    <>
      <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Icon name="check" size={15} /> Daily Tasks {list.length > 0 && <span className="cell-sub">· {list.filter((t) => t.status === 'Done').length}/{list.length} done</span>}</div>
      {head && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, alignItems: 'end', marginBottom: 14 }}>
            <div className="field"><label>New task</label><input placeholder="e.g. Complete column footing" {...bind('title')} /></div>
            <div className="field"><label>Assign to</label><select style={inp} {...bind('assignee')}><option value="">— Select member —</option>{team.map((u) => <option key={u.name}>{u.name}</option>)}</select></div>
            <div className="field"><label>Due date</label><input type="date" onClick={(e) => e.currentTarget.showPicker?.()} {...bind('dueDate')} /></div>
            <button className="btn pri" disabled={busy || !f.title.trim() || !f.assignee} onClick={add}><Icon name="plus" size={14} color="#fff" /> {busy ? 'Adding…' : 'Add'}</button>
          </div>
          <div className="field" style={{ marginBottom: 16 }}><label>Description (optional)</label><textarea rows={3} placeholder="Add any detail or instructions for this task…" {...bind('details')} /></div>
        </>
      )}
      {!list.length ? <Empty icon="check" text="No tasks yet" /> : (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr>{['Task', 'Assigned to', 'Due', 'Status', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{list.map((t) => (
            <Fragment key={t.id}><tr>
              <td><span className="u-txt"><span className="u-nm">{t.title}</span><span className="cell-sub">{t.details}</span></span></td>
              <td>{t.assignee}{t.history?.length > 0 && <button className="link" style={{ background: 'none', border: 0, display: 'block', padding: 0, fontSize: 12 }} onClick={() => setHist(hist === t.id ? null : t.id)}>reassigned {t.history.length}×</button>}</td>
              <td>{dmy(t.dueDate)} {t.status !== 'Done' && t.dueDate && t.dueDate < todayISO() && <Tag text="Overdue" kind="red" />}</td>
              <td>{!viewOnly() && (head || mine(t.assignee)) ? <select className={`tag-sel t-${colorOf(TASKS, t.status)}`} value={t.status} onChange={(e) => act(() => api.patch(`${url}/${t.id}`, { status: e.target.value }), 'Task updated')}>{TASKS.map(([s]) => <option key={s}>{s}</option>)}</select> : <Tag text={t.status} kind={colorOf(TASKS, t.status)} />}</td>
              <td>{head && <span className="act-icons"><button className="act-ic" title="Edit / Reassign" onClick={() => edit(t)}><Icon name="pencil" size={15} /></button><button className="act-ic danger" title="Delete" onClick={() => remove(t)}><Icon name="trash" size={15} /></button></span>}</td>
            </tr>{hist === t.id && <tr><td colSpan={5}><div className="cell-sub" style={{ whiteSpace: 'normal' }}>{t.history.map((h, i) => <div key={i}>{h.from} → {h.to} · {dmyt(h.at)} by {h.by}</div>)}</div></td></tr>}</Fragment>
          ))}</tbody>
        </table></div>
      )}
    </>
  )
}

function Materials({ p, head }) {
  const { data, loading, error, reload } = useApi(`/execution/materials?projectId=${p.id}`)
  const [v, setV] = useState({})
  const [bad, setBad] = useState({})
  const [busy, setBusy] = useState(false)
  async function request() {
    const b = validateFields(materialFields, v)
    setBad(b)
    if (Object.keys(b).length) return
    setBusy(true)
    if (await act(() => api.post('/execution/materials', { ...v, projectId: p.id }), head ? 'Material requested from Procurement' : 'Request sent to the Execution Head')) setV({})
    setBusy(false)
  }
  const addBoq = async (m) => { const f = await pickAndUpload('execution', { accept: '.xls,.xlsx,.pdf' }); if (f) act(() => api.edit(`/execution/materials/${m.ref}`, m, { boq: [...(m.boq || []), f] }), 'BOQ added') }
  const withdraw = async (m) => { if (await confirmDialog({ title: 'Withdraw this request?', message: `${m.ref} · ${m.material}`, confirmLabel: 'Withdraw', danger: true })) act(() => api.del(`/execution/materials/${m.ref}`), 'Request withdrawn') }
  return (
    <>
      <div style={{ fontWeight: 800, marginBottom: 14 }}><Icon name="doc" size={15} /> Material Requirements <span className="cell-sub">· {head ? 'to Procurement' : 'approved by the Execution Head, then sent to Procurement'}</span></div>
      {(head || mine(p.engineerName)) && (
        <>
          <div data-edit className="form-grid">{materialFields.map((f) => <Field key={f.k} f={f.type === 'textarea' ? { ...f, type: 'text', placeholder: 'Any detail for the purchase team' } : f} vals={v} error={bad[f.k]} module="execution" onChange={(k, x) => { setV((s) => ({ ...s, [k]: x })); setBad((b) => ({ ...b, [k]: undefined })) }} />)}</div>
          <button data-edit className="btn pri" style={{ margin: '14px 0 18px' }} onClick={request} disabled={busy}><Icon name="plus" size={14} color="#fff" /> {busy ? 'Requesting…' : 'Request'}</button>
        </>
      )}
      {!data?.length ? <ListState loading={loading} error={error} onRetry={reload} text="No material has been requested for this site." /> : (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr>{['Ref', 'Category', 'Material', 'Qty', 'Needed By', 'BOQ', 'Status', 'PO', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{data.map((m) => (
            <tr key={m.ref}>
              <td style={{ fontWeight: 600 }}>{m.ref}</td><td>{m.category || '—'}</td>
              <td><span className="u-txt"><span className="u-nm">{m.material}</span><span className="cell-sub">{[m.spec, m.rejectReason && `Rejected: ${m.rejectReason}`, m.notes].filter(Boolean).join(' · ')}</span></span></td>
              <td>{m.qty || '—'} {m.unit}</td><td>{dmy(m.neededBy)}</td>
              <td>{(m.boq || []).map((f) => <div key={f.id} style={{ display: 'flex', gap: 4, alignItems: 'center' }}><button className="link" style={{ background: 'none', border: 0 }} title="View" onClick={() => openFile(f)}>{f.name}</button><button className="act-ic" title="Download" onClick={() => downloadFile(f)}><Icon name="download" size={13} /></button></div>)}<button data-edit className="link" style={{ background: 'none', border: 0 }} onClick={() => addBoq(m)}>+ Add</button></td>
              <td><Tag text={mrTag(m).tag} kind={mrTag(m).k} /><div className="cell-sub" style={{ marginTop: 4 }}>{mrProgress(m)}</div></td><td>{m.poRef || '—'}</td>
              <td>{(head || mine(m.requestedBy)) && ['Pending Head Approval', 'Pending Approval'].includes(m.status) && <button data-edit className="act-ic danger" title="Withdraw" onClick={() => withdraw(m)}><Icon name="trash" size={15} /></button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  )
}

function Timeline({ p, reports, open }) {
  const days = [...new Set(reports.map((r) => r.date))].sort().reverse()
  const print = (list = reports, day = '') => printReports(`Project History – ${p.projectName}${day && ` – ${dmy(day)}`}`, [['Project', p.projectName], ['Client', p.clientName], ['Location', p.location], ['Status', p.status], ['Handover', p.handoverRef], ['Updates', String(list.length)]], list)
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}><div style={{ fontWeight: 800 }}><Icon name="clock" size={15} /> Project History <span className="cell-sub">· {reports.length} update(s) over {days.length} day(s)</span></div><button className="btn" onClick={() => print()}><Icon name="download" size={13} /> Download PDF</button></div>
      {!days.length && <Empty icon="clock" text="No history yet." />}
      {days.map((d) => {
        const list = reports.filter((r) => r.date === d)
        return (
          <div key={d} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 10, display: 'flex', gap: 10, alignItems: 'center' }}><span>{dmy(d)} <span className="cell-sub">· {list.length} update(s)</span></span><button className="btn sm" title={`PDF of ${dmy(d)}`} onClick={() => print(list, d)}><Icon name="download" size={12} /> PDF</button></div>
            {list.map((r) => (
              <div key={r.id} onClick={() => open(r)} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 16, marginBottom: 10, cursor: 'pointer' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><b>{r.engineerName}</b><Tag text={r.status} kind={colorOf(X_STATUS, r.status)} /><span className="cell-sub">{time(r.createdAt)}</span></div>
                <div style={{ marginTop: 6 }}>{workOf(r) || <span className="mut">No written details</span>}</div>{planOf(r) && <div className="cell-sub">Tomorrow: {planOf(r)}</div>}<Material r={r} />
              </div>
            ))}
          </div>
        )
      })}
    </>
  )
}

/* ---- one project ---- */
export function ProjectDetail({ id, onBack, back = 'Back to Projects' }) {
  const nav = useNavigate()
  const head = isHead()
  const { data, loading, error, reload } = useApi(`/execution/projects/${encodeURIComponent(id)}`)
  const [tab, setTab] = useState('daily-updates')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const top = <div style={{ marginBottom: 16 }}><button className="btn" onClick={onBack}><Icon name="chev" size={14} style={{ transform: 'rotate(180deg)' }} /> {back}</button></div>
  if (!data) return <>{top}<div className="panel"><ListState loading={loading} error={error} onRetry={reload} /></div></>
  const { project: p, reports, handover } = data
  const shots = reports.filter((r) => r.photos?.length)
  const openReport = (r) => nav(`/execution/${head ? 'daily-reports' : 'my-updates'}?open=${r.id}`)
  const tabs = [
    ['daily-updates', `Daily Updates (${reports.length})`], ['site-photos', `Site Photos (${shots.reduce((s, r) => s + r.photos.length, 0)})`], ['daily-tasks', `Daily Tasks (${(p.dailyTasks || []).filter((t) => head || mine(t.assignee)).length})`], ['materials', 'Materials'], ['project-history', 'Project History'],
    head && ['assignment-history', 'Assignment History'], (head || p.workSchedule) && ['work-schedule', 'Work Schedule'],
  ].filter(Boolean)
  async function send() {
    if (!text.trim() || busy) return
    setBusy(true)
    if (await act(() => api.post(`/execution/projects/${p.id}/comments`, { text }), head ? 'Instruction sent' : 'Reply sent')) setText('')
    setBusy(false)
  }
  return (
    <>
      {top}
      <div className="page-head">
        <div>
          <div className="page-title" style={{ marginBottom: 6 }}>{p.projectName}</div>
          <div className="page-sub" style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <span><Icon name="folder" size={13} /> {p.clientName || '—'}</span><span><Icon name="pin" size={13} /> {p.location || '—'}</span><span><Icon name="id" size={13} /> {p.engineerName || 'Unassigned'}</span>
          </div>
        </div>
        <div className="ph-actions">
          {handover && <button className="btn" onClick={() => handoverDialog(handover)}><Icon name="doc" size={14} /> View Handover Form</button>}
          <button data-edit className="btn" onClick={() => nav(`/execution/new-design-request?project=${p.id}`)}><Icon name="ruler" size={14} /> Request Design</button>
          {head ? <button className="btn pri" onClick={() => editProject(p)}><Icon name="pencil" size={14} color="#fff" /> Edit / Reassign</button>
            : mine(p.engineerName) && p.status !== 'Completed' && <button data-edit className="btn pri" onClick={() => nav(`/execution/submit-update?project=${p.id}`)}><Icon name="plus" size={14} color="#fff" /> Submit Update</button>}
        </div>
      </div>

      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <div className="panel"><div className="panel-body">
          <div style={cols3}>
            <div><Fact label="Status">{!viewOnly() && (head || mine(p.engineerName)) ? <select value={p.status} style={inp} onChange={(e) => act(() => api.patch(`/execution/projects/${p.id}/status`, { status: e.target.value }), 'Status updated')}>{X_STATUS.map(([s]) => <option key={s}>{s}</option>)}</select> : <Tag text={p.status} kind={colorOf(X_STATUS, p.status)} />}</Fact>{p.overdue && <div style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 600, marginTop: 6 }}>Past expected completion date</div>}</div>
            <Fact label="Priority"><Tag text={p.priority} kind={colorOf(PRIORITY, p.priority)} /></Fact>
            <Fact label="Total Value">{p.projectValue ? inr(p.projectValue) : ''}</Fact>
          </div>
          <div style={cols3}><Fact label="Start Date">{dmy(p.startDate)}</Fact><Fact label="Expected Completion">{dmy(p.dueDate)}</Fact><Fact label="Total Updates">{String(reports.length)}</Fact></div>
          <div style={cols3}><Fact label="From Sales Handover">{p.handoverRef}</Fact><Fact label="Assigned On">{dmy(p.assignedAt)}</Fact><Fact label="Last Update">{dmy(p.lastUpdate)}</Fact></div>
          {p.size && <div style={cols3}><Fact label="Dimensions">{p.size}</Fact></div>}
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Scope of Work</div>
          <div className="page-sub" style={{ marginBottom: 16, whiteSpace: 'pre-wrap' }}>{p.scope || 'Not specified'}</div>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Work Instructions</div><div style={{ ...cream, whiteSpace: 'pre-wrap', marginBottom: 18 }}>{p.instructions || 'No instructions'}</div>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>Handover Attachments</div>
          {!p.handoverAttachments?.length && <div className="page-sub">No attachments.</div>}
          {(p.handoverAttachments || []).map((f, i) => (
            <div key={f.id || i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, border: '1px solid var(--line)', borderRadius: 12, padding: '12px 14px', marginBottom: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, overflowWrap: 'anywhere' }}><Icon name="doc" size={16} /> {f.name || f}</span>
              {f.id && <button className="btn sm" onClick={() => downloadFile(f)}><Icon name="download" size={13} /> Download</button>}
            </div>
          ))}
        </div></div>

        <div className="panel"><div className="panel-body">
          <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Icon name="doc" size={15} /> Comments &amp; Instructions</div>
          {!p.comments?.length && <div className="page-sub" style={{ marginBottom: 14 }}>No comments yet.</div>}
          {(p.comments || []).map((c, i) => (
            <div key={i} style={{ ...(c.role === 'Head' ? cream : { border: '1px solid var(--line)', borderRadius: 12 }), padding: '12px 14px', marginBottom: 14 }}>
              <div style={{ fontSize: 13 }}><b>{c.by}</b> <span className="cell-sub">{dmyt(c.at)}</span></div>
              <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{c.text}</div>
              {c.reportId && <button className="link" style={{ background: 'none', border: 0, padding: 0, marginTop: 4, fontSize: 12 }} onClick={() => openReport({ id: c.reportId })}>on a daily update</button>}
            </div>
          ))}
          <div data-edit style={{ display: 'flex', gap: 8 }}>
            <input placeholder={head ? 'Add instruction for engineer…' : 'Write a reply…'} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} style={{ ...inp, flex: 1 }} />
            <button className="btn pri" disabled={busy || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Send'}</button>
          </div>
        </div></div>
      </div>

      <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid var(--line)', marginBottom: 18, overflowX: 'auto' }}>
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} style={{ background: 'none', border: 0, padding: '12px 2px', fontWeight: 700, fontSize: 14, color: tab === k ? 'var(--acc)' : 'var(--mut)', borderBottom: '2px solid ' + (tab === k ? 'var(--acc)' : 'transparent'), whiteSpace: 'nowrap', cursor: 'pointer' }}>{label}</button>
        ))}
      </div>
      <div className="panel"><div className="panel-body">
        {tab === 'daily-updates' && <Updates reports={reports} open={openReport} />}
        {tab === 'site-photos' && (shots.length ? shots.map((r) => (
          <div key={r.id} style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><div style={{ fontWeight: 700 }}>{dmy(r.date)} · {r.engineerName}</div><button className="link" style={{ background: 'none', border: 0 }} onClick={() => openReport(r)}>Open update</button></div>
            <Photos list={r.photos} />
          </div>
        )) : <Empty icon="image" text="No site photos yet." />)}
        {tab === 'daily-tasks' && <Tasks p={p} head={head} />}
        {tab === 'materials' && <Materials p={p} head={head} />}
        {tab === 'project-history' && <Timeline p={p} reports={reports} open={openReport} />}
        {tab === 'assignment-history' && (p.assignmentHistory?.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...p.assignmentHistory].reverse().map((a, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, border: '1px solid var(--line)', borderRadius: 12, padding: '14px 16px' }}>
              <span style={{ fontWeight: 600 }}><Icon name="clock" size={14} /> {nobody(a.name) ? 'Assignment removed' : <>Assigned to <b>{a.name}</b></>}</span><span className="cell-sub">{dmyt(a.at)} by {a.by}</span>
            </div>
          ))}
        </div> : <Empty icon="clock" text="Not assigned to anyone yet." />)}
        {tab === 'work-schedule' && <ScheduleEditor key={p.workSchedule?.savedAt || 'new'} project={p} readOnly={!head} />}
      </div></div>
    </>
  )
}

const PAGE = 10
const FILTERS = ['Active', ...X_STATUS.map(([s]) => s)]
const fits = (p, s) => !s || (s === 'Active' ? p.status !== 'Completed' : s === 'Delayed' ? p.status === 'Delayed' || p.overdue : p.status === s)
// "3 activities · end date", or that no schedule was made yet.
function Schedule({ ws }) {
  const list = (ws?.activities || []).filter((a) => a.activity)
  if (!list.length) return <span className="mut">Not set</span>
  const end = ws.completion || list.map((a) => a.end).filter(Boolean).sort().pop()
  return <span style={{ color: '#16a34a', fontWeight: 600 }}>✓ {list.length} activit{list.length > 1 ? 'ies' : 'y'}{end ? ` · ${dmy(end)}` : ''}</span>
}
export default function ExecutionProjects() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [moving, setMoving] = useState('')
  const { data, loading, error, reload } = useApi('/execution/projects')
  const team = (useApi('/team/execution/names?role=Execution Team').data || []).map((u) => u.name)
  const status = params.get('status') || '', engineer = params.get('engineer') || ''
  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setPage(0); setParams(n) }
  if (params.get('open')) return <ProjectDetail id={params.get('open')} onBack={() => set('open')} />
  const assign = async (p, name) => { setMoving(p.id); await act(() => api.edit(`/execution/projects/${p.id}`, p, { engineerName: name }), nobody(name) ? 'Assignment removed' : `Assigned to ${name}`); setMoving('') }
  const rows = (data || []).filter((p) => fits(p, status) && (!engineer || p.engineerName === engineer) && `${p.projectName} ${p.clientName} ${p.location} ${p.engineerName} ${p.id}`.toLowerCase().includes(q.trim().toLowerCase()))
  const cur = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE) - 1))
  const pick = { ...inp, width: 'auto' }
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">Projects &amp; Sites</div><div className="page-sub">Assign accepted handovers to the team and monitor every site</div></div>
        <div className="ph-actions"><button className="btn pri" onClick={() => editProject()}><Icon name="plus" size={15} color="#fff" /> Add Project</button></div>
      </div>
      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder="Search project, client, location" /></div>
          <select aria-label="Status" style={pick} value={status} onChange={(e) => set('status', e.target.value)}><option value="">All statuses</option>{FILTERS.map((s) => <option key={s}>{s}</option>)}</select>
          <select aria-label="Engineer" style={pick} value={engineer} onChange={(e) => set('engineer', e.target.value)}><option value="">All engineers</option>{[...new Set([...team, engineer].filter(Boolean))].map((n) => <option key={n}>{n}</option>)}</select>
        </div>
        {rows.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Project', 'Client', 'Assign Engineer', 'Priority', 'Status', 'Work Schedule', 'Last Update', 'Due', 'Action'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.slice(cur * PAGE, cur * PAGE + PAGE).map((p) => {
                const free = nobody(p.engineerName)
                return (
                  <tr key={p.id} className="row-click" onClick={() => set('open', p.id)}>
                    <td><span className="u-txt"><span className="u-nm">{p.projectName}</span><span className="cell-sub">{p.location}</span></span></td>
                    <td>{p.clientName || '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select className={`tag-sel t-${free ? 'amber' : 'green'}`} aria-label={`Engineer of ${p.projectName}`} value={free ? 'Unassigned' : p.engineerName} disabled={moving === p.id} onChange={(e) => assign(p, e.target.value)}>
                        <option value="Unassigned">— Unassigned —</option>{[...new Set([...team, ...(free ? [] : [p.engineerName])])].map((n) => <option key={n}>{n}</option>)}
                      </select>
                    </td>
                    <td><Tag text={p.priority} kind={colorOf(PRIORITY, p.priority)} /></td>
                    <td><StatusCell p={p} /></td><td><Schedule ws={p.workSchedule} /></td>
                    <td><LastUpdate p={p} /></td><td style={p.overdue ? { color: '#dc2626', fontWeight: 700 } : undefined}>{dmy(p.dueDate)}</td>
                    <td><button className="btn sm" onClick={(e) => { e.stopPropagation(); editProject(p) }}><Icon name="pencil" size={13} /> Edit</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        ) : <ListState loading={loading} error={error} onRetry={reload} text={data?.length ? 'No projects match your filters.' : 'Projects appear here once the Execution Head accepts a handover from Sales.'} />}
        {rows.length > PAGE && <Pager total={rows.length} page={cur} size={PAGE} onPage={setPage} />}
      </div>
    </>
  )
}
