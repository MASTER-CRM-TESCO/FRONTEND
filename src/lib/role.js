// Sales role-based menu visibility (Coordinator / Manager / Head)
const K = 'crm-sales-role'
export const SALES_ROLES = ['Sales Coordinator', 'Sales Manager', 'Sales Head']
export const SALES_MENUS = {
  'Sales Coordinator': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications'],
  'Sales Manager': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Notifications'],
  'Sales Head': ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Team & Logins', 'Notifications'],
}
export function getSalesRole() { try { return localStorage.getItem(K) || 'Sales Coordinator' } catch { return 'Sales Coordinator' } }
export function setSalesRole(r) { try { localStorage.setItem(K, r) } catch {} }

// Sales Head "view as" switching
export const COORDINATORS = ['All Coordinators', 'Indhumathi', 'Megana B']
export const MANAGERS = ['All Managers', 'Praveenraja P', 'Saravanan', 'Ilam parithi']
const VK = 'crm-sales-view', EK = 'crm-sales-emp'
export function getView() { try { return localStorage.getItem(VK) || 'Sales Head' } catch { return 'Sales Head' } }
export function setView(v) { try { localStorage.setItem(VK, v) } catch {} }
export function getEmp() { try { return localStorage.getItem(EK) || '' } catch { return '' } }
export function setEmp(e) { try { localStorage.setItem(EK, e) } catch {} }
