import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { exportCsv } from '../lib/exportCsv.js'

const GROUPS = [
  { date: '17-12-2026', n: 1, rows: [['fghj', '12:24 pm', 'wertyu', '—', '—', ['20 sheets', 'Required', 'red'], 'Work In Progress', '—']] },
  { date: '18-11-2026', n: 1, rows: [['fghj', '06:17 pm', 'wertyu', 'work started', 'roofing continuation', ['peb', 'Ordered', 'amber'], 'Work In Progress', '1']] },
  { date: '17-11-2026', n: 1, rows: [['PEB', '07:17 pm', 'SAMPLE', 'Construction work', 'continuation of basemant', ['Cement', 'Required', 'red'], 'Work In Progress', '1']] },
]
const inp = { border: '1px solid var(--line)', borderRadius: 10, height: 44, padding: '0 12px', background: 'var(--card)', color: 'var(--ink)', fontSize: 13.5 }

export default function ExecutionMyUpdates() {
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">My Updates</div><div className="page-sub">All updates you have submitted</div></div>
        <div className="ph-actions">
          <button className="btn" onClick={() => exportCsv('my-updates', ['Date', 'Site', 'Time', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Material Status', 'Status', 'Photos'], GROUPS.flatMap(g => g.rows.map(r => [g.date, r[0], r[1], r[2], r[3], r[4], r[5][0], r[5][1], r[6], r[7]])))}><Icon name="doc" size={14} /> Export</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 18 }}>
        {['Date', 'From', 'To'].map(l => <div className="field" key={l} style={{ minWidth: 150 }}><label>{l}</label><input type="date" onClick={e => e.currentTarget.showPicker?.()} style={inp} /></div>)}
        <div className="field" style={{ minWidth: 150 }}><label>Project / Site</label><select style={inp}><option>All sites</option></select></div>
        <div className="field" style={{ minWidth: 130 }}><label>Material</label><select style={inp}><option>Any</option></select></div>
      </div>

      {GROUPS.map((g, gi) => (
        <div className="panel" key={gi} style={{ marginBottom: 16 }}>
          <div className="panel-head"><div className="panel-title">{g.date}</div><span className="cell-sub">{g.n} update(s)</span></div>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{['Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
            <tbody>
              {g.rows.map((r, i) => (
                <tr key={i}>
                  <td><span className="u-txt"><button className="u-nm link" style={{ background: 'none', border: 0, textAlign: 'left' }} onClick={() => toast('Opening update')}>{r[0]}</button><span className="cell-sub">{r[1]}</span></span></td>
                  <td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td>
                  <td>{r[5][0]} <Tag text={r[5][1]} kind={r[5][2]} /></td>
                  <td><Tag text={r[6]} kind="blue" /></td>
                  <td>{r[7] === '—' ? <span className="mut">—</span> : <span className="tag t-gray"><Icon name="image" size={12} /> {r[7]}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      ))}
    </>
  )
}
