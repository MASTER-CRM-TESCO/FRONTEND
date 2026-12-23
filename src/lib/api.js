// Master CRM API client — talks to the unified backend.
// Base URL comes from VITE_API_URL (set in .env), defaults to local dev.
const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:5000/api'
const TKEY = 'mcrm-token'

export const getToken = () => { try { return localStorage.getItem(TKEY) } catch { return null } }
export const setToken = (t) => { try { t ? localStorage.setItem(TKEY, t) : localStorage.removeItem(TKEY) } catch {} }

async function req(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const tok = getToken()
  if (tok) headers.Authorization = `Bearer ${tok}`
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.message || `${res.status} ${res.statusText}`)
  return json
}

export const api = {
  base: BASE,
  get: (p) => req(p),
  post: (p, b) => req(p, { method: 'POST', body: b }),
  patch: (p, b) => req(p, { method: 'PATCH', body: b }),
  del: (p) => req(p, { method: 'DELETE' }),
}

export async function login(email, password) {
  const r = await api.post('/auth/login', { email, password })
  if (r.token) setToken(r.token)
  return r
}
export async function logout() { try { await api.post('/auth/logout') } catch {} setToken(null) }
export async function me() { return api.get('/auth/me') }
export function isLoggedIn() { return !!getToken() }
