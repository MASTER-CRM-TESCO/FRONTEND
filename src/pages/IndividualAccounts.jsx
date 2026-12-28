// View Individual Accounts: the Managing Director chooses an employee of a module and opens their
// account, view only. The log shows every view. Activity History lists what the employee has done.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ListPage from '../components/ListPage.jsx'
import Icon from '../lib/icons.jsx'
import { DEPARTMENTS, viewAccount } from '../lib/department.js'
import { viewed } from '../lib/viewing.js'
import { SALES_ROLES } from '../lib/role.js'
import { toast } from '../lib/toast.jsx'
import { dmy, dmyt, uniq } from '../lib/format.js'

const Strip = ({ text, icon, action, onAction }) => (
  <div className="view-strip"><Icon name="shield" size={16} /><span>{text}</span><button className="btn sm" onClick={onAction}><Icon name={icon} size={13} /> {action}</button></div>
)

const accounts = (id, open, showLog) => ({
  title: 'View Individual Accounts', sub: `Choose an employee of the ${DEPARTMENTS[id].name} to open their dashboard and records`, path: `/accounts/${id}`, name: (u) => u.name, empty: 'No employee accounts in this module yet.', search: 'Search by name or employee ID…',
  notice: () => <Strip text="Accounts open as view only: nothing can be changed. Every view is recorded." icon="clock" action="Viewing history" onAction={showLog} />,
  ...(id === 'sales' ? { tabs: [['All'], ...SALES_ROLES.slice(0, 2).map((r) => [`${r}s`, (u) => u.roles.includes(r)])] } : {}),
  cols: ['Employee', 'Employee ID', 'Role', 'Designation', 'Account', 'Action'],
  row: (u) => [{ av: u.name, sub: u.email }, u.employeeId, u.roles.join(', '), u.designation, u.isActive ? { tag: 'Active', k: 'green' } : { tag: 'Inactive', k: 'gray' }, { stack: u.roles.map((r) => ({ btn: u.roles.length > 1 ? `View as ${r}` : 'View account', kind: 'pri', title: `Open the account of ${u.name}`, run: () => open(u, r) })) }],
  details: (u) => [['Employee', u.name], ['Employee ID', u.employeeId], ['Email', u.email], ['Role', u.roles.join(', ')], ['Designation', u.designation], ['Account', u.isActive ? 'Active' : 'Inactive']],
  actions: (u) => u.roles.map((r) => ({ label: u.roles.length > 1 ? `View as ${r}` : 'View account', kind: 'pri', run: () => open(u, r) })),
})
const PAGES = { dashboard: 'Dashboard', activity: 'Activity History' }
const words = (p) => PAGES[p] || p.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
const log = (id, back) => ({
  title: 'Viewing History', sub: `Who opened which account of the ${DEPARTMENTS[id].name}, newest first`, path: `/accounts/${id}/log`, name: (v) => v.accountName, empty: 'No account has been viewed yet.',
  notice: () => <Strip text="This record is kept by the system and cannot be edited." icon="people" action="Employees" onAction={back} />,
  filters: ['From', 'To'], dateOf: (v) => new Date(v.startedAt).toLocaleDateString('en-CA'),
  cols: ['Viewed by', 'Employee', 'Role', 'Started', 'Ended', 'Records opened', 'Blocked changes'],
  row: (v) => [v.viewerName, { two: v.accountName, sub: v.employeeId }, v.role, dmyt(v.startedAt), v.endedAt ? dmyt(v.endedAt) : `Last seen ${dmyt(v.lastAt)}`, v.pages.filter((p) => !['overview', 'context'].includes(p)).map(words).join(', '), String(v.blocked || 0)],
})

export default function IndividualAccounts({ id }) {
  const [history, setHistory] = useState(false)
  const cfg = useMemo(() => {
    const open = async (u, role) => { try { await viewAccount(id, u, role) } catch (e) { toast(e.message, 'error') } }
    return history ? log(id, () => setHistory(false)) : accounts(id, open, () => setHistory(true))
  }, [id, history])
  return <ListPage key={String(history)} cfg={cfg} />
}

export function ActivityHistory({ id }) {
  const nav = useNavigate(), who = viewed(id)
  const cfg = useMemo(() => ({
    title: 'Activity History', sub: `What ${who.name} has done, as written in the records`, path: `/accounts/${id}/${who.id}/activity`, name: (a) => a.what, empty: 'No activity with this name in the records yet.',
    prepare: (rows) => rows.map((a, i) => ({ ...a, ref: a.id, id: String(i) })), dateOf: (a) => a.at.slice(0, 10),
    filters: ['From', 'To', { label: 'All records', options: (l) => uniq(l.map((a) => a.kind)), match: (a, v) => a.kind === v }],
    cols: ['When', 'Activity', 'Record', 'Details'],
    row: (a) => [a.at.length > 10 ? dmyt(a.at) : dmy(a.at), a.what, { two: a.name || a.ref, sub: [a.kind, a.ref].filter((x) => x && x !== a.name).join(' · ') }, a.note],
    actions: (a) => [a.link && { label: 'Open record', kind: 'pri', run: () => nav(a.link) }],
  }), [id, who.id, who.name, nav])
  return <ListPage cfg={cfg} />
}
