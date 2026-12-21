const K = 'crm-auth'
export function isAuthed() { try { return localStorage.getItem(K) === '1' } catch { return false } }
export function login() { try { localStorage.setItem(K, '1') } catch {} }
export function logout() { try { localStorage.removeItem(K) } catch {} }
