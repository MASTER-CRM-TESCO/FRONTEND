import Icon from '../lib/icons.jsx'
import { Panel, Table, Avatar, Tag, Feed } from '../lib/ui.jsx'
import { getDesignRole } from '../lib/role.js'
import DesignTeamDashboard from './DesignTeamDashboard.jsx'

/* [label, value, sub (colored), note (muted), icon, tint] */
const CARDS = [
  ['New Design Requests', '2', 'Awaiting triage', 'From sales team', 'inbox', '#6366f1'],
  ['Pending Assignment', '3', 'Allocating', 'Needs designer', 'userx', '#f59e0b'],
  ['Active Projects', '8', 'Active drawing', 'In production', 'clock', '#2563eb'],
  ['Pending Review', '0', 'Needs approval', 'Drawing submittals', 'alert', '#7c3aed'],
  ['Client Revisions', '3', 'Active cycles', 'Review adjustments', 'doc', '#ef4444'],
  ['Overdue Tasks', '8', 'Overdue SLA', 'Requires attention', 'xcircle', '#ef4444'],
  ['Completed This Week', '9', 'This week', 'Ready for site', 'checkcircle', '#16a34a'],
]

function Stat({ d }) {
  const [label, val, sub, note, icon, c] = d
  return (
    <div className="statc" style={{ background: c + '12', borderColor: c + '24' }}>
      <div className="statc-top"><span className="statc-l">{label}</span><span className="statc-i" style={{ color: c }}><Icon name={icon} size={18} color={c} /></span></div>
      <div className="statc-v">{val}</div>
      <div className="statc-s" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ color: c, fontWeight: 700 }}>{sub}</span><span>{note}</span>
      </div>
    </div>
  )
}

export default function DesignDashboard() {
  if (getDesignRole() === 'Design Team') return <DesignTeamDashboard />
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">Design Head · Tesco Structures — drawings, assignments and approvals</div>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 18 }}>
        {CARDS.map((d, i) => <Stat d={d} key={i} />)}
      </div>

      <Panel title="Request & Assign Task">
        <div className="empty" style={{ padding: '34px 0' }}><Icon name="inbox" size={28} /><p>No drawing submittals waiting approval.</p></div>
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title="Priority Design Tasks & Submittals" right={<button className="btn">View All Requests</button>}>
        <Table cols={['Request ID', 'Project / Client', 'Project Type', 'Lead ID', 'Design Type', 'Status']} rows={[
          ['REQ-2026-010', <Avatar name="Janathul" sub="PEB Factory" />, 'PEB', 'LD-1003', 'Structural', <Tag text="In Progress" kind="blue" />],
          ['REQ-2026-009', <Avatar name="BSH" sub="Tensile Canopy" />, 'Other', 'LD-001', '3D', <Tag text="Waiting Review" kind="amber" />],
          ['REQ-2026-008', <Avatar name="Krishnan Moorthy" sub="Warehouse" />, 'PEB', 'LD-002', 'Structural', <Tag text="Assigned" kind="teal" />],
          ['REQ-2026-007', <Avatar name="BSH" sub="Tensile Canopy" />, 'PEB', 'LD-1001', '2D + 3D', <Tag text="In Progress" kind="blue" />],
          ['REQ-2026-006', <Avatar name="Krishnan Moorthy" sub="Warehouse" />, 'PEB', 'LD-1002', 'Structural', <Tag text="Completed" kind="green" />],
        ]} />
      </Panel>

      <div style={{ height: 18 }} />
      <Panel title="Recent Department Activity">
        <Feed color="#7c3aed" rows={[
          { icon: 'activity', title: 'Yasar Arafath A updated status REQ-2026-023 → In Progress', sub: '09 Dec 2026, 11:43 am', time: '13d' },
          { icon: 'userx', title: 'Karthick M assigned REQ-2026-023 → Yasar Arafath A', sub: '09 Dec 2026, 11:40 am', time: '13d' },
          { icon: 'doc', title: 'Karthick M edited request REQ-2026-022', sub: '30 Nov 2026, 06:50 pm', time: '22d' },
          { icon: 'inbox', title: 'New request REQ-2026-021 received from Sales team', sub: '28 Nov 2026, 10:12 am', time: '24d' },
        ]} />
      </Panel>
    </>
  )
}
