// Sales, Design, Procurement and Execution can work on the records of their original portals. The
// backend says which ones are connected; people then sign in once with the login they already have
// in that portal, and the module shows them with the name and role of that account.
import { portal } from './portal.js'
import { api } from './api.js'
import { viewed, setViewed } from './viewing.js'
import { getUser, heldRoles } from './auth.js'

export const DEPARTMENTS = {
  sales: { name: 'Sales CRM', roles: ['Sales Coordinator', 'Sales Manager', 'Sales Head'], login: 'Email or Employee ID' },
  design: { name: 'Design CRM', login: 'Email or Employee ID' },
  procurement: { name: 'Procurement Portal', login: 'Email' },
  execution: { name: 'Execution Portal', roles: ['Execution Head', 'Execution Team'], login: 'Username or email' },
  handover: { name: 'Sales Portal', roles: ['Sales Head', 'Sales Team'], login: 'Username or email' },
}
export const signIns = Object.fromEntries(Object.keys(DEPARTMENTS).map((id) => [id, portal(id, [], DEPARTMENTS[id].name)]))

export const connected = (id) => !!getUser()?.connected?.includes(id)
export const sessionOf = (id) => (connected(id) ? signIns[id].get() : null)
export const needsSignIn = (id) => connected(id) && !signIns[id].get()

// View Individual Accounts: opening an employee's account, and going back to the MD's own.
export async function viewAccount(id, u, role) {
  const { data } = await api.post(`/accounts/${id}/${u.id}/open`)
  setViewed({ module: id, id: data.id, name: data.name, email: data.email, employeeId: data.employeeId, role: data.roles.includes(role) ? role : data.roles[0] })
}
export function leaveAccount(id) {
  const v = viewed(id)
  if (!v) return
  setViewed(null)
  api.post(`/accounts/${id}/${v.id}/close`).catch(() => { /* the log then ends at the last request */ })
}

// The signed-in person as a module knows them, or the employee whose account is being viewed.
export function personIn(id) {
  const v = viewed(id)
  if (v) return { id: v.id, name: v.name, email: v.email, employeeId: v.employeeId, designation: v.role, isSuperAdmin: false, access: [{ module: id, role: v.role }] }
  const u = getUser(), s = sessionOf(id)?.user
  return s && u ? { ...u, name: s.name, email: s.email || u.email, designation: s.role, isSuperAdmin: false, access: [{ module: id, role: s.role }] } : u
}
export const rolesIn = (id, all) => (viewed(id) ? all.filter((r) => r === viewed(id).role) : connected(id) ? all.filter((r) => r === sessionOf(id)?.user.role) : heldRoles(id, all))
