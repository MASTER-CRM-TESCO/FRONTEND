// The employee account a Managing Director is looking at (View Individual Accounts). It lasts for
// this tab and belongs to the MD who opened it. The backend decides who may be viewed, runs the
// requests as that employee and refuses every change; this only tells the pages whom to show.
import { useSyncExternalStore } from 'react'

const KEY = 'mcrm-viewing'
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } }
let now = read(), viewer = () => null
const subs = new Set()
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
// lib/auth.js registers here who is signed in.
export const onViewer = (f) => { viewer = f }

// { module, id, name, email, employeeId, role } while an account of this module is open, else null.
export function viewed(moduleId) {
  const u = viewer()
  return now && u?.isSuperAdmin && now.viewerId === u.id && now.module === moduleId ? now : null
}
export function setViewed(v) {
  now = v && { ...v, viewerId: viewer()?.id }
  try { if (now) sessionStorage.setItem(KEY, JSON.stringify(now)); else sessionStorage.removeItem(KEY) } catch { /* storage off */ }
  subs.forEach((f) => f())
}
export const useViewed = (moduleId) => { useSyncExternalStore(subscribe, () => now); return viewed(moduleId) }

// True on the pages of an account that is only being viewed. Buttons and fields that change
// something carry `data-edit` and are hidden there (index.css).
export const viewOnly = () => !!viewed(window.location.pathname.split('/')[1])

// The account a request is for: the module's own records, its notifications and its figures.
const PATH = /^\/(?:(?:notifications|overview|team)\/)?(sales|design|execution|procurement)(?=[/?]|$)/
export function viewedFor(path) {
  const v = viewed(PATH.exec(path)?.[1])
  return v && !/^\/\w+\/login$/.test(path) ? { ...v, names: path.startsWith('/team/') } : null
}
