import { getUser } from './auth.js'
import { connected, rolesIn as heldRoles } from './department.js'
import { ermSession } from './ermAuth.js'
import { viewed } from './viewing.js'

// The role a user is working in: their last choice if they hold it, else the first they hold.
function activeRole(key, moduleId, all, preferred) {
  const held = heldRoles(moduleId, all)
  let saved = null
  try { saved = localStorage.getItem(key) } catch { /* storage off */ }
  if (held.includes(saved)) return saved
  return held.includes(preferred) ? preferred : held[0] || preferred
}

// Sales role-based menu visibility (Coordinator / Manager / Head)
const K = 'crm-sales-role'
export const SALES_ROLES = ['Sales Coordinator', 'Sales Manager', 'Sales Head']
export const SALES_MENUS = {
  'Sales Coordinator': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications', 'Settings'],
  'Sales Manager': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications', 'Settings'],
  'Sales Head': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Approvals', 'Team & Logins', 'Notifications', 'Settings'],
}
export const heldSalesRoles = () => heldRoles('sales', SALES_ROLES)
export function getSalesRole() { return activeRole(K, 'sales', SALES_ROLES, 'Sales Coordinator') }
export function savedSalesRole() { try { return localStorage.getItem(K) } catch { return null } }
export function setSalesRole(r) { try { localStorage.setItem(K, r) } catch {} }

// Design role-based menu visibility (Head / Team)
const DK = 'crm-design-role'
export const DESIGN_ROLES = ['Design Head', 'Design Team']
export const DESIGN_MENUS = {
  'Design Head': ['Dashboard', 'Design Requests', 'Design Team', 'Pending Approvals', 'Documents', 'Notifications', 'Team Accounts'],
  'Design Team': ['Dashboard', 'Assigned Tasks', 'Head Feedback', 'File Manager', 'Notifications'],
}
export const heldDesignRoles = () => heldRoles('design', DESIGN_ROLES)
export function getDesignRole() { return activeRole(DK, 'design', DESIGN_ROLES, 'Design Head') }
export function setDesignRole(r) { try { localStorage.setItem(DK, r) } catch {} }

// Execution role-based menu visibility (Head / Team)
const EXK = 'crm-exec-role'
export const EXEC_ROLES = ['Execution Head', 'Execution Team']
export const EXEC_MENUS = {
  'Execution Head': ['Dashboard', 'Projects', 'Team & Logins', 'Daily Reports', 'Handovers', 'Material Requests', 'Design Requests', 'Work Schedule', 'Account'],
  'Execution Team': ['My Sites', 'Submit Update', 'My Updates', 'Design Requests', 'Alerts'],
}
export const heldExecRoles = () => heldRoles('execution', EXEC_ROLES)
export function getExecRole() { return activeRole(EXK, 'execution', EXEC_ROLES, 'Execution Head') }
export function setExecRole(r) { try { localStorage.setItem(EXK, r) } catch {} }

// The Managing Directors can open the accounts of employees in these modules, view only.
export const VIEW_ACCOUNTS = 'View Individual Accounts'
export const canViewAccounts = (moduleId) => !!getUser()?.isSuperAdmin && ['sales', 'design', 'execution', 'procurement'].includes(moduleId)

// Sidebar entries for the current user in a module. While an account is viewed: the employee's own
// menu without the pages that only change something, and what the employee has done.
export function navFor(moduleId, nav) {
  const items = menuFor(moduleId, nav)
  // The Execution Portal hands out the alerts of a member only to that member.
  const leave = ['Settings', 'Submit Update', ...(connected('execution') ? ['Alerts'] : [])]
  if (viewed(moduleId)) return [...items.filter((n) => !leave.includes(n)), 'Activity History']
  return canViewAccounts(moduleId) ? [items[0], VIEW_ACCOUNTS, ...items.slice(1)] : items
}
function menuFor(moduleId, nav) {
  const menu = moduleId === 'sales' ? SALES_MENUS[getSalesRole()]
    : moduleId === 'design' ? DESIGN_MENUS[getDesignRole()]
      : moduleId === 'execution' ? EXEC_MENUS[getExecRole()] : null
  // Settings are for the Managing Directors.
  if (menu) return nav.filter((n) => menu.includes(n) && (n !== 'Settings' || getUser()?.isSuperAdmin))
  // Client money and vendor payments belong to the Accounts Manager.
  if (moduleId === 'procurement' && !heldRoles('procurement', ['Accounts Manager']).length) return nav.filter((n) => n !== 'Payment Progress')
  if (moduleId === 'erm' && !ermSession()?.isManager) return nav.filter((n) => n !== 'Manager Access')
  return nav
}

// Sales Head "view as" switching
export const COORDINATORS = ['All Coordinators', 'Indhumathi', 'Megana B']
export const MANAGERS = ['All Managers', 'Praveenraja P', 'Saravanan', 'Ilam parithi']
const VK = 'crm-sales-view', EK = 'crm-sales-emp'
export function getView() { try { return localStorage.getItem(VK) || 'Sales Head' } catch { return 'Sales Head' } }
export function setView(v) { try { localStorage.setItem(VK, v) } catch {} }
export function getEmp() { try { return localStorage.getItem(EK) || '' } catch { return '' } }
export function setEmp(e) { try { localStorage.setItem(EK, e) } catch {} }
