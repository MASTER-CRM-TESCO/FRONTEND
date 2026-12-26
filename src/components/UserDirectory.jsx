// Settings › Team & Roles. Managing Directors manage every login; others see their own access.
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
// Everyone has ERM, with their own ERM login, so it is not granted here.
const GRANTED = ORDER.filter((m) => m !== 'erm')
const rolesOf = (u, m) => u.access.filter((g) => g.module === m).map((g) => g.role)
const accessText = (u) => (u.isSuperAdmin ? 'All modules' : ORDER.filter((m) => m === 'erm' || rolesOf(u, m).length).map((m) => MODULES[m].short).join(', ') || '—')

function userForm(catalog, u) {
  const current = (m) => (u ? rolesOf(u, m).join(' + ') : '')
  formDialog({
    title: u ? `Edit user: ${u.name}` : 'Add user', width: 720, submitLabel: u ? 'Save' : 'Create user',
    values: { ...(u || {}), level: u?.isSuperAdmin ? 'Managing Director' : 'Department user', ...Object.fromEntries(GRANTED.map((m) => [`role_${m}`, current(m) || NONE])) },
    fields: [
      { k: 'name', label: 'Full name', required: true }, { k: 'email', label: 'Login email', type: 'email', required: true },
      { k: 'employeeId', label: 'Employee ID' }, { k: 'phone', label: 'Phone', type: 'phone' },
      { k: 'designation', label: 'Designation' }, { k: 'department', label: 'Department' },
      { k: 'level', label: 'Access level', type: 'select', options: ['Department user', 'Managing Director'], help: 'A Managing Director can open every module and manage all users.' },
      ...GRANTED.map((m) => ({ k: `role_${m}`, label: `${MODULES[m].name} role`, type: 'select', show: (v) => v.level !== 'Managing Director', options: [...new Set([NONE, ...catalog[m].roles, current(m)].filter(Boolean))] })),
      ...(u ? [] : [
        { k: 'password', label: 'Password', type: 'password', required: true, check: (v) => (v.length < 8 ? 'At least 8 characters' : '') },
        { k: 'confirm', label: 'Confirm password', type: 'password', required: true, check: (v, all) => (v !== all.password ? 'Passwords do not match' : '') },
      ]),
    ],
    onSubmit: async (v) => {
      const isSuperAdmin = v.level === 'Managing Director'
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
  const { data: users, loading, error, reload } = useApi(me.isSuperAdmin ? '/users' : null, (r) => r.users)
  const catalog = useApi('/modules', (r) => r.modules).data
  const roles = me.isSuperAdmin && users && catalog
    ? [['Managing Director', users.filter((u) => u.isSuperAdmin).length, 'All modules', 'Full access'], ...GRANTED.flatMap((m) => catalog[m].roles.map((r) => [r, users.filter((u) => rolesOf(u, m).includes(r)).length, MODULES[m].name, /head|manager|admin/i.test(r) ? 'Manage' : 'Standard'])), ['Employee', users.length, MODULES.erm.name, 'Own ERM account']]
    : me.isSuperAdmin ? [] : [...me.access.filter((g) => g.module !== 'erm').map((g) => [g.role, null, MODULES[g.module]?.name || g.module, 'Your access']), ['Employee', null, MODULES.erm.name, 'Your own ERM account']]
  return (
    <div className="panel" style={{ padding: 22 }}>
      <div className="form-sec-title"><Icon name="people" size={15} /> Roles & access</div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Role</th>{me.isSuperAdmin && <th>Members</th>}<th>Modules</th><th>Access</th></tr></thead>
          <tbody>{roles.map((r) => <tr key={r[2] + r[0]}><td>{r[0]}</td>{me.isSuperAdmin && <td>{r[1]}</td>}<td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody>
        </table>
      </div>
      {me.isSuperAdmin && <>
        <div className="form-foot"><button className="btn pri" disabled={!catalog} onClick={() => userForm(catalog)}><Icon name="plus" size={14} color="#fff" /> Add user</button></div>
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
      </>}
    </div>
  )
}
