// The browser's position, used for ERM attendance. It is optional: without permission, or
// when it takes too long, attendance is recorded without a place.
import { useEffect } from 'react'
import { api } from './api.js'

export const whereAmI = (wait = 8000) => new Promise((resolve) => {
  if (!navigator.geolocation) return resolve(null)
  const t = setTimeout(() => resolve(null), wait + 500)
  const done = (v) => { clearTimeout(t); resolve(v) }
  navigator.geolocation.getCurrentPosition((p) => done({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }), () => done(null), { enableHighAccuracy: true, timeout: wait, maximumAge: 30000 })
})

// While someone is checked in and Master CRM is open, send their position every two minutes.
// Only people who already allowed location for this site are asked for it.
const KEY = 'mcrm-on-duty'
export const setOnDuty = (on) => { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY) }
export function useLocationPing() {
  useEffect(() => {
    const t = setInterval(async () => {
      if (!sessionStorage.getItem(KEY)) return
      const ok = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null)
      if (ok?.state !== 'granted') return
      const p = await whereAmI()
      if (p) api.post('/erm/attendance/ping', p).catch((e) => { if (e.status === 409 || e.status === 403) setOnDuty(false) })
    }, 120000)
    return () => clearInterval(t)
  }, [])
}
