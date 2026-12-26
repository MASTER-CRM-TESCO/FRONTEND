// The signed-in person's own settings, stored with their account.
import { api } from './api.js'
import { getUser, refreshUser } from './auth.js'
import { toast } from './toast.jsx'

export const PREF_DEFAULTS = { compactTables: false, autoRefresh: true, browserAlerts: false, paymentAlerts: true, idleLogout: false, landing: 'Master Dashboard', leadPriority: 'Medium Priority' }
export const pref = (k) => getUser()?.preferences?.[k] ?? PREF_DEFAULTS[k]

export async function setPref(k, v) {
  if (k === 'browserAlerts' && v) {
    if (!('Notification' in window)) { toast('This browser does not support alerts.', 'error'); return false }
    if ((await window.Notification.requestPermission()) !== 'granted') { toast('Allow notifications for this site in the browser first.', 'error'); return false }
  }
  try { await api.patch('/auth/preferences', { [k]: v }); await refreshUser(); return true } catch (e) { toast(e.message, 'error'); return false }
}
