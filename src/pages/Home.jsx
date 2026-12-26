import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES, ORDER } from '../data.js'
import { StatCards, Panel, Feed } from '../lib/ui.jsx'
import { useUser, canOpen, firstName } from '../lib/auth.js'
import { useErmSession } from '../lib/ermAuth.js'
import { BarChart, Donut, Legend } from '../lib/charts.jsx'
import { useApi } from '../live/useLive.js'
import { short, timeAgo } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'

export default function Home() {
  const nav = useNavigate()
  const user = useUser()
  const md = user.isSuperAdmin // company-wide figures are for Managing Directors only
  const { data, error, loading, reload } = useApi('/overview')
  const erm = useErmSession(), ermStats = useApi(erm ? '/erm/stats' : null).data
  const c = data?.company
  const growth = c?.lastMonth ? Math.round(((c.month - c.lastMonth) / c.lastMonth) * 100) : null
  const activity = c ? ORDER.filter((id) => c.activity[id]).map((id) => ({ label: MODULES[id].short, value: c.activity[id], color: MODULES[id].accent })) : []
  return (
    <>
      <div className="hero">
        <h1>Welcome back, {firstName(user)} 👋</h1>
        <p>Tesco Master CRM unifies Sales, Design, Execution, HRMS, ERM and Procurement into one enterprise command centre.</p>
        {c && <div className="hero-stats">
          <div className="hs"><b>{short(c.year)}</b><span>Orders confirmed this year</span></div>
          <div className="hs"><b>{short(c.pipeline)}</b><span>Active pipeline</span></div>
          <div className="hs"><b>{c.sites}</b><span>Live sites</span></div>
          <div className="hs"><b>{c.employees}</b><span>Employees</span></div>
        </div>}
      </div>

      {md && !c && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="" /></div>}
      {c && <StatCards items={[
        { grad: 'greenbrand', icon: 'wallet', val: short(c.month), label: `Orders (${c.monthLabel})`, sub: growth == null ? 'No orders last month' : `${growth >= 0 ? '+' : ''}${growth}% MoM` },
        { grad: 'blue', icon: 'trend', val: short(c.pipeline), label: 'Sales Pipeline', sub: `${c.deals} open deals` },
        { grad: 'purple', icon: 'build', val: c.sites, label: 'Active Sites', sub: `${c.delayed} delayed` },
        { grad: 'teal', icon: 'users', val: c.employees, label: 'Employees', sub: `${data.modules.hrms?.[1]?.[0] || '0%'} present today` },
      ]} />}

      <div className="sec-hd"><span className="si"><Icon name="grid" size={15} /></span>Applications</div>
      <div className="apps-grid">
        {ORDER.filter(id => canOpen(id, user)).map(id => {
          const a = MODULES[id]
          return (
            <div className="app-card" key={id} onClick={() => nav('/' + id)}>
              <div className="ac-top">
                <div className="app-ic" style={{ background: a.accent + '1f', color: a.accent }}><Icon name={a.icon} size={28} color={a.accent} /></div>
                <span style={{ color: 'var(--faint)' }}><Icon name="chev" size={18} /></span>
              </div>
              <h3>{a.name}</h3>
              <p>{a.desc}</p>
              <div className="ac-stats">{((id === 'erm' ? ermStats : data?.modules[id]) || a.stats.map((s) => [id === 'erm' && !erm ? '—' : '…', s])).map((s, i) => <div className="s" key={i}><b>{s[0]}</b><span>{s[1]}</span></div>)}</div>
              <div className="ac-open" style={{ color: a.accent }}>Open module <Icon name="chev" size={14} color={a.accent} /></div>
            </div>
          )
        })}
      </div>

      {c && <>
      <div className="grid g-2-1" style={{ marginTop: 24 }}>
        <Panel title="Confirmed orders by month" right={<span className="chip">₹ Cr</span>}>
          <BarChart data={c.revenue} color="#43b02a" />
        </Panel>
        <Panel title="Module activity">
          {activity.length ? <div className="donut-wrap">
            <Donut segs={activity} center={[String(activity.reduce((n, x) => n + x.value, 0)), 'Actions']} />
            <Legend items={activity} />
          </div> : <ListState text="No activity in the last 30 days." />}
        </Panel>
      </div>

      <div className="sec-hd"><span className="si"><Icon name="activity" size={15} /></span>Cross-module activity</div>
      <Panel title="Recent across all modules">
        {c.feed.length ? <Feed color="#43b02a" rows={c.feed.map((f) => ({ icon: MODULES[f.module]?.icon || 'bell', title: f.title, sub: `${MODULES[f.module]?.short || ''} · ${f.sub}`, time: timeAgo(f.at) }))} /> : <ListState text="Nothing has happened yet." />}
      </Panel>
      </>}
    </>
  )
}
