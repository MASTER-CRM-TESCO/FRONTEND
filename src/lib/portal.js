// Signing in to an original portal (ERM or HRMS) inside Master CRM. The original checks the
// person's existing login and answers with a token; this keeps that answer. It belongs to the
// Master CRM user who signed in, and ends with them: nothing is left for the next person.
import { useSyncExternalStore } from 'react'
import { api, portals } from './api.js'
import { getUser, onUserChange } from './auth.js'

// `also` names other session-storage keys that end with the sign-in.
export function portal(id, also = []) {
  const KEY = `mcrm-${id}`
  let session = null // { uid, token, user, … }
  let endedBy = null // 'expired' after the original stopped accepting the token
  const subs = new Set()
  const emit = () => subs.forEach((f) => f())
  const clean = () => also.forEach((k) => sessionStorage.removeItem(k))

  function read() {
    try {
      return [sessionStorage, localStorage].map((x) => JSON.parse(x.getItem(KEY))).find((s) => s?.token && s.user && s.uid === getUser()?.id) || null
    } catch { return null }
  }
  function keep(s, remember = !!localStorage.getItem(KEY)) {
    try {
      [localStorage, sessionStorage].forEach((x) => x.removeItem(KEY))
      if (s) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s))
      else clean()
    } catch { /* storage off */ }
    session = s
    emit()
  }
  // Drop a session that belongs to someone else, or to nobody any more.
  function sync() {
    const s = read()
    if (!s) { endedBy = null; try { if (session || localStorage.getItem(KEY) || sessionStorage.getItem(KEY)) keep(null) } catch { /* storage off */ } }
    else if (s.token !== session?.token) { session = s; emit() }
  }
  sync()
  onUserChange(sync)
  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { const s = read(); if (s?.token !== session?.token) { session = s; if (!s) clean(); emit() } } })

  const get = () => session
  const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
  function end(reason = null) { endedBy = reason; keep(null) }
  portals[id] = { token: () => session?.token, ended: (token) => { if (session?.token === token) end('expired') } }

  return {
    get, end, endedBy: () => endedBy, use: () => useSyncExternalStore(subscribe, get),
    async login(body, remember) {
      const uid = getUser()?.id
      const { data } = await api.post(`/${id}/login`, body)
      if (!data?.token || getUser()?.id !== uid) throw new Error(`${id.toUpperCase()} did not return a valid sign-in. Please try again.`)
      endedBy = null
      keep({ uid, ...data }, remember)
    },
    // Rights can change while someone is signed in.
    async refresh() {
      const token = session?.token
      if (!token) return
      try { const { data } = await api.get(`/${id}/session`); if (session?.token === token) keep({ ...session, ...data }) } catch { /* an ended session has already been cleared */ }
    },
  }
}
