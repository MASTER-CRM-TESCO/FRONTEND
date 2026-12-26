// The notifications of one module: list, unread count, and marking as read.
import { api } from './api.js'
import { useApi, refreshLive } from '../live/useLive.js'
import { toast } from './toast.jsx'
import { timeAgo } from './format.js'

const quiet = async (fn) => { try { await fn(); refreshLive() } catch (e) { toast(e.message, 'error') } }
// ERM notifications live in the original ERM and need the ERM sign-in.
const pathOf = (m) => (m === 'erm' ? '/erm/notifications' : `/notifications/${m}`)
export function useInbox(moduleId) {
  const { data, loading, error, reload } = useApi(moduleId ? pathOf(moduleId) : null)
  const items = (data || []).map((n) => ({ ...n, id: n._id, read: n.isRead, when: timeAgo(n.createdAt), at: new Date(n.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) }))
  return {
    items, loading, error, reload, unread: items.filter((n) => !n.read).length,
    markAll: () => quiet(() => api.post(`${pathOf(moduleId)}/read-all`)),
    markOne: (n) => (n.read ? null : quiet(() => api.patch(`${pathOf(n.module || moduleId)}/${n.id}/read`))),
  }
}
