// The icons of the original login pages. Each portal uses its own version of the same icon set,
// so an icon can look slightly different from one portal to the next.
const D = {
  mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  circleX: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  refreshCw: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  circleCheckBig: '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
  mail2: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  eyeOff2: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  eye2: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  circleCheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  atSign: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  circleCheck2: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  key: '<path d="m2 21 9.6-9.6"/><path d="m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19"/><circle cx="15.5" cy="7.5" r="5.5"/>',
  key2: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  key3: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
}

const icon = (html) => function PortalIcon({ size = 24, color = 'currentColor', ...rest }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest} dangerouslySetInnerHTML={{ __html: html }} />
}
const set = (o) => Object.fromEntries(Object.entries(o).map(([k, h]) => [k, icon(h)]))

export const hrms = set({ Mail: D.mail, Lock: D.lock, Eye: D.eye, ShieldCheck: D.shieldCheck, ArrowLeft: D.arrowLeft, EyeOff: D.eyeOff, XCircle: D.circleX, X: D.x, RefreshCw: D.refreshCw, CheckCircle: D.circleCheckBig })
export const erm = set({ Mail: D.mail2, Lock: D.lock, EyeOff: D.eyeOff2, Eye: D.eye2, AlertCircle: D.alertCircle })
export const design = set({ CheckCircle2: D.circleCheck, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye, EyeOff: D.eyeOff })
export const procurement = set({ CheckCircle2: D.circleCheck2, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye, EyeOff: D.eyeOff, Lock: D.lock, Key: D.key })
export const execution = set({ CheckCircle2: D.circleCheck, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye, EyeOff: D.eyeOff })
export const salesCoordinator = set({ CheckCircle2: D.circleCheck, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye2, Key: D.key2, EyeOff: D.eyeOff2, Lock: D.lock })
export const salesManager = set({ CheckCircle2: D.circleCheck, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye, EyeOff: D.eyeOff, Key: D.key3, Lock: D.lock })
export const salesHead = set({ CheckCircle2: D.circleCheck, ShieldCheck: D.shieldCheck, AtSign: D.atSign, Eye: D.eye, Key: D.key3, Lock: D.lock, EyeOff: D.eyeOff })
