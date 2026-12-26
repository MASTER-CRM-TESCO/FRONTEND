import { toast } from './toast.jsx'
import { refreshLive } from '../live/useLive.js'

// Run a write from a button: report the real result, then reload every live list.
// Returns the response, or null when it failed.
export async function act(fn, done) {
  try {
    const r = await fn()
    refreshLive()
    if (r?.warning) toast(r.warning, 'error')
    else if (done) toast(typeof done === 'function' ? done(r) : done)
    return r || true
  } catch (e) { toast(e.message, 'error'); return null }
}

// After a write made by a dialog: reload the lists and say what happened. `r` is the response; one
// with a warning was saved only in part, and says so.
export function saved(message, r) { refreshLive(); if (r?.warning) toast(r.warning, 'error'); else if (message) toast(message) }
