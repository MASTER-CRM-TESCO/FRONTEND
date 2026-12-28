// The notifications of one module: list, unread count, and marking as read.
import { api } from './api.js'
import { viewed } from './viewing.js'
import { useApi, refreshLive } from '../live/useLive.js'
import { toast } from './toast.jsx'
import { timeAgo } from './format.js'

const quiet = async (fn) => { try { await fn(); refreshLive() } catch (e) { toast(e.message, 'error') } }
// ERM and HRMS notifications live in the original portals and need the sign-in there.
const pathOf = (m) => (m === 'erm' || m === 'hrms' ? `/${m}/notifications` : `/notifications/${m}`)
export function useInbox(moduleId) {
  const { data, loading, error, reload } = useApi(moduleId ? pathOf(moduleId) : null)
  const items = (data || []).map((n) => ({ ...n, id: n._id, read: n.isRead, when: timeAgo(n.createdAt), at: new Date(n.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) }))
  return {
    items, loading, error, reload, unread: items.filter((n) => !n.read).length,
    markAll: () => quiet(() => api.post(`${pathOf(moduleId)}/read-all`)),
    markOne: (n) => (n.read || viewed(moduleId) ? null : quiet(() => api.patch(`${pathOf(n.module || moduleId)}/${n.id}/read`))),
  }
}
