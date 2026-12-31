// Settings › User & Role Management, for the Managing Directors: who may use Master CRM, in which
// department and role. The server checks every entry again and writes the audit log.
import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag, Dropdown } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { useUser } from '../lib/auth.js'
import { useApi } from '../live/useLive.js'
import { formDialog, confirmDialog, infoDialog, closeDialog } from '../lib/dialog.jsx'
import { dmyt } from '../lib/format.js'
import { MODULES } from '../data.js'
import { ListState } from './ListPage.jsx'
import UserConflict from './UserConflict.jsx'
import { resetPassword } from './TeamAccounts.jsx'

const MD = 'Managing Director'
const TABS = ['Employees', 'Roles', 'Not added yet', 'Audit log']
const DEPARTMENTS = [['md', 'Management'], ['hrms', 'HRMS'], ['erm', 'ERM'], ['sales', 'Sales'], ['procurement', 'Procurement'], ['design', 'Design'], ['execution', 'Execution']]
const deptName = (id) => DEPARTMENTS.find(([d]) => d === id)?.[1] || id
const portalName = (id) => (id === 'erm' || id === 'hrms' ? deptName(id) : MODULES[id].name)
const PLACES = ['', '2', '3', '4', '5', '6'] // department, department2, …

// Someone's grants as shown and edited here. ERM belongs to everyone, so it counts only on its own.
const grantsOf = (u) => { const work = u.access.filter((g) => g.module !== 'erm'); return u.isSuperAdmin ? [{ module: 'md', role: MD }] : work.length ? work : [{ module: 'erm', role: 'ERM' }] }
const accessIn = (v) => (v.department === 'md' ? [] : PLACES.map((n) => ({ module: v[`department${n}`], role: v[`role${n}`] })).filter((g, i) => g.module && g.role && (i === 0 || v.department !== 'erm')))

// Says what a saved change means for the person's next login, until it has been read.
function told(message, r) {
  closeDialog()
  saved(message)
  if (r?.warning) infoDialog({ title: message, width: 520, body: <p className="um-told">{r.warning.replace(/^Saved\. /, '')}</p> })
}

