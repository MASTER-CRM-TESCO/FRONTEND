// Login accounts of one department: create, edit, reset password, activate, delete.
import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog, confirmDialog } from '../lib/dialog.jsx'
import { useApi } from '../live/useLive.js'
import { useUser } from '../lib/auth.js'
import { connected, sessionOf } from '../lib/department.js'
import { ListState } from './ListPage.jsx'

const same = (a, b) => String(a || '') === String(b || '')
const pwFields = [
  { k: 'password', label: 'Password', type: 'password', required: true, check: (v) => (v.length < 8 ? 'At least 8 characters' : '') },
  { k: 'confirm', label: 'Confirm Password', type: 'password', required: true, check: (v, all) => (v !== all.password ? 'Passwords do not match' : '') },
]
export const accountFields = (roles, designations) => [
  { k: 'name', label: designations ? 'Employee Name' : 'Full Name', required: true }, { k: 'email', label: 'Login Email', type: 'email', required: true },
  { k: 'employeeId', label: 'Employee ID' }, { k: 'phone', label: 'Phone', type: 'phone' },
  { k: 'designation', label: 'Designation', ...(designations ? { type: 'combo', options: designations } : {}) },
  { k: 'role', label: 'Access Role', type: 'select', options: roles, required: true },
  { k: 'isActive', label: 'Account Status', type: 'select', options: [[true, 'Active'], [false, 'Inactive']] },
]

// The Sales and Design portals keep no phone number with a login.
const fieldsOf = (moduleId, ...a) => accountFields(...a).filter((f) => f.k !== 'phone' || !['sales', 'design'].includes(moduleId) || !connected(moduleId))
export function createAccount(moduleId, roles, designations, role = roles[0]) {
  formDialog({
    title: 'Create Account', submitLabel: 'Create Account', values: { role, isActive: true },
    fields: [...fieldsOf(moduleId, roles, designations), ...pwFields],
    onSubmit: async (v) => { await api.post(`/team/${moduleId}`, v); saved(`Account created for ${v.name}`) },
  })
}
export function editAccount(moduleId, u, roles, designations) {
  formDialog({
    title: `Edit account: ${u.name}`, submitLabel: 'Save Changes', values: { isActive: u.isActive, name: u.name, email: u.email, employeeId: u.employeeId, phone: u.phone, designation: u.designation, role: u.role },
    fields: fieldsOf(moduleId, roles, designations && [...new Set([u.designation, ...designations].filter(Boolean))]), message: 'A new name is also updated on this person\'s existing records.',
    onSubmit: async (v) => { await api.patch(`/team/${moduleId}/${u._id}`, v); saved('Account updated') },
  })
}
export function resetPassword(path, u) {
  formDialog({
    title: `New password for ${u.name}`, submitLabel: 'Reset Password', fields: pwFields, message: 'Give the new password to this person yourself. They can change it in Settings.',
    onSubmit: async (v) => { await api.post(path, { newPassword: v.password }); saved(`Password changed for ${u.name}`) },
  })
}
export async function toggleAccount(moduleId, u) {
  if (u.isActive && !(await confirmDialog({ title: `Deactivate ${u.name}?`, message: 'They will be signed out and cannot log in until the account is activated again.', confirmLabel: 'Deactivate', danger: true }))) return
  act(() => api.patch(`/team/${moduleId}/${u._id}`, { isActive: !u.isActive }), u.isActive ? 'Account deactivated' : 'Account activated')
}
export async function removeAccount(moduleId, u) {
  if (await confirmDialog({ title: `Delete ${u.name}?`, message: 'The login is permanently deleted. Records they worked on are kept. To block access only for now, deactivate the account instead.', confirmLabel: 'Delete', danger: true })) act(() => api.del(`/team/${moduleId}/${u._id}`), 'Account deleted')
}

export default function TeamAccounts({ moduleId, title, sub, roles, designations, onWork, tabs }) {
  const me = useUser(), own = sessionOf(moduleId)?.user.id || me.id, permanent = moduleId === 'sales' && connected('sales') // the original keeps every account
  const { data, loading, error, reload } = useApi(`/team/${moduleId}`)
  const [tab, setTab] = useState(0)
  const rows = (data || []).filter((u) => !tabs || u.role === tabs[tab][1])
  return (
    <>
      <div className="page-head">
        <div><div className="page-title">{title}</div><div className="page-sub">{sub}</div></div>
        <div className="ph-actions"><button className="btn pri" onClick={() => createAccount(moduleId, roles, designations, tabs?.[tab][1])}><Icon name="plus" size={15} color="#fff" /> Create Account</button></div>
      </div>
      {tabs && <div className="tabrow">{tabs.map(([l], i) => <button key={l} className={'tab' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>{l}</button>)}</div>}
      <div className="panel">
        {rows.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Employee</th><th>Employee ID</th><th>Login</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u._id}>
                    <td><span className="u-txt"><span className="u-nm">{u.name}</span><span className="cell-sub">{u.designation}</span></span></td>
                    <td>{u.employeeId || '—'}</td><td>{u.email}</td><td>{u.role}</td>
                    <td><Tag text={u.isActive ? 'Active' : 'Inactive'} kind={u.isActive ? 'green' : 'gray'} /></td>
                    <td>
                      <div className="acct-acts">
                        <button onClick={() => editAccount(moduleId, u, roles, designations)}><Icon name="pencil" size={13} /> Edit</button>
                        <button onClick={() => resetPassword(`/team/${moduleId}/${u._id}/password`, u)}><Icon name="lock" size={13} /> Reset</button>
                        {!same(u._id, own) && <button onClick={() => toggleAccount(moduleId, u)}><Icon name="logout" size={13} /> {u.isActive ? 'Deactivate' : 'Activate'}</button>}
                        {onWork && <button onClick={() => onWork(u)}><Icon name="eye" size={13} /> Work</button>}
                        {!same(u._id, own) && !permanent && <button className="danger" onClick={() => removeAccount(moduleId, u)}><Icon name="trash" size={13} /> Delete</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <ListState loading={loading} error={error} onRetry={reload} text="No accounts yet. Click Create Account to add one." />}
      </div>
    </>
  )
}
