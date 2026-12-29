// Master CRM API client — talks to the unified backend.
// Base URL comes from VITE_API_URL (set in .env), defaults to local dev.
import { viewedFor } from './viewing.js'

const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api'
const TKEY = 'mcrm-token'

// "Remember Me" keeps the token in localStorage; otherwise it lasts for this tab only.
export const getToken = () => { try { return localStorage.getItem(TKEY) || sessionStorage.getItem(TKEY) } catch { return null } }
export const setToken = (t, remember = true) => {
  try {
    localStorage.removeItem(TKEY)
    sessionStorage.removeItem(TKEY)
    if (t) (remember ? localStorage : sessionStorage).setItem(TKEY, t)
  } catch { /* storage off */ }
}

// lib/auth.js registers here to end the session when the backend rejects the token.
let unauthorized = () => {}
export const onUnauthorized = (fn) => { unauthorized = fn }
// People who signed in with the login of a portal: the Master CRM session lasts as long as that
// portal accepts them, so its token goes along with every request. lib/auth.js says which it is.
let homePortal = () => undefined
export const onHomePortal = (fn) => { homePortal = fn }
// The original portals have a sign-in of their own. lib/portal.js registers each here: its token,
// and what to do when the original portal no longer accepts it. That ends the sign-in to the
// portal, not the Master CRM session. The tokens of ERM and HRMS go to their own paths only; those
// of the departments to every path, because search, the bell and the overview read them as well.
export const portals = {}
const OWN_PATHS = ['erm', 'hrms']
const portalTokens = (path) => Object.keys(portals).filter((id) => portals[id].token() && (!OWN_PATHS.includes(id) || path.startsWith(`/${id}/`) || homePortal() === id)).map((id) => [id, portals[id].token()])
function authHeaders(tokens) {
  const tok = getToken()
  return { ...(tok && { Authorization: `Bearer ${tok}` }), ...Object.fromEntries(tokens.map(([id, t]) => [`X-${id.toUpperCase()}-Token`, t])) }
}
// These answer 401 for a wrong password or code, which says nothing about the session.
const PASSWORD_PATHS = ['/auth/login', '/auth/change-password', '/erm/login', '/hrms/login', '/hrms/forgot/verify', '/hrms/forgot/reset', '/sales/login', '/design/login', '/procurement/login', '/procurement/forgot/send', '/procurement/forgot/verify', '/procurement/forgot/reset', '/execution/login', '/handover/login']

// `file` sends its bytes as they are; `blob` returns the answer as a file.
async function req(path, { method = 'GET', body, file, blob } = {}) {
  const tok = getToken(), tokens = portalTokens(path), who = viewedFor(path)
  if (who && method !== 'GET') throw new Error(`You are viewing the account of ${who.name}. It is view only, so nothing was changed.`)
  let res
  try {
    res = await fetch(BASE + path, { method, headers: { ...authHeaders(tokens), ...(who && !who.names && { 'X-View-Account': who.id }), 'Content-Type': file ? 'application/octet-stream' : 'application/json' }, body: file || (body ? JSON.stringify(body) : undefined) })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  if (blob && res.ok) return res.blob()
  const json = await res.json().catch(() => ({}))
  if (res.status === 401 && tok && tok === getToken() && !PASSWORD_PATHS.includes(path)) unauthorized()
  const ended = tokens.find(([id]) => json.code === `${id.toUpperCase()}_LOGIN`)
  // What came with the main login is renewed there, all at once, and never on a second login page.
  if (ended && (homePortal() === ended[0] || portals[ended[0]].main())) { if (tok === getToken()) unauthorized() } else if (ended) portals[ended[0]].ended(ended[1])
  if (!res.ok) throw Object.assign(new Error(json.message || `${res.status} ${res.statusText}`), { status: res.status, code: json.code, conflicts: json.conflicts })
  return json
}

export const api = {
  base: BASE,
  get: (p) => req(p),
  post: (p, b) => req(p, { method: 'POST', body: b }),
  put: (p, b) => req(p, { method: 'PUT', body: b }),
  patch: (p, b) => req(p, { method: 'PATCH', body: b }),
  // Saves changes to a record. The values that were on the screen go along, so the server can tell
  // when someone else has changed the same field meanwhile, here or in the original portal.
  edit: (p, rec, b) => req(p, { method: 'PATCH', body: { ...b, _was: Object.fromEntries(Object.keys(b).filter((k) => k in rec).map((k) => [k, rec[k]])) } }),
  del: (p) => req(p, { method: 'DELETE' }),
  send: (p, file) => req(p, { method: 'POST', file }),
  blob: (p) => req(p, { blob: true }),
}
