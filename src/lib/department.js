// Sales, Design, Procurement and Execution can work on the records of their original portals. The
// backend says which ones are connected; people then sign in once with the login they already have
// in that portal, and the module shows them with the name and role of that account.
import { portal } from './portal.js'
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

// The signed-in person as a module knows them.
export function personIn(id) {
  const u = getUser(), s = sessionOf(id)?.user
  return s && u ? { ...u, name: s.name, email: s.email || u.email, designation: s.role, isSuperAdmin: false, access: [{ module: id, role: s.role }] } : u
}
export const rolesIn = (id, all) => (connected(id) ? all.filter((r) => r === sessionOf(id)?.user.role) : heldRoles(id, all))
