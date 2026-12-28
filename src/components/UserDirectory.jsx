// Settings › Team & Roles, where the Managing Directors create and manage every login.
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { useUser } from '../lib/auth.js'
import { useApi } from '../live/useLive.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { MODULES, ORDER } from '../data.js'
import { ListState } from './ListPage.jsx'
import { resetPassword } from './TeamAccounts.jsx'

const NONE = 'No access'
const MD = 'Managing Director'
// Everyone has ERM, with their own ERM login, so it is not granted here.
const GRANTED = ORDER.filter((m) => m !== 'erm')
const rolesOf = (u, m) => u.access.filter((g) => g.module === m).map((g) => g.role)
const accessText = (u) => (u.isSuperAdmin ? 'All modules' : ORDER.filter((m) => m === 'erm' || rolesOf(u, m).length).map((m) => MODULES[m].short).join(', ') || '—')

// `start` preselects the role of a new login: { md: true } or { module, role }.
function userForm(catalog, u, start) {
  const current = (m) => (u ? rolesOf(u, m).join(' + ') : '')
  formDialog({
    title: u ? `Edit user: ${u.name}` : start ? `Add ${start.md ? MD : start.role} login` : 'Add user', width: 720, submitLabel: u ? 'Save' : start ? 'Create login' : 'Create user',
    values: { ...(u || (start ? { designation: start.md ? MD : start.role } : {})), level: u?.isSuperAdmin || start?.md ? MD : 'Department user', ...Object.fromEntries(GRANTED.map((m) => [`role_${m}`, current(m) || (start?.module === m ? start.role : NONE)])) },
    fields: [
      { k: 'name', label: 'Full name', required: true }, { k: 'email', label: 'Login email', type: 'email', required: true },
      { k: 'employeeId', label: 'Employee ID' }, { k: 'phone', label: 'Phone', type: 'phone' },
      { k: 'designation', label: 'Designation' }, { k: 'department', label: 'Department' },
      { k: 'level', label: 'Access level', type: 'select', options: ['Department user', MD], help: 'A Managing Director can open every module and manage all users.' },
      ...GRANTED.map((m) => ({ k: `role_${m}`, label: `${MODULES[m].name} role`, type: 'select', show: (v) => v.level !== MD, options: [...new Set([NONE, ...catalog[m].roles, current(m)].filter(Boolean))] })),
      ...(u ? [] : [
        { k: 'password', label: 'Password', type: 'password', required: true, check: (v) => (v.length < 8 ? 'At least 8 characters' : '') },
        { k: 'confirm', label: 'Confirm password', type: 'password', required: true, check: (v, all) => (v !== all.password ? 'Passwords do not match' : '') },
      ]),
    ],
    onSubmit: async (v) => {
      const isSuperAdmin = v.level === MD
      const access = [...GRANTED.filter((m) => v[`role_${m}`] !== NONE).flatMap((m) => v[`role_${m}`].split(' + ').map((role) => ({ module: m, role }))), ...(u?.access || []).filter((g) => g.module === 'erm')]
      const body = { ...Object.fromEntries(['name', 'email', 'employeeId', 'phone', 'designation', 'department'].map((k) => [k, v[k] || ''])), isSuperAdmin, access }
      if (u) await api.patch(`/users/${u.id}`, body); else await api.post('/users', { ...body, password: v.password })
      saved(u ? 'User updated' : `Account created for ${v.name}`)
    },
  })
}
async function toggle(u) {
  if (u.isActive && !(await confirmDialog({ title: `Deactivate ${u.name}?`, message: 'They will be signed out and cannot log in until the account is activated again.', confirmLabel: 'Deactivate', danger: true }))) return
  act(() => api.patch(`/users/${u.id}`, { isActive: !u.isActive }), u.isActive ? 'Account deactivated' : 'Account activated')
}

export default function UserDirectory() {
  const me = useUser()
  const { data: users, loading, error, reload } = useApi('/users', (r) => r.users)
  const catalog = useApi('/modules', (r) => r.modules).data
  // [role, members, modules, access, what "Add login" preselects]
  const roles = users && catalog
    ? [[MD, users.filter((u) => u.isSuperAdmin).length, 'All modules', 'Full access', { md: true }], ...GRANTED.flatMap((m) => catalog[m].roles.map((r) => [r, users.filter((u) => rolesOf(u, m).includes(r)).length, MODULES[m].name, /head|manager|admin/i.test(r) ? 'Manage' : 'Standard', { module: m, role: r }])), ['ERM', users.length, MODULES.erm.name, 'Own ERM account']]
    : []
  return (
    <div className="panel" style={{ padding: 22 }}>
      <div className="form-sec-title"><Icon name="people" size={15} /> Roles & access</div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Role</th><th>Members</th><th>Modules</th><th>Access</th><th>Actions</th></tr></thead>
          <tbody>{roles.map((r) => <tr key={r[2] + r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4] ? <div className="acct-acts"><button aria-label={`Add ${r[0]} login`} onClick={() => userForm(catalog, null, r[4])}><Icon name="plus" size={13} /> Add login</button></div> : '—'}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="form-foot"><button className="btn" disabled={!catalog} onClick={() => userForm(catalog, null, { md: true })}><Icon name="shield" size={14} /> Add Managing Director</button><button className="btn pri" disabled={!catalog} onClick={() => userForm(catalog)}><Icon name="plus" size={14} color="#fff" /> Add user</button></div>
      <div className="form-sec-title" style={{ marginTop: 22 }}><Icon name="id" size={15} /> Users</div>
      {users?.length ? (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Login email</th><th>Modules</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><span className="u-txt"><span className="u-nm">{u.name}</span><span className="cell-sub">{[u.employeeId, u.designation].filter(Boolean).join(' · ')}</span></span></td>
                  <td>{u.email}</td><td>{accessText(u)}</td>
                  <td><Tag text={u.isActive ? 'Active' : 'Inactive'} kind={u.isActive ? 'green' : 'gray'} /></td>
                  <td><div className="acct-acts">
                    <button disabled={!catalog} onClick={() => userForm(catalog, u)}><Icon name="pencil" size={13} /> Edit</button>
                    <button onClick={() => resetPassword(`/users/${u.id}/password`, u)}><Icon name="lock" size={13} /> Reset</button>
                    {u.id !== me.id && <button onClick={() => toggle(u)}><Icon name="logout" size={13} /> {u.isActive ? 'Deactivate' : 'Activate'}</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <ListState loading={loading} error={error} onRetry={reload} text="No users yet." />}
    </div>
  )
}
