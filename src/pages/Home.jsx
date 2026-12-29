import { useNavigate } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { MODULES, ORDER } from '../data.js'
import { StatCards, Panel, Feed } from '../lib/ui.jsx'
import { useUser, canOpen, firstName, roleLabel } from '../lib/auth.js'
import { useErmSession } from '../lib/ermAuth.js'
import { useHrmsSession, hrmsPortal } from '../lib/hrmsAuth.js'
import { BarChart, Donut, Legend } from '../lib/charts.jsx'
import { useApi } from '../live/useLive.js'
import { short, timeAgo } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'
import '../styles/home.css'

export default function Home() {
  const nav = useNavigate()
  const user = useUser()
  const md = user.isSuperAdmin // company-wide figures are for Managing Directors only
  const overview = useApi('/overview'), { data, error, loading, reload } = overview
  // ERM and HRMS figures come from the original portals, once someone has signed in there.
  const erm = useErmSession(), hrms = useHrmsSession(), signedIn = { erm, hrms }
  const own = { erm: useApi(erm ? '/erm/stats' : null), hrms: useApi(hrms ? '/hrms/stats' : null) }, staff = own.hrms.data || (hrms ? [['…'], ['…']] : null)
  const c = data?.company
  const growth = c?.lastMonth ? Math.round(((c.month - c.lastMonth) / c.lastMonth) * 100) : null
  const activity = c ? ORDER.filter((id) => c.activity[id]).map((id) => ({ label: MODULES[id].short, value: c.activity[id], color: MODULES[id].accent })) : []
  // A module's three figures, or the reason there are none.
  const figures = (id) => {
    const from = own[id] || overview, rows = own[id] ? from.data : data?.modules[id]
    if (rows) return rows
    if (id in own && !signedIn[id]) return 'Sign in to this module to see its figures'
    if (from.error) return 'Figures could not be loaded'
    return data && !own[id] ? 'Sign in to this module to see its figures' : MODULES[id].stats.map((s) => ['…', s])
  }
  return (
    <div className="home">
      <section className="home-hero">
        <div className="hh-text">
          <span className="hh-role">{roleLabel(user) || 'Tesco Master CRM'}</span>
          <h1>Welcome back, {firstName(user)}</h1>
          <p>Your Tesco Structures applications in one place. Choose one to continue.</p>
        </div>
        <SteelFrame />
      </section>

      {md && !c && <div className="panel"><ListState loading={loading} error={error} onRetry={reload} text="" /></div>}
      {c && <StatCards items={[
        { grad: 'greenbrand', icon: 'wallet', val: short(c.month), label: `Orders (${c.monthLabel})`, sub: growth == null ? 'No orders last month' : `${growth >= 0 ? '+' : ''}${growth}% MoM` },
        { grad: 'blue', icon: 'trend', val: short(c.pipeline), label: 'Sales Pipeline', sub: `${c.deals} open deals` },
        { grad: 'purple', icon: 'build', val: c.sites, label: 'Active Sites', sub: `${c.delayed} delayed` },
        { grad: 'teal', icon: 'users', val: staff ? staff[0][0] : '—', label: 'Employees', sub: staff ? `${staff[1][0]} checked in today` : hrmsPortal.direct() ? 'From HRMS' : 'Sign in to HRMS to see this' },
      ]} />}

      <div className="sec-hd"><span className="si"><Icon name="grid" size={15} /></span>Applications</div>
      <div className="home-apps">
        {ORDER.filter(id => canOpen(id, user)).map(id => {
          const a = MODULES[id], f = figures(id)
          return (
            <button type="button" className="home-app" key={id} style={{ '--app': a.accent, '--app-soft': a.soft }} onClick={() => nav('/' + id)}>
              <span className="ha-top">
                <span className="ha-ic"><Icon name={a.icon} size={22} /></span>
                <span className="ha-name">{a.name}</span>
                <span className="ha-go"><Icon name="chev" size={16} /></span>
              </span>
              <span className="ha-desc">{a.desc}</span>
              {typeof f === 'string' ? <span className="ha-note">{f}</span>
                : <span className="ha-stats">{f.map((s, i) => <span key={i}><b>{s[0]}</b><small>{s[1]}</small></span>)}</span>}
            </button>
          )
        })}
      </div>

      {c && <>
      <div className="grid g-2-1 home-row">
        <Panel title="Confirmed orders by month" right={<span className="chip">₹ Cr · This year {short(c.year)}</span>}>
          <BarChart data={c.revenue} color="#43b02a" />
        </Panel>
        <Panel title="Module activity">
          {activity.length ? <div className="donut-wrap">
            <Donut segs={activity} center={[String(activity.reduce((n, x) => n + x.value, 0)), 'Actions']} />
            <Legend items={activity} />
          </div> : <ListState text="No activity in the last 30 days." />}
        </Panel>
      </div>

      <Panel title="Recent activity across all modules">
        {c.feed.length ? <Feed color="#43b02a" rows={c.feed.map((f) => ({ icon: MODULES[f.module]?.icon || 'bell', title: f.title, sub: `${MODULES[f.module]?.short || ''} · ${f.sub}`, time: timeAgo(f.at) }))} /> : <ListState text="Nothing has happened yet." />}
      </Panel>
      </>}
    </div>
  )
}

// Line drawing of a steel building for the banner: portal frames joined by purlins.
const BAYS = [0, 1, 2, 3, 4, 5]
const frame = (i) => { const x = 40 + i * 44, y = 196 - i * 15; return [[x, y], [x, y - 78], [x + 78, y - 116], [x + 156, y - 78], [x + 156, y]] }
const path = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L')
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
function SteelFrame() {
  const first = frame(0), last = frame(5)
  const start = [first[1], between(first[1], first[2], 0.5), first[2], between(first[2], first[3], 0.5), first[3], between(first[4], first[3], 0.5)]
  const end = [last[1], between(last[1], last[2], 0.5), last[2], between(last[2], last[3], 0.5), last[3], between(last[4], last[3], 0.5)]
  const a = frame(4), b = frame(5)
  return (
    <svg className="hh-art" viewBox="0 0 440 214" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={path([first[0], first[4], last[4], last[0], first[0]])} className="fa-floor" />
      <path d={start.map((p, i) => path([p, end[i]])).join('')} className="fa-purlin" />
      <path d={path([a[4], b[3]]) + path([b[4], a[3]])} className="fa-purlin" />
      {BAYS.slice(1).reverse().map((i) => <path key={i} d={path(frame(i))} className="fa-frame" />)}
      <path d={path(first)} className="fa-front" />
    </svg>
  )
}
