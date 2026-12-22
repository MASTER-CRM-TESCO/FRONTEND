import { useState } from 'react'
import { useParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES } from '../data.js'
import SalesDashboard from './SalesDashboard.jsx'
import DesignDashboard from './DesignDashboard.jsx'
import ExecutionDashboard from './ExecutionDashboard.jsx'
import { ErmDashboard } from './ErmPages.jsx'
import HrmsDashboard from './HrmsDashboard.jsx'
import ProcurementDashboard from './ProcurementPages.jsx'
import { StatCards, Panel, Table, Avatar, Tag, Bar, Feed, SecHd, Dropdown } from '../lib/ui.jsx'
import { BarChart, LineChart, Donut, HBars, Legend } from '../lib/charts.jsx'

function DashHeader({ mod }) {
  const now = new Date()
  const d = now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
  const t = now.toLocaleTimeString('en-GB', { hour12: false })
  return (
    <div className="dashbar">
      <div>
        <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <span className="dash-logo" style={{ background: mod.accent + '1f', color: mod.accent }}><Icon name={mod.icon} size={18} color={mod.accent} /></span>
          {mod.name}
        </div>
        <div className="page-sub" style={{ marginTop: 7 }}>Tesco Structures · {d} · <span className="live"><i />Live via API</span></div>
      </div>
      <div className="meta">
        <span>Updated {t}</span>
        <span className="fchip" style={{ height: 32, color: 'var(--acc)', borderColor: 'var(--acc)', background: 'var(--acc-soft)' }}>● Filter active</span>
        <button className="fchip" style={{ height: 32, cursor: 'pointer' }}><Icon name="activity" size={14} /> Refresh</button>
      </div>
    </div>
  )
}

const FILTER_DEFS = [
  ['period', 'This Month', ['Today', 'This Week', 'This Month', 'This Quarter', 'This Year', 'All Time']],
  ['branch', 'All Branches', ['All Branches', 'Head Office', 'Hosur', 'Chennai', 'Coimbatore', 'Bengaluru']],
  ['user', 'All Users', ['All Users', 'Saravanan', 'Praveenraja P', 'Thariq', 'Madhan', 'Sathish', 'Vimal R']],
  ['stage', 'All Stages', ['All Stages', 'New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']],
  ['source', 'All Sources', ['All Sources', 'Website', 'Referral', 'Meta Leads', 'Google Ads', 'Walk-in']],
]