// u: the employee to change. start: values of a new one. typed: what was entered before, when the
// form opens again.
function employeeForm(ctx, u, start = {}, typed) {
  const { catalog, connected, me } = ctx
  const rolesOf = (d) => (d === 'md' ? [MD] : catalog[d]?.roles || [])
  const held = u ? grantsOf(u) : start.access || []
  const places = PLACES.slice(0, Math.max(3, held.length))
  // The same department and role is offered once only.
  const freeRoles = (v, i) => { const d = v[`department${places[i]}`]; return rolesOf(d).filter((r) => !places.slice(0, i).some((n) => v[`department${n}`] === d && v[`role${n}`] === r)) }
  const moreDepartments = (v, i) => [['', 'None'], ...DEPARTMENTS.slice(3), ['hrms', 'HRMS']].filter(([d]) => !d || d === v[`department${places[i]}`] || rolesOf(d).some((r) => !places.slice(0, i).some((n) => v[`department${n}`] === d && v[`role${n}`] === r)))
  // Whose password is it: of Master CRM, or of the portals where this person works?
  const isOwn = (v) => v.department === 'md' || accessIn(v).some((g) => !connected.includes(g.module))
  const chosen = (v) => !!v.department && !!v.role
  const needsNew = (v) => chosen(v) && isOwn(v) && (!u || u.login !== 'master')
  const mayNew = (v) => needsNew(v) || (chosen(v) && isOwn(v) && u.id !== me)
  const same = (a, b) => a.trim() !== '' && a.trim().toLowerCase() === b.trim().toLowerCase()
  const send = async (body, resolve) => {
    const all = { ...body, ...(resolve ? { resolve } : {}) }
    const r = u ? await api.patch(`/users/${u.id}`, all) : await api.post('/users', { ...all, ...(start.person ? { person: start.person } : {}) })
    told(u ? 'Employee updated' : `${body.name} added`, r)
  }
  formDialog({
    title: u ? `Edit employee: ${u.name}` : 'Add Employee', width: 720, submitLabel: u ? 'Save Changes' : 'Save Employee',
    message: u ? 'This changes Master CRM only. The accounts in the original portals stay as they are.' : 'Enter the login this person already uses in their Tesco portal. It is checked with that portal when you save.',
    values: typed || {
      name: '', employeeId: '', email: '', username: '', phone: '', designation: '', isActive: true, ...(u || start),
      ...Object.fromEntries(held.flatMap((g, i) => [[`department${PLACES[i]}`, g.module], [`role${PLACES[i]}`, g.role]])),
    },
    onChange: (k, v, s) => {
      if (k === 'email' && (!s.username || same(s.username, s.email || ''))) return { username: v }
      const n = /^department(\d?)$/.exec(k)
      if (!n) return undefined
      const free = freeRoles({ ...s, [k]: v }, places.indexOf(n[1]))
      return { [`role${n[1]}`]: free.length === 1 ? free[0] : '' }
    },
    fields: [
      { k: 'name', label: 'Employee Name', required: true }, { k: 'employeeId', label: 'Employee ID', required: !u },
      { k: 'email', label: 'Company Email', type: 'email', required: (v) => chosen(v) && isOwn(v), help: 'Leave empty only if this person has none.' },
      { k: 'username', label: 'Username', required: true, help: 'The email, username or ID they log in with.' },
      ...places.flatMap((n, i) => [
        { k: `department${n}`, label: i ? `Department ${i + 1} (optional)` : 'Department', type: 'select', required: !i, placeholder: i ? 'None' : 'Select department', options: i ? (v) => moreDepartments(v, i) : DEPARTMENTS, show: (v) => !i || (!['md', 'erm'].includes(v.department) && !!v[`role${places[i - 1]}`]) },
        { k: `role${n}`, label: i ? `Role in department ${i + 1}` : 'Role', type: 'select', placeholder: 'Select role', required: true, options: (v) => (i ? freeRoles(v, i) : rolesOf(v.department)), show: (v) => !i || (!['md', 'erm'].includes(v.department) && !!v[`department${n}`]), check: (r, v) => (i && !freeRoles(v, i).includes(r) ? 'This department and role is chosen above already' : '') },
      ]),
      { k: 'password', label: 'Portal Password', type: 'password', show: (v) => chosen(v) && !isOwn(v), required: (v) => !u && !start.person && v.isActive, help: u ? 'Optional. Fill in to check the login now, else it is checked when they next log in. It does not change their password in the portal.' : start.person ? 'Not needed: their portal has confirmed this login.' : 'Checked with their portal and never stored.' },
      { k: 'newPassword', label: u && u.login === 'master' ? 'New Master CRM Password' : 'Master CRM Password', type: 'password', show: mayNew, required: needsNew, check: (v) => (v.length < 8 ? 'At least 8 characters' : ''), help: u && u.login === 'master' ? 'Optional. Leave empty to keep the present one.' : 'Stored encrypted. Nobody can read it.' },
      { k: 'confirm', label: 'Confirm Password', type: 'password', show: (v) => mayNew(v) && (needsNew(v) || !!v.newPassword), required: true, check: (v, all) => (v !== all.newPassword ? 'Passwords do not match' : '') },
      { k: 'isActive', label: 'Access Status', type: 'select', options: [[true, 'Active'], [false, 'Inactive']] },
      { k: 'phone', label: 'Phone', type: 'phone' }, { k: 'designation', label: 'Designation' },
    ],
    onSubmit: async (v) => {
      const password = mayNew(v) ? v.newPassword : !isOwn(v) ? v.password : ''
      const body = { ...Object.fromEntries(['name', 'employeeId', 'email', 'username', 'phone', 'designation'].map((k) => [k, String(v[k] || '').trim()])), isActive: v.isActive, isSuperAdmin: v.department === 'md', access: accessIn(v), ...(password ? { password } : {}) }
      try { await send(body) } catch (e) {
        if (e.code !== 'CONFLICT') throw e
        const back = () => employeeForm(ctx, u, start, v)
        infoDialog({ title: 'Already used by another account', width: 760, plain: true, body: <UserConflict conflicts={e.conflicts} body={body} old={u} me={me} rolesText={rolesText} onBack={back} send={send} onEdit={(other) => employeeForm(ctx, other)} /> })
      }
    },
  })
}
const rolesText = (u) => grantsOf({ ...u, access: u.access || [] }).map((g) => (g.module === 'md' ? g.role : `${deptName(g.module)}: ${g.role}`)).join(', ')
function resetLogin(u) {
  if (u.login === 'master') { resetPassword(`/users/${u.id}/password`, u); return }
  formDialog({
    title: `Reset login of ${u.name}`, submitLabel: 'Reset Login', values: { username: u.username },
    message: `${u.name} logs in with their ${u.portalName} password, which can only be changed there. A reset signs them out of Master CRM and has their login checked again.`,
    fields: [{ k: 'username', label: 'Username', required: true }, { k: 'password', label: 'Portal Password', type: 'password', help: 'Optional. Without it, the login is checked when they next log in.' }],
    onSubmit: async (v) => saved('Login reset', await api.post(`/users/${u.id}/check`, { username: v.username.trim(), ...(v.password ? { password: v.password } : {}) })),
  })
}
async function toggle(u) {
  if (u.isActive && !(await confirmDialog({ title: `Deactivate ${u.name}?`, message: 'They are signed out of Master CRM and cannot log in here until you activate them again. Their login in the original portals keeps working.', confirmLabel: 'Deactivate', danger: true }))) return
  act(() => api.patch(`/users/${u.id}`, { isActive: !u.isActive }), u.isActive ? 'Access deactivated' : 'Access activated')
}

