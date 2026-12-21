import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES, ORDER } from '../data.js'
import { StatCards, Panel, Feed } from '../lib/ui.jsx'
import { BarChart, Donut, Legend } from '../lib/charts.jsx'

export default function Home() {
  const nav = useNavigate()
  return (
    <>
      <div className="hero">
        <h1>Welcome back, Vimal 👋</h1>
        <p>Tesco Master CRM unifies Sales, Design, Execution, HRMS, ERM and Procurement into one enterprise command centre.</p>
        <div className="hero-stats">
          <div className="hs"><b>₹48.6 Cr</b><span>Total revenue YTD</span></div>
          <div className="hs"><b>₹28.6 Cr</b><span>Active pipeline</span></div>
          <div className="hs"><b>42</b><span>Live sites</span></div>
          <div className="hs"><b>128</b><span>Employees</span></div>
        </div>
      </div>

      <StatCards items={[
        { grad: 'greenbrand', icon: 'wallet', val: '₹6.2 Cr', label: 'Revenue (Dec)', sub: '+18% MoM' },
        { grad: 'blue', icon: 'trend', val: '₹28.6 Cr', label: 'Sales Pipeline', sub: '23 open deals' },
        { grad: 'purple', icon: 'build', val: '42', label: 'Active Sites', sub: '8 near handover' },
        { grad: 'teal', icon: 'users', val: '128', label: 'Employees', sub: '96% present today' },
      ]} />

      <div className="sec-hd"><span className="si"><Icon name="grid" size={15} /></span>Applications</div>
      <div className="apps-grid">
        {ORDER.map(id => {
          const a = MODULES[id]
          return (
            <div className="app-card" key={id} onClick={() => nav('/' + id)}>
              <div className="ac-top">
                <div className="app-ic" style={{ background: a.accent + '1f', color: a.accent }}><Icon name={a.icon} size={28} color={a.accent} /></div>
                <span style={{ color: 'var(--faint)' }}><Icon name="chev" size={18} /></span>
              </div>
              <h3>{a.name}</h3>
              <p>{a.desc}</p>
              <div className="ac-stats">{a.stats.map((s, i) => <div className="s" key={i}><b>{s[0]}</b><span>{s[1]}</span></div>)}</div>
              <div className="ac-open" style={{ color: a.accent }}>Open module <Icon name="chev" size={14} color={a.accent} /></div>
            </div>
          )
        })}
      </div>

      <div className="grid g-2-1" style={{ marginTop: 24 }}>
        <Panel title="Revenue by month" right={<span className="chip">₹ Cr</span>}>
          <BarChart data={[{ label: 'Jul', value: 3.1 }, { label: 'Aug', value: 4.2 }, { label: 'Sep', value: 3.8 }, { label: 'Oct', value: 5.1 }, { label: 'Nov', value: 4.6 }, { label: 'Dec', value: 6.2 }]} color="#43b02a" />
        </Panel>
        <Panel title="Module activity">
          <div className="donut-wrap">
            <Donut segs={[{ value: 34, color: '#4f46e5' }, { value: 22, color: '#2563eb' }, { value: 18, color: '#0d9488' }, { value: 14, color: '#ea7317' }]} center={['118', 'Actions']} />
            <Legend items={[{ label: 'Sales', color: '#4f46e5' }, { label: 'Execution', color: '#2563eb' }, { label: 'HRMS', color: '#0d9488' }, { label: 'Procurement', color: '#ea7317' }]} />
          </div>
        </Panel>
      </div>

      <div className="sec-hd"><span className="si"><Icon name="activity" size={15} /></span>Cross-module activity</div>
      <Panel title="Recent across all modules">
        <Feed color="#43b02a" rows={[
          { icon: 'trend', title: 'New deal won — Tensile Roofing', sub: 'Sales · ₹1.1 Cr', time: '1h' },
          { icon: 'build', title: 'Column casting completed', sub: 'Execution · Ashok Nagar', time: '2h' },
          { icon: 'check', title: 'G+4 Elevation approved', sub: 'Design · Ravi Kumar', time: '3h' },
          { icon: 'box', title: 'Material request → Procurement', sub: 'Execution · 40 TMT bars', time: '3h' },
          { icon: 'users', title: 'Leave approved — Divya Nair', sub: 'HRMS · 2 days', time: '5h' },
          { icon: 'receipt', title: 'PO-2041 approved — JSW Steel', sub: 'Procurement · ₹42L', time: '1d' },
        ]} />
      </Panel>
    </>
  )
}
