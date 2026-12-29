// Signed-in session for Master CRM. The backend decides who the user is and what they
// may open (POST /auth/login, GET /auth/me); this file only keeps that answer for the UI.
// The backend checks the token and permissions again on every request.
import { useSyncExternalStore } from 'react'
import { api, getToken, setToken, onUnauthorized, onHomePortal, portals } from './api.js'
import { onViewer, setViewed } from './viewing.js'

const UKEY = 'mcrm-user'
const ROLE_KEYS = ['crm-sales-role', 'crm-design-role', 'crm-exec-role', 'crm-sales-view', 'crm-sales-emp']
const stores = () => [localStorage, sessionStorage]

try { localStorage.removeItem('crm-auth') } catch { /* flag used before real login existed */ }

function readUser() {
  try {
    if (!getToken()) return null
    const raw = localStorage.getItem(UKEY) || sessionStorage.getItem(UKEY)
    const u = raw && JSON.parse(raw)
    return u && Array.isArray(u.access) && Array.isArray(u.modules) ? u : null
  } catch { return null }
}

let user = readUser()
onViewer(() => user)
let endedBy = null // 'logout' | 'expired' | null
const subs = new Set()
const emit = () => subs.forEach((f) => f())
// For lib/ermAuth.js, whose session belongs to the signed-in user.
export const onUserChange = (f) => { subs.add(f) }
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }

function saveUser(u) {
  user = u
  // Keep the profile next to the token: localStorage when remembered, else this tab only.
  try { (localStorage.getItem('mcrm-token') ? localStorage : sessionStorage).setItem(UKEY, JSON.stringify(u)) } catch { /* storage off */ }
  emit()
}

function clear(reason) {
  endedBy = reason
  user = null
  setToken(null)
  setViewed(null)
  try { stores().forEach((s) => { s.removeItem(UKEY); ROLE_KEYS.forEach((k) => s.removeItem(k)) }) } catch { /* storage off */ }
  emit()
}

onUnauthorized(() => { if (user) clear('expired') })
onHomePortal(() => user?.via)
// Signing out or in from another tab applies here too.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== 'mcrm-token' && e.key !== UKEY) return
    user = readUser()
    emit()
  })
}

export const getUser = () => user
export const useUser = () => useSyncExternalStore(subscribe, getUser)
export const isAuthed = () => !!user
export const sessionEndedBy = () => endedBy

export async function login(identifier, password, { remember = true, role } = {}) {
  const r = await api.post('/auth/login', { email: identifier, password, ...(role ? { role } : {}) })
  if (!r.token || !r.user) throw new Error('The server did not return a valid login. Please try again.')
  endedBy = null
  // The portals that accepted this login: their modules open without asking again.
  for (const [id, session] of Object.entries(r.sessions || {})) portals[id]?.take(r.user.id, session, remember)
  setToken(r.token, remember)
  saveUser(r.user)
  return r // home: the module to open, decided by the backend
}

// Re-read the profile and permissions, so a role change or deactivation takes effect.
export async function refreshUser() {
  const token = getToken()
  if (!token) return
  try {
    const r = await api.get('/auth/me')
    if (r.user && getToken() === token) saveUser(r.user)
  } catch { /* a 401 has already ended the session; offline keeps the current one */ }
}

export function logout() {
  if (getToken()) api.post('/auth/logout').catch(() => { /* the browser forgets the login in any case */ })
  clear('logout')
}

export const canOpen = (moduleId, u = user) => !!u && u.modules.includes(moduleId)

// Roles this user holds in a module, limited to and ordered by `all`. MDs hold every role.
export function heldRoles(moduleId, all, u = user) {
  if (!u) return []
  if (u.isSuperAdmin) return all
  return all.filter((r) => u.access.some((g) => g.module === moduleId && g.role === r))
}

export const firstName = (u) => (u?.name || '').trim().split(/\s+/)[0] || ''
export const initials = (u) => (u?.name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
export function roleLabel(u) {
  if (!u) return ''
  return u.designation || (u.isSuperAdmin ? 'Managing Director' : u.access[0]?.role || '')
}
