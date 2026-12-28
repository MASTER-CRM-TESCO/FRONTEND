// The menu of the original HRMS portal: same entries, order, groups, icons and look.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/hrms-side.css'

// Lucide icons (ISC licence), the set the original portal uses.
const ICONS = {
  dashboard: <><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></>,
  chevron: <><path d="m9 18 6-6-6-6" /></>,
  dollar: <><line x1="12" x2="12" y1="2" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
  calendar: <><path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /><path d="m9 16 2 2 4-4" /></>,
  chart: <><path d="M5 21v-6" /><path d="M12 21V3" /><path d="M19 21V9" /></>,
  settings: <><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" /></>,
  megaphone: <><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" /><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" /><path d="M8 6v8" /></>,
  pin: <><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>,
  clipboard: <><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></>,
  monitor: <><rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" /></>,
  card: <><rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" /></>,
  route: <><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></>,
  panelClose: <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /><path d="m16 15-3-3 3-3" /></>,
  panelOpen: <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /><path d="m14 9 3 3-3 3" /></>,
  x: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
}
export const HrmsIcon = ({ name, size = 18, className }) => <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>

// [page, label] or, for a group, [null, label, icon, pages].
const MAIN = [
  ['dashboard', 'Dashboard', 'dashboard'],
  [null, 'Employees', 'users', [['new-employee', 'New Employee'], ['employees', 'Employee List'], ['access-management', 'Access management'], ['department', 'Department'], ['designation', 'Designation'], ['manager', 'Manager']]],
  ['payroll', 'Payroll', 'dollar'],
  ['allowance', 'Allowance', 'card'],
  [null, 'Attendance', 'calendar', [['attendance', 'Attendance Logs'], ['leave-permission', 'Leave & Permission'], ['approvals', 'Approvals'], ['attendance-requests', 'Attendance Requests']]],
  ['reports', 'Reports', 'chart'],
  ['live-tracking', 'Live Tracking', 'pin', null, <span key="dot" className="hs-live" />],
  ['daily-routes', 'Daily Routes', 'route'],
  ['announcements', 'Announcements', 'megaphone', null, <span key="new" className="hs-badge">New</span>],
]
const SUPPORT = [['complaint-register', 'Complaint Register', 'clipboard'], ['assets', 'Assets', 'monitor'], ['settings', 'Settings', 'settings']]

// `mini` is the narrow strip of icons on a wide screen; `open` is the drawer on a small one.
export default function HrmsSidebar({ active, mini, setMini, open, onClose }) {
  const nav = useNavigate()
  const [shown, setShown] = useState({}) // groups opened or closed by hand
  const go = (page) => { setMini(false); nav(page === 'dashboard' ? '/hrms' : `/hrms/${page}`) }

  function entry([page, label, icon, pages, mark]) {
    const inside = pages?.some(([p]) => p === active), unfolded = shown[label] ?? inside
    const click = () => { if (!pages) return go(page); setMini(false); setShown((s) => ({ ...s, [label]: mini || !unfolded })) }
    return (
      <div key={label} className="hs-entry">
        <button type="button" className={`hs-item ${inside || page === active ? 'active' : ''}`} title={mini ? label : undefined} aria-expanded={pages ? !!unfolded : undefined} onClick={click}>
          <HrmsIcon name={icon} className="hs-ic" /><span className="hs-text">{label}</span>{mark}
          {pages && <HrmsIcon name="chevron" size={16} className={`hs-chev ${unfolded ? 'open' : ''}`} />}
        </button>
        {pages && (
          <div className={`hs-sub ${unfolded ? 'open' : ''}`}>
            {pages.map(([p, l]) => <button type="button" key={p} className={`hs-subitem ${p === active ? 'active' : ''}`} onClick={() => go(p)}>{l}</button>)}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside className={`side hs ${open ? 'open' : ''} ${mini ? 'mini' : ''}`}>
      <div className="hs-brand">
        <img src="/hrms-logo.png" alt="TESCO Structures" />
        <button type="button" className="hs-close" aria-label="Close menu" onClick={onClose}><HrmsIcon name="x" size={20} /></button>
      </div>
      <nav className="hs-nav" style={{ flex: 1 }}><span className="hs-label">Main</span>{MAIN.map(entry)}</nav>
      <nav className="hs-nav hs-support"><span className="hs-label">Support</span>{SUPPORT.map(entry)}</nav>
    </aside>
  )
}
