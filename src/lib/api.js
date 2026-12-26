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
// lib/ermAuth.js registers here: the ERM token, sent to /erm paths only, and what to do when ERM
// no longer accepts it. That ends the ERM sign-in, not the Master CRM session.
export const ermHooks = { token: () => null, ended: () => {} }
// These answer 401 for a wrong password, which says nothing about the session.
const PASSWORD_PATHS = ['/auth/login', '/auth/change-password', '/erm/login']

async function req(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const tok = getToken()
  if (tok) headers.Authorization = `Bearer ${tok}`
  const ermTok = path.startsWith('/erm/') && path !== '/erm/login' ? ermHooks.token() : null
  if (ermTok) headers['X-ERM-Token'] = ermTok
  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  const json = await res.json().catch(() => ({}))
  if (res.status === 401 && tok && tok === getToken() && !PASSWORD_PATHS.includes(path)) unauthorized()
  if (json.code === 'ERM_LOGIN' && ermTok) ermHooks.ended(ermTok)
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
}