function FilterBar({ mod }) {
  const defaults = Object.fromEntries(FILTER_DEFS.map(([k, d]) => [k, d]))
  const [vals, setVals] = useState(defaults)
  const set = (k, v) => setVals(s => ({ ...s, [k]: v }))
  const active = FILTER_DEFS.filter(([k, d]) => vals[k] !== d)

  return (
    <>
      <div className="filters">
        {FILTER_DEFS.map(([k, d, opts]) => (
          <Dropdown key={k} className="fchip" options={opts} value={vals[k]} onChange={v => set(k, v)} />
        ))}
        <button className="fapply" style={{ background: mod.accent }} onClick={() => setVals({ ...vals })}>Apply</button>
        <div style={{ flex: 1 }} />
        <button className="fchip" onClick={() => setVals(defaults)}>Reset</button>
        <span className="fchip"><Icon name="trend" size={14} /> Forecasting</span>
      </div>
      <div style={{ margin: '12px 0 2px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {active.length === 0
          ? <span className="periodchip">Period: {vals.period}</span>
          : active.map(([k, d]) => (
            <span className="periodchip" key={k}>{vals[k]} <span style={{ cursor: 'pointer' }} onClick={() => set(k, d)}>✕</span></span>
          ))}
      </div>
    </>
  )
}

function Charts({ id, c }) {
  switch (id) {
    case 'sales': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Revenue won" right={<span className="chip">₹ Cr</span>}><BarChart color={c} data={[{ label: 'Jul', value: 3.1 }, { label: 'Aug', value: 4.2 }, { label: 'Sep', value: 3.8 }, { label: 'Oct', value: 5.1 }, { label: 'Nov', value: 4.6 }, { label: 'Dec', value: 6.2 }]} /></Panel>
        <Panel title="Pipeline by stage"><div className="donut-wrap"><Donut segs={[{ value: 8, color: '#14b8a6' }, { value: 6, color: '#2563eb' }, { value: 5, color: '#7c3aed' }, { value: 4, color: '#f59e0b' }]} center={['23', 'Deals']} /><Legend items={[{ label: 'New', color: '#14b8a6' }, { label: 'Qualified', color: '#2563eb' }, { label: 'Proposal', color: '#7c3aed' }, { label: 'Negotiation', color: '#f59e0b' }]} /></div></Panel>
      </div>
      <Panel title="Active deals" right={<span className="chip">23 open</span>}>
        <Table cols={['Deal', 'Company', 'Owner', 'Stage', 'Value', 'Close']} rows={[
          ['PEB Factory', 'Comfort Modulars', <Avatar name="Thariq" />, <Tag text="Proposal" kind="violet" />, '₹1.4 Cr', '28 Dec'],
          ['G+4 Apartments', 'Sunrise Builders', <Avatar name="Madhan" />, <Tag text="Qualified" kind="blue" />, '₹3.2 Cr', '05 Jan'],
          ['Tech Park', 'Zenith Corp', <Avatar name="Agsal" />, <Tag text="Negotiation" kind="amber" />, '₹8.6 Cr', '10 Jan'],
          ['Tensile Roofing', 'Greenfield Co', <Avatar name="Akash" />, <Tag text="Won" kind="green" />, '₹1.1 Cr', '16 Dec'],
        ]} />
      </Panel>
    </>)
    case 'design': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Design throughput" right={<span className="chip">Approved / mo</span>}><LineChart labels={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} series={[{ color: c, data: [28, 34, 31, 40, 44, 48] }]} /></Panel>
        <Panel title="By stage"><div className="donut-wrap"><Donut segs={[{ value: 14, color: c }, { value: 6, color: '#f59e0b' }, { value: 48, color: '#16a34a' }]} center={['68', 'Items']} /><Legend items={[{ label: 'In progress', color: c }, { label: 'In review', color: '#f59e0b' }, { label: 'Approved', color: '#16a34a' }]} /></div></Panel>
      </div>
      <Panel title="Design requirements" right={<span className="chip">Design Head</span>}>
        <Table cols={['Req ID / Project', 'Scope', 'Priority', 'Due', 'Status']} rows={[
          ['REQ-023 · Comfort Modulars', 'PEB + Mezzanine', <Tag text="Urgent" kind="red" />, '11 Dec', <Tag text="In Progress" kind="blue" />],
          ['REQ-021 · Sunrise', 'G+4 Elevation 3D', <Tag text="High" kind="amber" />, '24 Dec', <Tag text="Waiting Review" kind="amber" />],
          ['REQ-020 · Greenfield', 'Tensile Canopy', <Tag text="Normal" kind="gray" />, '28 Dec', <Tag text="Revision" kind="red" />],
          ['REQ-018 · AVR', 'Warehouse Working Dwg', <Tag text="Normal" kind="gray" />, '02 Jan', <Tag text="Assigned" kind="teal" />],
        ]} />
      </Panel>
    </>)
    case 'execution': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Site progress trend" right={<span className="chip">Avg %</span>}><LineChart labels={['Wk1', 'Wk2', 'Wk3', 'Wk4', 'Wk5', 'Wk6']} series={[{ color: c, data: [58, 61, 63, 67, 71, 74] }]} /></Panel>
        <Panel title="Site status"><div className="donut-wrap"><Donut segs={[{ value: 28, color: c }, { value: 8, color: '#ef4444' }, { value: 6, color: '#16a34a' }]} center={['42', 'Sites']} /><Legend items={[{ label: 'Ongoing', color: c }, { label: 'Delayed', color: '#ef4444' }, { label: 'Finishing', color: '#16a34a' }]} /></div></Panel>
      </div>
      <div className="grid g-2-1">
        <Panel title="Project progress"><Table cols={['Project', 'Status', 'Progress']} rows={[
          ['Ashok Nagar Villa', <Tag text="Ongoing" kind="blue" />, <Bar pct={72} color={c} />],
          ['Velachery Apts', <Tag text="Ongoing" kind="blue" />, <Bar pct={45} color={c} />],
          ['OMR Tech Park', <Tag text="Delayed" kind="red" />, <Bar pct={30} color="#dc2626" />],
          ['Greenfield Canopy', <Tag text="Finishing" kind="green" />, <Bar pct={88} color="#16a34a" />],
        ]} /></Panel>
        <Panel title="Today's site updates"><Feed color={c} rows={[
          { icon: 'check', title: 'Column casting done — 2nd floor', sub: 'Ashok Nagar · R.Kumar', time: '2h' },
          { icon: 'box', title: 'Material request — 40 TMT bars', sub: 'Velachery · Head approval', time: '3h' },
          { icon: 'doc', title: 'Daily update submitted', sub: 'OMR · 4 photos', time: '4h' },
          { icon: 'clock', title: 'Delay flagged — rain hold', sub: 'Perungudi · 2 days', time: '5h' },
        ]} /></Panel>
      </div>
    </>)
    case 'hrms': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Attendance trend" right={<span className="chip">Present / day</span>}><LineChart labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']} series={[{ color: c, data: [22, 23, 24, 23, 24, 20] }]} /></Panel>
        <Panel title="By department"><div className="donut-wrap"><Donut segs={[{ value: 16, color: '#2563eb' }, { value: 15, color: '#4f46e5' }, { value: 5, color: '#7c3aed' }, { value: 4, color: '#f59e0b' }]} center={['24', 'Present']} /><Legend items={[{ label: 'Execution', color: '#2563eb' }, { label: 'Sales', color: '#4f46e5' }, { label: 'Digital Mktg', color: '#7c3aed' }, { label: 'Design', color: '#f59e0b' }]} /></div></Panel>
      </div>
      <Panel title="Department headcounts"><HBars items={[{ label: 'Execution Team', value: 16, color: c, disp: '16' }, { label: 'Sales Team', value: 15, color: c, disp: '15' }, { label: 'Digital Marketing', value: 5, color: c, disp: '5' }, { label: 'Design Team', value: 4, color: c, disp: '4' }, { label: 'Software Dev', value: 2, color: c, disp: '2' }]} /></Panel>
    </>)
    case 'erm': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Utilisation trend"><LineChart labels={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} series={[{ color: c, data: [71, 74, 76, 78, 76, 82] }]} /></Panel>
        <Panel title="Resource mix"><div className="donut-wrap"><Donut segs={[{ value: 34, color: c }, { value: 14, color: '#2563eb' }, { value: 6, color: '#f59e0b' }]} center={['54', 'Total']} /><Legend items={[{ label: 'People', color: c }, { label: 'Equipment', color: '#2563eb' }, { label: 'Idle', color: '#f59e0b' }]} /></div></Panel>
      </div>
      <Panel title="Team panel" right={<span className="chip">Manager Access</span>}><Table cols={['Member', 'Dept', 'Status', 'Phone']} rows={[
        [<Avatar name="Suganya S" />, 'Software Dev', <Tag text="Active" kind="green" />, '8438xxxxxx'],
        [<Avatar name="Suriya M" />, 'Software Dev', <Tag text="Active" kind="green" />, '9488xxxxxx'],
        [<Avatar name="Sudarshanram KK" />, 'UI UX', <Tag text="Inactive" kind="gray" />, '9952xxxxxx'],
      ]} /></Panel>
    </>)
    case 'procurement': return (<>
      <div className="grid g-2-1" style={{ marginBottom: 18 }}>
        <Panel title="Monthly spend" right={<span className="chip">₹ Lakh</span>}><BarChart color={c} data={[{ label: 'Apr', value: 84 }, { label: 'May', value: 96 }, { label: 'Jun', value: 72 }, { label: 'Jul', value: 110 }, { label: 'Aug', value: 98 }, { label: 'Sep', value: 128 }]} /></Panel>
        <Panel title="Spend by category"><div className="donut-wrap"><Donut segs={[{ value: 42, color: '#6d5cf0' }, { value: 26, color: '#19c6a6' }, { value: 18, color: '#f59e0b' }, { value: 14, color: '#ec4899' }]} center={['₹41L', 'total']} /><Legend items={[{ label: 'Steel 42%', color: '#6d5cf0' }, { label: 'Cement 26%', color: '#19c6a6' }, { label: 'Fittings 18%', color: '#f59e0b' }, { label: 'Logistics 14%', color: '#ec4899' }]} /></div></Panel>
      </div>
      <Panel title="Recent purchase orders" right={<span className="chip">416 total</span>}>
        <Table cols={['PO No', 'Vendor', 'Project', 'Amount', 'Status']} rows={[
          ['PO-2041', 'JSW Steel', 'Ashok Nagar', '₹42,00,000', <Tag text="Approved" kind="green" />],
          ['PO-2042', 'UltraTech', 'Velachery', '₹18,40,000', <Tag text="Pending" kind="amber" />],
          ['PO-2039', 'Tata BlueScope', 'OMR Park', '₹63,20,000', <Tag text="Delivered" kind="blue" />],
          ['PO-2038', 'ACC Cement', 'Warehouse', '₹22,10,000', <Tag text="Approved" kind="green" />],
        ]} />
      </Panel>
    </>)
    default: return null
  }
}

