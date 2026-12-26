// Live data for Master CRM pages: fetches from the unified backend and reloads after any
// write. A page always knows whether it is loading, failed or really empty, so sample
// figures are never shown as if they were the company's records.
import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api.js'

// Tell every live list to reload (call after a create / update / delete).
export function refreshLive() { try { window.dispatchEvent(new Event('mcrm-refresh')) } catch { /* ssr */ } }

// { data, loading, error, reload }. `data` stays the last good response while reloading.
export function useApi(path, pick = (r) => r.data) {
  const [s, setS] = useState({ path, data: undefined, loading: !!path, error: '' })
  const load = useCallback(() => {
    if (!path) return undefined
    let alive = true
    api.get(path)
      .then((r) => { if (alive) setS({ path, data: pick(r), loading: false, error: '' }) })
      .catch((e) => { if (alive) setS((o) => ({ path, data: o.path === path ? o.data : undefined, loading: false, error: e.message })) })
    return () => { alive = false }
  }, [path])
  useEffect(() => {
    let stop = load()
    const again = () => { stop?.(); stop = load() }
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
