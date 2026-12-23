// Sales role-based menu visibility (Coordinator / Manager / Head)
const K = 'crm-sales-role'
export const SALES_ROLES = ['Sales Coordinator', 'Sales Manager', 'Sales Head']
export const SALES_MENUS = {
  'Sales Coordinator': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications', 'Settings'],
  'Sales Manager': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications', 'Settings'],
  'Sales Head': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Approvals', 'Settings'],
}
export function getSalesRole() { try { return localStorage.getItem(K) || 'Sales Coordinator' } catch { return 'Sales Coordinator' } }
export function setSalesRole(r) { try { localStorage.setItem(K, r) } catch {} }

// Design role-based menu visibility (Head / Team)
const DK = 'crm-design-role'
export const DESIGN_ROLES = ['Design Head', 'Design Team']
export const DESIGN_MENUS = {
  'Design Head': ['Dashboard', 'Design Requests', 'Design Team', 'Pending Approvals', 'Documents', 'Notifications', 'Team Accounts'],
  'Design Team': ['Dashboard', 'Assigned Tasks', 'Head Feedback', 'Notifications'],
}
export function getDesignRole() { try { return localStorage.getItem(DK) || 'Design Head' } catch { return 'Design Head' } }
export function setDesignRole(r) { try { localStorage.setItem(DK, r) } catch {} }

// Execution role-based menu visibility (Head / Team)
const EXK = 'crm-exec-role'
export const EXEC_ROLES = ['Execution Head', 'Execution Team']
export const EXEC_MENUS = {
  'Execution Head': ['Dashboard', 'Projects', 'Team & Logins', 'Daily Reports', 'Handovers', 'Material Requests', 'Design Requests', 'Work Schedule', 'My Account'],
  'Execution Team': ['My Sites', 'Submit Update', 'My Updates', 'Design Requests', 'Alerts'],
}
export function getExecRole() { try { return localStorage.getItem(EXK) || 'Execution Head' } catch { return 'Execution Head' } }
export function setExecRole(r) { try { localStorage.setItem(EXK, r) } catch {} }

// Sales Head "view as" switching
export const COORDINATORS = ['All Coordinators', 'Indhumathi', 'Megana B']
export const MANAGERS = ['All Managers', 'Praveenraja P', 'Saravanan', 'Ilam parithi']
const VK = 'crm-sales-view', EK = 'crm-sales-emp'
export function getView() { try { return localStorage.getItem(VK) || 'Sales Head' } catch { return 'Sales Head' } }
export function setView(v) { try { localStorage.setItem(VK, v) } catch {} }
export function getEmp() { try { return localStorage.getItem(EK) || '' } catch { return '' } }
export function setEmp(e) { try { localStorage.setItem(EK, e) } catch {} }