function FinCards({ items }) {
  return (
    <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((f, i) => (
        <div className="statc" key={i} style={{ background: f.color + '12', borderColor: f.color + '24' }}>
          <div className="statc-top">
            <span className="statc-l">{f.label}</span>
            <span className="statc-i" style={{ color: f.color }}><Icon name="wallet" size={18} color={f.color} /></span>
          </div>
          <div className="statc-v">{f.val}</div>
          <div className="statc-s">{f.sub}</div>
          {f.pct != null && <div className="fbar" style={{ marginTop: 12 }}><i style={{ width: f.pct + '%', background: f.color, display: 'block', height: '100%' }} /></div>}
        </div>
      ))}
    </div>
  )
}

export default function ModuleDashboard() {
  const { moduleId } = useParams()
  const mod = MODULES[moduleId]
  if (!mod) return <div className="placeholder"><h3>Module not found</h3></div>
  if (moduleId === 'sales') return <SalesDashboard />
  if (moduleId === 'design') return <DesignDashboard />
  if (moduleId === 'execution') return <ExecutionDashboard />
  if (moduleId === 'erm') return <div className="erm-scope"><ErmDashboard /></div>
  if (moduleId === 'hrms') return <HrmsDashboard />
  if (moduleId === 'procurement') return <ProcurementDashboard />
  return (
    <>
      <DashHeader mod={mod} />
      <FilterBar mod={mod} />
      <SecHd icon="chart">Key Metrics</SecHd>
      <StatCards items={mod.metrics} />
      <SecHd icon="wallet">Payment Financials</SecHd>
      <FinCards items={mod.fin} />
      <SecHd icon="activity">Analytics & Insights</SecHd>
      <Charts id={moduleId} c={mod.accent} />
    </>
  )
}
