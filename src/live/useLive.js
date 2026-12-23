// Live-data hook for the Master CRM custom components. Fetches from the unified
// backend, runs an adapter over the whole data array, and falls back to the
// component's existing static sample rows when the API is unreachable or empty.
// The original portal projects are never touched — this layer lives only inside
// Master CRM. One place to turn a hardcoded table into a live one.
import { useState, useEffect } from 'react'
import { api } from '../lib/api.js'

export function useLiveRows(path, transform, fallback) {
  const [rows, setRows] = useState(fallback)
  useEffect(() => {
    let alive = true
    api.get(path)
      .then((r) => {
        if (!alive) return
        if (r && r.success && Array.isArray(r.data) && r.data.length) {
          try { setRows(transform(r.data)) } catch { /* keep fallback */ }
        }
      })
      .catch(() => { /* backend down → keep static fallback */ })
    return () => { alive = false }
  }, [path])
  return rows
}

// Fetch a dashboard/summary object with static fallback.
export function useLiveObject(path, fallback) {
  const [obj, setObj] = useState(fallback)
  useEffect(() => {
    let alive = true
    api.get(path).then((r) => { if (alive && r && r.success) setObj(r) }).catch(() => {})
    return () => { alive = false }
  }, [path])
  return obj
}
