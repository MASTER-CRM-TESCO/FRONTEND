// Daily site updates by date: every update for the Execution Head, the member's own in My Updates.
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { act } from '../lib/act.js'
import { confirmDialog } from '../lib/dialog.jsx'
import { printPage, tableHtml } from '../lib/files.js'
import { exportCsv } from '../lib/exportCsv.js'
import { dmy, dmyt, uniq } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState, RecordDrawer, colorOf } from '../components/ListPage.jsx'
import { X_STATUS, MAT_STATUS, workOf, planOf, reportDetails, reportActions, ReportExtra, tag, mine, isHead } from '../lists/execution.jsx'

const inp = { border: '1px solid var(--line)', borderRadius: 10, height: 44, padding: '0 12px', background: 'var(--card)', color: 'var(--ink)', fontSize: 13.5 }
const KEYS = ['date', 'from', 'to', 'engineer', 'site', 'material', 'status']
const time = (r) => dmyt(r.createdAt).split(', ')[1]
const materialOf = (r) => (r.materialRequired ? `${r.materialRequired} (${r.materialStatus})` : '')

export default function ExecutionReports({ all }) {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload } = useApi('/execution/daily-reports')
  const [q, setQ] = useState('')
  const list = (data || []).filter((r) => all || mine(r.engineerName))
  const f = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || '']))
  const put = (patch) => { const n = new URLSearchParams(params); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setParams(n, { replace: true }) }
  // One day and a range of days cannot both apply.
  const set = (k) => (e) => put({ [k]: e.target.value, ...(k === 'date' ? { from: '', to: '' } : k === 'from' || k === 'to' ? { date: '' } : {}) })
  const rows = list.filter((r) => (!f.date || r.date === f.date) && (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to) && (!f.engineer || r.engineerName === f.engineer) && (!f.site || r.projectName === f.site)
    && (!f.material || (r.materialRequired && r.materialStatus !== 'Delivered')) && (!f.status || r.status === f.status) && `${r.projectName} ${r.engineerName} ${r.clientName} ${workOf(r)}`.toLowerCase().includes(q.trim().toLowerCase()))
  const days = [...new Set(rows.map((r) => r.date))].sort().reverse()
  const open = list.find((r) => r.id === params.get('open'))
  const filtered = Object.values(f).some(Boolean) || q
  const name = `daily-reports-${f.date || f.from || 'all'}`
  const excel = () => exportCsv(name, ['Date', 'Engineer', 'Site', 'Client', 'Location', "Today's Work Progress", 'Work Completed Today', "Tomorrow's Work Plan", 'Material Required', 'Material Status', 'Issues or Challenges', 'Additional Remarks', 'Project Status', 'Photos'],
    rows.map((r) => [dmyt(r.createdAt), r.engineerName, r.projectName, r.clientName, r.location, workOf(r), r.workCompleted, planOf(r), r.materialRequired, r.materialStatus, r.issues, r.remarks, r.status, r.photos?.length || 0]))
  const pdf = () => printPage(all ? 'Daily Reports' : 'My Updates', days.map((d) => `<h2>${dmy(d)}</h2>${tableHtml(['Time', 'Engineer', 'Site', 'Client', "Today's Work", "Tomorrow's Plan", 'Material', 'Issues / Remarks', 'Status'],
    rows.filter((r) => r.date === d).map((r) => [time(r), r.engineerName, r.projectName, r.clientName || '-', workOf(r), planOf(r), materialOf(r) || '-', [r.issues, r.remarks].filter(Boolean).join(' / '), r.status]))}`).join(''))
  async function remove(r) {
    if (!(await confirmDialog({ title: 'Delete this update?', message: `${r.projectName} · ${dmy(r.date)} · ${r.engineerName}. This cannot be undone.`, confirmLabel: 'Delete', danger: true }))) return
    if (await act(() => api.del(`/execution/daily-reports/${r.id}`), 'Update deleted')) put({ open: '' })
  }
  const actions = (r) => [...(isHead() ? [{ label: 'Delete', kind: 'danger-btn', run: () => remove(r) }] : []), ...reportActions(nav)(r)]
  const Select = ({ k, label, any, options }) => <div className="field" style={{ minWidth: 150 }}><label>{label}</label><select style={inp} value={f[k]} onChange={set(k)}><option value="">{any}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
  const same = (l) => uniq(l).map((x) => [x, x])
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">{all ? 'Daily Reports' : 'My Updates'}</div><div className="page-sub">{all ? 'Every submitted site update, stored date-wise' : 'All updates you have submitted'}</div></div>
        <div className="ph-actions">
          <button className="btn" disabled={!rows.length} onClick={excel}><Icon name="doc" size={14} /> Excel</button><button className="btn" disabled={!rows.length} onClick={pdf}><Icon name="download" size={14} /> PDF</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 18, alignItems: 'flex-end' }}>
        {[['date', 'Date'], ['from', 'From'], ['to', 'To']].map(([k, l]) => <div className="field" key={k} style={{ minWidth: 150 }}><label>{l}</label><input type="date" value={f[k]} onChange={set(k)} onClick={(e) => e.currentTarget.showPicker?.()} style={inp} /></div>)}
        {all && Select({ k: 'engineer', label: 'Engineer', any: 'All engineers', options: same([...list.map((r) => r.engineerName), f.engineer].filter(Boolean)) })}
        {Select({ k: 'site', label: 'Project / Site', any: 'All sites', options: same(list.map((r) => r.projectName)) })}
        {Select({ k: 'material', label: 'Material', any: 'Any', options: [['open', 'Open requests only']] })}
        {all && Select({ k: 'status', label: 'Status', any: 'All statuses', options: X_STATUS.map(([s]) => [s, s]) })}
        {all && <div className="field" style={{ minWidth: 180 }}><label>Search</label><input value={q} placeholder="Site, engineer or work" onChange={(e) => setQ(e.target.value)} style={inp} /></div>}
        {filtered && <button className="btn" onClick={() => { setQ(''); setParams({}, { replace: true }) }}><Icon name="x" size={13} /> Clear</button>}
      </div>
      {!days.length && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text={filtered ? 'No reports found. Try changing the filters.' : 'Daily updates will appear here once submitted.'} /></div>}
      {days.map((d) => {
        const group = rows.filter((r) => r.date === d)
        return (
          <div className="panel" key={d} style={{ marginBottom: 16 }}>
            <div className="panel-head"><div className="panel-title">{dmy(d)}</div><span className="cell-sub">{group.length} update(s)</span></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr>{[...(all ? ['Engineer'] : []), 'Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{group.map((r) => (
                <tr key={r.id} className="row-click" onClick={() => put({ open: r.id })}>
                  {all && <td><span className="u-txt"><span className="u-nm">{r.engineerName}</span><span className="cell-sub">{time(r)}</span></span></td>}
                  <td><span className="u-txt"><span className="u-nm">{r.projectName}</span>{!all && <span className="cell-sub">{time(r)}</span>}</span></td>
                  <td>{r.clientName || '—'}</td><td style={{ whiteSpace: 'normal' }}>{workOf(r) || '—'}</td><td style={{ whiteSpace: 'normal' }}>{planOf(r) || '—'}</td>
                  <td>{r.materialRequired ? <>{r.materialRequired} <Tag text={r.materialStatus} kind={colorOf(MAT_STATUS, r.materialStatus)} /></> : <span className="mut">—</span>}</td>
                  <td><Tag text={r.status} kind={colorOf(X_STATUS, r.status)} /></td>
                  <td>{r.photos?.length ? <span className="tag t-gray" style={{ whiteSpace: 'nowrap' }}><Icon name="image" size={12} /> {r.photos.length}</span> : <span className="mut">—</span>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        )
      })}
      {open && <RecordDrawer rec={open} cells={[tag(X_STATUS, open.status)]} onClose={() => put({ open: '' })} cfg={{ title: 'Daily Update', name: (r) => r.projectName, details: reportDetails, extra: (r) => <ReportExtra key={r.id} r={r} />, actions }} />}
    </>
  )
}
