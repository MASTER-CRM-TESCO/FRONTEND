// Master CRM API client — talks to the unified backend.
// Base URL comes from VITE_API_URL (set in .env), defaults to local dev.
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
// ERM and HRMS have a sign-in of their own. lib/portal.js registers each here: its token, sent to
// that module's paths only, and what to do when the original portal no longer accepts it. That
// ends the sign-in to the portal, not the Master CRM session.
export const portals = {}
const portalOf = (path) => Object.keys(portals).find((id) => path.startsWith(`/${id}/`))
function authHeaders(path) {
  const tok = getToken(), id = portalOf(path), portalTok = id && portals[id].token()
  return { ...(tok && { Authorization: `Bearer ${tok}` }), ...(portalTok && { [`X-${id.toUpperCase()}-Token`]: portalTok }) }
}
// These answer 401 for a wrong password or code, which says nothing about the session.
const PASSWORD_PATHS = ['/auth/login', '/auth/change-password', '/erm/login', '/hrms/login', '/hrms/forgot/verify', '/hrms/forgot/reset']

// `file` sends its bytes as they are; `blob` returns the answer as a file.
async function req(path, { method = 'GET', body, file, blob } = {}) {
  const tok = getToken(), id = portalOf(path), portalTok = id && portals[id].token()
  let res
  try {
    res = await fetch(BASE + path, { method, headers: { ...authHeaders(path), 'Content-Type': file ? 'application/octet-stream' : 'application/json' }, body: file || (body ? JSON.stringify(body) : undefined) })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  if (blob && res.ok) return res.blob()
  const json = await res.json().catch(() => ({}))
  if (res.status === 401 && tok && tok === getToken() && !PASSWORD_PATHS.includes(path)) unauthorized()
  if (portalTok && json.code === `${id.toUpperCase()}_LOGIN`) portals[id].ended(portalTok)
  if (!res.ok) throw Object.assign(new Error(json.message || `${res.status} ${res.statusText}`), { status: res.status })
  return json
}

export const api = {
  base: BASE,
  get: (p) => req(p),
  post: (p, b) => req(p, { method: 'POST', body: b }),
  put: (p, b) => req(p, { method: 'PUT', body: b }),
  patch: (p, b) => req(p, { method: 'PATCH', body: b }),
  del: (p) => req(p, { method: 'DELETE' }),
  send: (p, file) => req(p, { method: 'POST', file }),
  blob: (p) => req(p, { blob: true }),
}
