import Icon from '../lib/icons.jsx'
import { useNavigate } from 'react-router-dom'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'

const CARDS = [
  ['1', 'Pending today', 'clock', '#f59e0b'],
  ['0', 'Updates submitted today', 'checkcircle', '#16a34a'],
  ['0', 'Delayed', 'alert', '#ef4444'],
]

export default function ExecutionTeamDashboard() {
  const nav = useNavigate()
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Hi, MUGESH</div>
          <div className="page-sub">{today} · 1 active site(s)</div>
        </div>
        <div className="ph-actions">
          <button className="btn pri" onClick={() => nav('/execution/submit-update')}><Icon name="plus" size={15} color="#fff" /> Submit Daily Update</button>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 20 }}>
        {CARDS.map(([v, label, icon, c], i) => (
          <div className="statc" key={i} style={{ background: c + '12', borderColor: c + '24', borderLeft: '4px solid ' + c }}>
            <div className="statc-top"><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
            <div className="statc-v" style={{ fontSize: 30 }}>{v}</div>
            <div className="statc-l" style={{ marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      <div className="sec-hd"><Icon name="build" size={15} /> My Assigned Sites</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
        <div style={{ border: '1px solid var(--line)', borderLeft: '4px solid var(--acc)', borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>fghj</div><Tag text="Medium" kind="blue" />
          </div>
          <div className="page-sub"><Icon name="pin" size={13} /> fghj</div>
          <Tag text="Work In Progress" kind="blue" />
          <div style={{ background: '#fdf6e3', border: '1px solid #f1e3b6', borderRadius: 10, padding: '12px 14px', fontSize: 13, lineHeight: 1.6 }}>
            📌 From Sales handover HO-2026-004<br />Salesperson: fghjk · Contact: 12345567899—98765<br />Lead time promised: 70 days
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <span style={{ color: '#b45309', fontWeight: 600, fontSize: 13 }}><Icon name="clock" size={13} /> Update pending</span>
            <button className="btn pri sm" onClick={() => nav('/execution/submit-update')}>Update</button>
          </div>
        </div>
      </div>
    </>
  )
}
