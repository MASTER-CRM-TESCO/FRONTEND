import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { exportCsv } from '../lib/exportCsv.js'
import { toast } from '../lib/toast.jsx'
import { dmy, dmyt, uniq } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { ListState, RecordDrawer, colorOf } from '../components/ListPage.jsx'
import { X_STATUS, MAT_STATUS, workOf, planOf, reportDetails, reportActions, ReportExtra, tag, mine } from '../lists/execution.jsx'

const inp = { border: '1px solid var(--line)', borderRadius: 10, height: 44, padding: '0 12px', background: 'var(--card)', color: 'var(--ink)', fontSize: 13.5 }

export default function ExecutionMyUpdates() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload } = useApi('/execution/daily-reports')
  const all = (data || []).filter((r) => mine(r.engineerName))
  const [f, setF] = useState({})
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const rows = all.filter((r) => (!f.Date || r.date === f.Date) && (!f.From || r.date >= f.From) && (!f.To || r.date <= f.To) && (!f.site || r.projectName === f.site) && (!f.material || (r.materialRequired && r.materialStatus !== 'Delivered')))
  const days = [...new Set(rows.map((r) => r.date))].sort().reverse()
  const open = all.find((r) => r.id === params.get('open'))
  const show = (id) => setParams(id ? { open: id } : {}, { replace: true })
  const csv = () => (rows.length ? exportCsv('my-updates', ['Date', 'Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Material Status', 'Status', 'Photos'], rows.map((r) => [dmyt(r.createdAt), r.projectName, r.clientName, workOf(r), planOf(r), r.materialRequired, r.materialStatus, r.status, r.photos?.length || 0])) : toast('There is nothing to export.', 'info'))
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">My Updates</div><div className="page-sub">All updates you have submitted</div></div>
        <div className="ph-actions"><button className="btn" onClick={csv}><Icon name="doc" size={14} /> Export</button></div>
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 18, alignItems: 'flex-end' }}>
        {['Date', 'From', 'To'].map((l) => <div className="field" key={l} style={{ minWidth: 150 }}><label>{l}</label><input type="date" value={f[l] || ''} onChange={set(l)} onClick={(e) => e.currentTarget.showPicker?.()} style={inp} /></div>)}
        <div className="field" style={{ minWidth: 150 }}><label>Project / Site</label><select style={inp} value={f.site || ''} onChange={set('site')}><option value="">All sites</option>{uniq(all.map((r) => r.projectName)).map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="field" style={{ minWidth: 130 }}><label>Material</label><select style={inp} value={f.material || ''} onChange={set('material')}><option value="">Any</option><option value="open">Open requests only</option></select></div>
        {Object.values(f).some(Boolean) && <button className="btn" onClick={() => setF({})}><Icon name="x" size={13} /> Clear</button>}
      </div>
      {!days.length && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text={all.length ? 'No updates match your filters.' : 'You have not submitted any updates yet.'} /></div>}
      {days.map((d) => {
        const list = rows.filter((r) => r.date === d)
        return (
          <div className="panel" key={d} style={{ marginBottom: 16 }}>
            <div className="panel-head"><div className="panel-title">{dmy(d)}</div><span className="cell-sub">{list.length} update(s)</span></div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr>{['Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{list.map((r) => (
                <tr key={r.id} className="row-click" onClick={() => show(r.id)}>
                  <td><span className="u-txt"><span className="u-nm">{r.projectName}</span><span className="cell-sub">{dmyt(r.createdAt).split(', ')[1]}</span></span></td>
                  <td>{r.clientName || '—'}</td><td>{workOf(r) || '—'}</td><td>{planOf(r) || '—'}</td>
                  <td>{r.materialRequired ? <>{r.materialRequired} <Tag text={r.materialStatus} kind={colorOf(MAT_STATUS, r.materialStatus)} /></> : <span className="mut">—</span>}</td>
                  <td><Tag text={r.status} kind={colorOf(X_STATUS, r.status)} /></td>
                  <td>{r.photos?.length ? <span className="tag t-gray"><Icon name="image" size={12} /> {r.photos.length}</span> : <span className="mut">—</span>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        )
      })}
      {open && <RecordDrawer rec={open} cells={[tag(X_STATUS, open.status)]} onClose={() => show(null)} cfg={{ title: 'Daily Update', name: (r) => r.projectName, details: reportDetails, extra: (r) => <ReportExtra r={r} />, actions: reportActions(nav) }} />}
    </>
  )
}
