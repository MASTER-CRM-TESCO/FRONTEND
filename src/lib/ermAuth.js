// The ERM sign-in inside Master CRM. The original ERM checks the person's existing Employee ID
// and password and answers with a token; this file keeps that answer. It belongs to the Master
// CRM user who signed in, and ends with them: nothing is left for the next person.
import { useSyncExternalStore } from 'react'
import { api, ermHooks } from './api.js'
import { getUser, onUserChange } from './auth.js'

const KEY = 'mcrm-erm', DUTY = 'mcrm-on-duty'
let session = null // { uid, token, user: { employeeId, name, email, designation }, isManager }
let endedBy = null // 'expired' after the original ERM stopped accepting the token
const subs = new Set()
const emit = () => subs.forEach((f) => f())

function read() {
  try {
    return [sessionStorage, localStorage].map((x) => JSON.parse(x.getItem(KEY))).find((s) => s?.token && s.user && s.uid === getUser()?.id) || null
  } catch { return null }
}
function keep(s, remember = !!localStorage.getItem(KEY)) {
  try {
    [localStorage, sessionStorage].forEach((x) => x.removeItem(KEY))
    if (s) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s))
    else sessionStorage.removeItem(DUTY)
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
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { const s = read(); if (s?.token !== session?.token) { session = s; if (!s) sessionStorage.removeItem(DUTY); emit() } } })

export const ermSession = () => session
export const useErmSession = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, ermSession)
export const ermEndedBy = () => endedBy

export async function ermLogin(userId, password, remember) {
  const uid = getUser()?.id
  const { data } = await api.post('/erm/login', { userId, password })
  if (!data?.token || getUser()?.id !== uid) throw new Error('ERM did not return a valid sign-in. Please try again.')
  endedBy = null
  keep({ uid, ...data }, remember)
}
export function ermLogout(reason = null) { endedBy = reason; keep(null) }

// Manager rights can change while someone is signed in.
export async function refreshErm() {
  const token = session?.token
  if (!token) return
  try { const { data } = await api.get('/erm/session'); if (session?.token === token) keep({ ...session, ...data }) } catch { /* an ended session has already been cleared */ }
}

ermHooks.token = () => session?.token
ermHooks.ended = (token) => { if (session?.token === token) ermLogout('expired') }