// openToAll: may people who are not in the list log in with their portal login?
async function remove(u, openToAll) {
  const then = openToAll
    ? 'If they have a working portal login, they can still log in here with the role their portal gives them, because “Only employees added here can log in” is off. To keep someone out, turn that on or use Deactivate instead.'
    : 'They cannot log in to Master CRM any more, unless you add them again.'
  if (!(await confirmDialog({ title: `Delete ${u.name}?`, message: `The Master CRM account of ${u.name} (${u.employeeId || u.username}, ${rolesText(u)}) is deleted for good and signed out. Work records and accounts in the original portals stay as they are. ${then}`, confirmLabel: 'Delete', danger: true }))) return
  act(() => api.del(`/users/${u.id}`), `${u.name} deleted`)
}

function Table({ head, children }) {
  return <div className="tbl-wrap"><table className="tbl"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
}
const Two = ({ a, b }) => <span className="u-txt"><span className="u-nm">{a}</span>{b && <span className="cell-sub">{b}</span>}</span>

function Employees({ ctx, loading, error, reload }) {
  const me = useUser(), entry = useApi('/users/entry')
  const [q, setQ] = useState(''), [dept, setDept] = useState('All departments'), [status, setStatus] = useState('All statuses')
  const users = ctx?.users || [], text = q.trim().toLowerCase()
  const rows = users.filter((u) => (!text || [u.name, u.email, u.username, u.employeeId, u.designation].some((x) => String(x || '').toLowerCase().includes(text)))
    && (dept === 'All departments' || grantsOf(u).some((g) => deptName(g.module) === dept)) && (status === 'All statuses' || (status === 'Active') === u.isActive))
  return (
    <>
      <div className="um-bar">
        <input aria-label="Search employees" placeholder="Search by name, ID or email…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Dropdown className="sel" options={['All departments', ...DEPARTMENTS.map(([, n]) => n)]} value={dept} onChange={setDept} />
        <Dropdown className="sel" options={['All statuses', 'Active', 'Inactive']} value={status} onChange={setStatus} />
      </div>
      {rows.length ? (
        <Table head={['Employee', 'Username', 'Department & Role', 'Login', 'Status', 'Actions']}>
          {rows.map((u) => (
            <tr key={u.id}>
              <td><Two a={u.name} b={[u.employeeId, u.designation].filter(Boolean).join(' · ')} /></td>
              <td><Two a={u.username} b={u.email !== u.username ? u.email : ''} /></td>
              <td>{grantsOf(u).map((g) => <Two key={g.module + g.role} a={g.role} b={deptName(g.module)} />)}</td>
              <td><Two a={u.login === 'master' ? 'Master CRM password' : `${u.portalName} login`} b={u.checked ? (u.lastLoginAt ? `Last login ${dmyt(u.lastLoginAt)}` : 'Not logged in yet') : 'Checked at their next login'} /></td>
              <td><Tag text={u.isActive ? 'Active' : 'Inactive'} kind={u.isActive ? 'green' : 'gray'} /></td>
              <td className="um-do"><div className="acct-acts">
                <button onClick={() => employeeForm(ctx, u)}><Icon name="pencil" size={13} /> Edit</button>
                {u.id !== me.id && <button onClick={() => resetLogin(u)}><Icon name="lock" size={13} /> Reset</button>}
                {u.id !== me.id && <button onClick={() => toggle(u)}><Icon name="logout" size={13} /> {u.isActive ? 'Deactivate' : 'Activate'}</button>}
                {u.id !== me.id && <button className="danger" onClick={() => remove(u, !entry.data?.registeredOnly)}><Icon name="trash" size={13} /> Delete</button>}
              </div></td>
            </tr>
          ))}
        </Table>
      ) : <ListState loading={loading} error={error} onRetry={reload} text={users.length ? 'No employee matches this search.' : 'No employees yet.'} />}
    </>
  )
}

function Roles({ ctx, loading, error, reload }) {
  if (!ctx) return <ListState loading={loading} error={error} onRetry={reload} text="" />
  const rows = DEPARTMENTS.flatMap(([d, name]) => (d === 'md' ? [MD] : ctx.catalog[d].roles).map((role) => ({ d, name, role, n: ctx.users.filter((u) => grantsOf(u).some((g) => g.module === d && g.role === role)).length })))
  return (
    <Table head={['Role', 'Department', 'Opens', 'Employees', 'Actions']}>
      {rows.map((r) => (
        <tr key={r.d + r.role}>
          <td>{r.role}</td><td>{r.name}</td><td>{r.d === 'md' ? 'All modules' : r.d === 'erm' ? 'Own ERM' : `${portalName(r.d)} and own ERM`}</td><td>{r.n}</td>
          <td><div className="acct-acts"><button aria-label={`Add ${r.role}`} onClick={() => employeeForm(ctx, null, { access: [{ module: r.d, role: r.role }] })}><Icon name="plus" size={13} /> Add employee</button></div></td>
        </tr>
      ))}
    </Table>
  )
}

