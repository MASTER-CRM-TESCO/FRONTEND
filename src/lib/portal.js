// Signing in to an original portal inside Master CRM. The original checks the
// person's existing login and answers with a token; this keeps that answer. It belongs to the
// Master CRM user who signed in, and ends with them: nothing is left for the next person.
//
// A Managing Director signs in to Master CRM, and to the ERM. For the other portals the backend decides that from the account
// (`direct` in the profile) and signs in to the portal itself, so there is no token here: only the
// name and role that the backend answers with. The backend checks the account on every request.
import { useSyncExternalStore } from 'react'
import { api, portals } from './api.js'
import { getUser, onUserChange } from './auth.js'

// `also` names other session-storage keys that end with the sign-in.
export function portal(id, also = [], name = id.toUpperCase()) {
  const KEY = `mcrm-${id}`
  let session = null // { uid, token, user, … }
  let opening = null, problem = '' // for a Managing Director: the call that opens the portal, and why it failed
  let endedBy = null // 'expired' after the original stopped accepting the token
  const subs = new Set()
  const emit = () => subs.forEach((f) => f())
  const direct = () => id !== 'erm' && !!getUser()?.direct?.includes(id)
  const clean = () => also.forEach((k) => sessionStorage.removeItem(k))

  function read() {
    try {
      return [sessionStorage, localStorage].map((x) => JSON.parse(x.getItem(KEY))).find((s) => s?.token && s.user && s.uid === getUser()?.id && !!s.direct === direct()) || null
    } catch { return null }
  }
  // Written over the old one, and only when it differs: other tabs see every change, and one that saw
  // the sign-in disappear for a moment would show the login page and start over, as would this one.
  function store(s, remember) {
    const [at, other] = remember ? [localStorage, sessionStorage] : [sessionStorage, localStorage], text = JSON.stringify(s)
    if (at.getItem(KEY) !== text) at.setItem(KEY, text)
    other.removeItem(KEY)
  }
  function keep(s, remember = !!localStorage.getItem(KEY)) {
    try {
      if (s) store(s, remember)
      else { [localStorage, sessionStorage].forEach((x) => x.removeItem(KEY)); clean() }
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
  async function open() {
    const uid = getUser()?.id
    if (!direct() || session || opening?.uid === uid) return
    const mine = opening = { uid }
    problem = ''
    emit()
    let data
    try { data = (await api.get(`/${id}/session`)).data } catch (e) { if (opening === mine) problem = e.message || 'Please try again.' }
    if (opening !== mine) return
    opening = null
    if (data && direct() && getUser().id === uid) keep({ uid, direct: true, token: `direct:${uid}`, ...data }, false)
    else emit()
  }
  // Every portal is opened as soon as a Managing Director has signed in, so none is waited for later.
  function change() {
    sync()
    if (!direct()) { opening = null; problem = '' } else if (!problem) open()
  }
  onUserChange(change)
  change()
  if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { const s = read(); if (s?.token !== session?.token) { session = s; if (!s) clean(); emit() } } })

  const get = () => session
  const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
  function end(reason = null) { endedBy = reason; keep(null) }
  // `main`: from the main login, which stores this before the user, so that both appear together.
  function take(uid, data, remember) {
    try { store({ uid, main: true, ...data }, remember) } catch { /* storage off */ }
    endedBy = null
  }
  portals[id] = { take, main: () => !!session?.main, token: () => (session?.direct ? undefined : session?.token), ended: (token) => { if (session?.token === token) end('expired') } }

  return {
    get, end, direct, retry: open, problem: () => problem, useProblem: () => useSyncExternalStore(subscribe, () => problem), endedBy: () => endedBy, use: () => useSyncExternalStore(subscribe, get),
    async login(body, remember) {
      const uid = getUser()?.id
      const { data } = await api.post(`/${id}/login`, body)
      if (!data?.token || getUser()?.id !== uid) throw new Error(`${name} did not return a valid sign-in. Please try again.`)
      endedBy = null
      keep({ uid, ...data }, remember)
    },
    // A sign-in that the portal answered with by itself, as the HRMS does after a new password.
    adopt(data, remember) { endedBy = null; keep({ uid: getUser()?.id, token: data.token, user: data.user }, remember) },
    // Someone with several roles in a portal works in one at a time: `also` holds the other sign-ins.
    change(role) {
      const all = [session, ...(session?.also || [])], one = all.find((s) => s?.user.role === role)
      if (one && one !== session) keep({ uid: session.uid, main: session.main, token: one.token, user: one.user, also: all.filter((s) => s !== one).map(({ token, user }) => ({ token, user })) })
    },
    // Rights can change while someone is signed in.
    async refresh() {
      const token = session?.token
      if (!token) return
      try { const { data } = await api.get(`/${id}/session`); if (session?.token === token) keep({ ...session, ...data }) } catch { /* an ended session has already been cleared */ }
    },
  }
}
