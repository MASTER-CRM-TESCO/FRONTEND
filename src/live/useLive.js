// Live data for Master CRM pages: fetches from the unified backend and reloads after any
// write. A page always knows whether it is loading, failed or really empty, so sample
// figures are never shown as if they were the company's records.
import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api.js'

// Tell every live list to reload (call after a create / update / delete). `quiet` is given by the
// timer: a test for the paths to look at, whose answers replace the page's data only when they differ.
export function refreshLive(quiet) { try { window.dispatchEvent(new CustomEvent('mcrm-refresh', { detail: quiet })) } catch { /* ssr */ } }

// Keep open pages up to date as the original portals do: every 20 seconds, and at once when the
// person comes back to the tab. ERM, HRMS and the company overview are asked less often, because
// their figures take many requests.
const HEAVY = /^\/(erm|hrms|overview)/
export function keepFresh() {
  let last = Date.now(), heavy = last
  const run = (all) => {
    if (document.hidden) return
    last = Date.now()
    const both = all || last - heavy >= 60000
    if (both) heavy = last
    refreshLive((path) => both || !HEAVY.test(path))
  }
  const back = () => { if (Date.now() - last > 5000) run(true) }
  const t = setInterval(() => run(false), 20000)
  window.addEventListener('focus', back)
  document.addEventListener('visibilitychange', back)
  return () => { clearInterval(t); window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', back) }
}

// { data, loading, error, reload }. `data` stays the last good response while reloading.
export function useApi(path, pick = (r) => r.data) {
  const [s, setS] = useState({ path, data: undefined, loading: !!path, error: '' })
  const load = useCallback((quiet) => {
    if (!path) return undefined
    let alive = true
    api.get(path)
      .then((r) => {
        if (!alive) return
        const next = { path, data: pick(r), loading: false, error: '' }
        setS((o) => (quiet === true && o.path === path && !o.error && !o.loading && JSON.stringify(o.data) === JSON.stringify(next.data) ? o : next))
      })
      .catch((e) => { if (alive) setS((o) => ({ path, data: o.path === path ? o.data : undefined, loading: false, error: quiet === true && o.path === path && o.data !== undefined ? '' : e.message })) })
    return () => { alive = false }
  }, [path])
  useEffect(() => {
    let stop = load()
    const again = (e) => { if (e.detail && !e.detail(path)) return; stop?.(); stop = load(!!e.detail) }
    window.addEventListener('mcrm-refresh', again)
    return () => { stop?.(); window.removeEventListener('mcrm-refresh', again) }
  }, [load])
  const fresh = s.path === path
  return { data: fresh ? s.data : undefined, loading: fresh ? s.loading : !!path, error: fresh ? s.error : '', reload: load }
}

// Rows for a table: transform(records), or an empty list until they arrive.
export function useLiveRows(path, transform = (d) => d) {
  const { data } = useApi(path)
  return Array.isArray(data) ? transform(data) : []
}

// A dashboard / summary object, or `empty` until it arrives.
export function useLiveObject(path, empty = null) {
  const { data } = useApi(path, (r) => r)
  return data || empty
}