function NotAdded({ ctx }) {
  const { data, loading, error, reload } = useApi('/users/people')
  return (
    <>
      <p className="page-sub um-note">These people have logged in to Master CRM with their portal login, but you have not added them. Their portal has already confirmed the login, so no password is needed to add them.</p>
      {data?.length ? (
        <Table head={['Name', 'Login', 'Department & Role in the portal', 'Last login', 'Actions']}>
          {data.map((p) => {
            const work = p.access.filter((g) => g.module !== 'erm'), access = work.length ? work : p.access.slice(0, 1)
            return (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.username}</td><td>{access.map((g) => <Two key={g.module + g.role} a={g.role} b={deptName(g.module)} />)}</td><td>{dmyt(p.lastLoginAt)}</td>
                <td><div className="acct-acts"><button disabled={!ctx} onClick={() => employeeForm(ctx, null, { person: p.id, name: p.name, email: p.email, username: p.username, access })}><Icon name="plus" size={13} /> Add</button></div></td>
              </tr>
            )
          })}
        </Table>
      ) : <ListState loading={loading} error={error} onRetry={reload} text="Everyone who has logged in has been added." />}
    </>
  )
}

function AuditLog() {
  const { data, loading, error, reload } = useApi('/users/log')
  return data?.length ? (
    <Table head={['When', 'Changed by', 'Employee', 'Action', 'Details']}>
      {data.map((e) => (
        <tr key={e.id}>
          <td>{dmyt(e.at)}</td><td>{e.by}</td><td><Two a={e.userName || '—'} b={e.userLogin} /></td><td>{e.action}{!e.done && <span className="cell-sub">Not confirmed</span>}</td>
          <td className="um-changes">{e.changes.map((c) => <div key={c.field}><b>{c.field}:</b> {c.from ? `${c.from} → ` : ''}{c.to || 'removed'}</div>)}</td>
        </tr>
      ))}
    </Table>
  ) : <ListState loading={loading} error={error} onRetry={reload} text="No changes recorded yet." />
}

function EntryRule() {
  const { data } = useApi('/users/entry'), on = !!data?.registeredOnly
  const flip = async () => {
    if (!on && !(await confirmDialog({ title: 'Only employees added here?', message: 'Everyone who is not in the Employees list is signed out now and cannot log in to Master CRM until you add them. The original portals are not affected.', confirmLabel: 'Turn on' }))) return
    act(() => api.put('/users/entry', { registeredOnly: !on }), on ? 'Everyone with a portal login can log in' : 'Only employees added here can log in')
  }
  return (
    <div className="set-row um-rule">
      <div><div className="set-l">Only employees added here can log in</div><div className="set-d">{on ? 'On: people who are not in the list below are refused.' : 'Off: anyone with a working portal login can also log in, with the role their portal gives them.'}</div></div>
      <button type="button" className={'sw' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label="Only employees added here can log in" disabled={!data} onClick={flip}><i /></button>
    </div>
  )
}

export default function UserManagement() {
  const [tab, setTab] = useState(0)
  const list = useApi('/users', (r) => r), catalog = useApi('/modules', (r) => r.modules)
  const me = useUser()
  const ctx = list.data && catalog.data ? { me: me.id, users: list.data.users, connected: list.data.connected, catalog: catalog.data } : null
  const state = { ctx, loading: list.loading || catalog.loading, error: list.error || catalog.error, reload: () => { list.reload(); catalog.reload() } }
  return (
    <div className="panel um" style={{ padding: 22 }}>
      <div className="um-head">
        <div><div className="form-sec-title"><Icon name="people" size={15} /> User & Role Management</div><div className="page-sub">Who may use Master CRM, in which department and role. Nothing here changes an account in the original portals.</div></div>
        <button className="btn pri" disabled={!ctx} onClick={() => employeeForm(ctx)}><Icon name="plus" size={14} color="#fff" /> Add Employee</button>
      </div>
      <EntryRule />
      <div className="tabrow">{TABS.map((t, i) => <button key={t} className={'tab' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <Employees {...state} />}
      {tab === 1 && <Roles {...state} />}
      {tab === 2 && <NotAdded ctx={ctx} />}
      {tab === 3 && <AuditLog />}
    </div>
  )
}
