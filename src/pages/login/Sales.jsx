// The login pages of the three original Sales portals (Coordinator, Manager and Head), copied as
// they are. The portal of the person's role checks the login; Master CRM keeps no password.
import { useRef, useState } from 'react';
import coordinatorCss from './css/sales-coordinator.css?inline';
import managerCss from './css/sales-manager.css?inline';
import headCss from './css/sales-head.css?inline';
import { salesCoordinator, salesManager, salesHead } from './icons.jsx';
import PortalPage from './PortalPage.jsx';
import { useHere } from './useHere.js';
import { signIns } from '../../lib/department.js';
import { refreshLive } from '../../live/useLive.js';

const ACCENT = '#4F46E5';
const ACCENT_DARK = '#4338CA';
const ACCENT_SHADOW = 'rgba(79,70,229,0.25)';
const HERO_FROM = '#EFF6FF';
const HERO_TO = '#DBEAFE';
const HERO_BORDER = 'rgba(191,219,254,0.4)';

// The three portals share one layout. These are all the differences between them.
const FIRST = 'https://fonts.googleapis.com/css2?family=Inter:wght@';
const PORTALS = {
  'Sales Coordinator': {
    css: coordinatorCss, icons: salesCoordinator, fonts: `${FIRST}400;500;600;700&family=Poppins:wght@500;600;700&display=swap`,
    title: <>Coordinate Sales<br />Workflow Smarter</>, blocked: 'This portal is for Sales Coordinators only. Please use your role’s application.',
  },
  'Sales Manager': {
    css: managerCss, icons: salesManager, fonts: `${FIRST}300;400;500;600;700&family=Poppins:wght@300;400;500;600;700;800&display=swap`,
    title: <>Manage Sales<br />Workflow Smarter</>, blocked: 'This portal is for Sales Managers only. Please use your role’s application.',
    // Managers and Business Development Executives share this portal; it checks the chosen one.
    designations: ['Manager', 'Business Development Executive'],
  },
  'Sales Head': {
    css: headCss, icons: salesHead, fonts: `${FIRST}400;500;600&family=Poppins:wght@500;600;700&display=swap`,
    title: <>Command Your<br />Sales Operations</>, blocked: 'This portal is for the Sales Head only. Please use your role’s application.',
    lead: 'Oversee approvals, teams, pipeline, and performance across your entire organization from one control center.',
    features: ['Approvals', 'Team Hierarchy', 'Sales Pipeline', 'Reports & Analytics', 'Audit Log'], welcome: 'Login to continue overseeing your sales operations.',
  },
};
const LEAD = 'Track leads, appointments, quotations, payments, and project handovers from one powerful CRM platform.';
const FEATURES = ['Lead Tracking', 'Appointment Management', 'Quotation Workflow', 'Payment Collection', 'Project Handover'];

export default function SalesLogin({ role: APP_ROLE }) {
  const { css, icons, fonts, title, lead = LEAD, features = FEATURES, welcome = 'Login to continue managing your sales workflow.', blocked, designations } = PORTALS[APP_ROLE];
  const { Lock, Eye, EyeOff, CheckCircle2, AtSign, Key, ShieldCheck } = icons;
  const here = useHere(), sending = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedRole, setSelectedRole] = useState('Manager');

  const [error, setError] = useState('');

  const [blockedMsg, setBlockedMsg] = useState('');
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please fill in all fields'); return; }
    if (sending.current) return;
    sending.current = true;
    try {
      await signIns.sales.login({ role: APP_ROLE, userId: email, password, ...(designations ? { designation: selectedRole } : {}) }, rememberMe);
      refreshLive();
    } catch (err) {
      if (!here.current) return;
      if (/no access here/i.test(err.message || '')) {
        setBlockedMsg(blocked);
      } else if (/deactivat/i.test(err.message || '')) {
        setBlockedMsg(err.message || 'Your account has been deactivated.');
      } else {
        setError(err.message || 'Invalid email or password');
      }
    } finally { sending.current = false; }
  };

  const labelStyle = { display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' };
  const inputStyle = {
    width: '100%', padding: '0.75rem 2.5rem 0.75rem 1rem', borderRadius: '0.5rem',
    border: '1px solid #CBD5E1', outline: 'none', fontSize: '0.875rem', color: '#0F172A', transition: 'border-color 0.2s',
  };
  const onFocus = (e) => (e.target.style.borderColor = ACCENT);
  const onBlur = (e) => (e.target.style.borderColor = '#CBD5E1');
  const btnStyle = {
    backgroundColor: ACCENT, color: '#FFFFFF', border: 'none', borderRadius: '0.5rem', padding: '0.875rem',
    fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', transition: 'background-color 0.2s',
    boxShadow: `0 4px 12px ${ACCENT_SHADOW}`, marginTop: '0.5rem',
  };
  const btnOver = (e) => (e.target.style.backgroundColor = ACCENT_DARK);
  const btnOut = (e) => (e.target.style.backgroundColor = ACCENT);
  const linkStyle = { color: ACCENT, textDecoration: 'none', fontWeight: 600 };

  return (
    <PortalPage css={css} background="#f8fafc" fonts={fonts}>
    <div className="login-page-wrapper" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F8FAFC', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @media (min-width: 1024px) {
          .login-page-wrapper { height: 100vh !important; min-height: 100vh !important; overflow: hidden !important; }
          .login-container { padding: 1rem 1.5rem !important; max-height: calc(100vh - 60px) !important; }
          .login-grid { gap: 2.5rem !important; }
          .left-hero-card { padding: 1.75rem 2.25rem !important; gap: 1.15rem !important; }
          .hero-title { font-size: 2rem !important; }
          .hero-image-container { aspect-ratio: 1.45 !important; max-height: 280px !important; }
          .right-login-card { padding: 2rem !important; }
          .right-login-card-header { margin-bottom: 1.25rem !important; }
        }
      `}</style>

      {blockedMsg && (
        <div onClick={() => setBlockedMsg('')} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxWidth: '420px', borderRadius: '16px', padding: '2rem', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Lock size={26} color="#DC2626" />
            </div>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700, color: '#111827' }}>Access Blocked</h3>
            <p style={{ margin: '0 0 1.5rem', fontSize: '0.95rem', color: '#64748B', lineHeight: 1.5 }}>{blockedMsg}</p>
            <button onClick={() => setBlockedMsg('')} style={{ background: ACCENT, color: '#fff', border: 'none', borderRadius: '10px', padding: '0.7rem 1.75rem', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer' }}>OK</button>
          </div>
        </div>
      )}

      {showForgotInfo && (
        <div onClick={() => setShowForgotInfo(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', width: '100%', maxWidth: '440px', borderRadius: '16px', padding: '2rem', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Key size={26} color={ACCENT} />
            </div>
            <h3 style={{ margin: '0 0 0.6rem', fontSize: '1.25rem', fontWeight: 700, color: '#111827' }}>Password Change Request</h3>
            <p style={{ margin: '0 0 1.5rem', fontSize: '0.95rem', color: '#64748B', lineHeight: 1.6 }}>For security purposes, password changes are managed by the Sales Head. Please contact your Sales Head to request a password change.</p>
            <button onClick={() => setShowForgotInfo(false)} style={{ background: ACCENT, color: '#fff', border: 'none', borderRadius: '10px', padding: '0.7rem 2rem', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer' }}>OK</button>
          </div>
        </div>
      )}

      <div className="login-container" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem', maxWidth: '1280px', margin: '0 auto', width: '100%' }}>
        <div className="login-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', width: '100%', alignItems: 'center' }}>

          <div className="left-hero-card" style={{ background: `linear-gradient(135deg, ${HERO_FROM} 0%, ${HERO_TO} 100%)`, border: `1px solid ${HERO_BORDER}`, borderRadius: '1.5rem', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', boxShadow: '0 4px 20px -2px rgba(191,219,254,0.3)' }}>
            <div data-home style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 18, height: 18 }}>
                  <circle cx="12" cy="12" r="3" /><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.3px' }}>Nexus CRM</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <h1 className="hero-title" style={{ fontSize: '2.25rem', fontWeight: 800, color: '#1E1B4B', lineHeight: 1.2, letterSpacing: '-1px', margin: 0 }}>{title}</h1>
              <p style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.6, margin: 0 }}>{lead}</p>
            </div>

            <div className="hero-image-container" style={{ position: 'relative', borderRadius: '1rem', overflow: 'hidden', boxShadow: '0 10px 30px -5px rgba(30,27,75,0.15)', border: '1px solid rgba(255,255,255,0.8)', aspectRatio: '1.45', backgroundColor: '#1E1B4B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ position: 'absolute', color: 'rgba(255,255,255,0.55)', fontSize: '0.85rem', fontWeight: 600 }}>Nexus CRM</span>
              <img src="/login/portals/sales-preview.png" alt="Dashboard Preview" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', position: 'relative' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
              {features.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', fontWeight: 600, color: '#1E1B4B' }}>
                  <CheckCircle2 size={16} color={ACCENT} fill={HERO_TO} /><span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <div className="right-login-card" style={{ width: '100%', maxWidth: '460px', backgroundColor: '#FFFFFF', borderRadius: '1.25rem', padding: '2rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02), 0 10px 15px -3px rgba(0,0,0,0.03)', border: '1px solid #E2E8F0' }}>

                  <div className="right-login-card-header" style={{ marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>Welcome Back 👋</h2>
                    <p style={{ fontSize: '0.875rem', color: '#64748B', margin: 0 }}>{welcome}</p>
                  </div>
                  {error && <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', fontSize: '0.82rem', marginBottom: '1rem' }}>{error}</div>}
                  <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <label style={labelStyle}>Role</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        {designations ? <select
                          value={selectedRole}
                          onChange={(e) => setSelectedRole(e.target.value)}
                          style={{ width: '100%', padding: '0.75rem 2.5rem 0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #CBD5E1', backgroundColor: '#F1F5F9', fontSize: '0.875rem', fontWeight: 600, color: '#0F172A', appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none', cursor: 'pointer' }}
                          onFocus={onFocus}
                          onBlur={onBlur}
                        >
                          {designations.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select> : <div style={{ width: '100%', padding: '0.75rem 2.5rem 0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #CBD5E1', backgroundColor: '#F1F5F9', fontSize: '0.875rem', fontWeight: 600, color: '#0F172A' }}>{APP_ROLE}</div>}
                        <ShieldCheck size={16} color={ACCENT} style={{ position: 'absolute', right: 12, pointerEvents: 'none' }} />
                      </div>
                    </div>
                    <div>
                      <label style={labelStyle}>Email / Employee ID</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input required type="text" name="sales-user" autoComplete="section-sales username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. name@company.com" style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                        <AtSign size={16} color="#94A3B8" style={{ position: 'absolute', right: 12, pointerEvents: 'none' }} />
                      </div>
                    </div>
                    <div>
                      <label style={labelStyle}>Password</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input required name="sales-password" autoComplete="section-sales current-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: 0 }}>
                          {showPassword ? <EyeOff size={16} color="#94A3B8" /> : <Eye size={16} color="#94A3B8" />}
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#64748B' }}>
                        <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} style={{ accentColor: ACCENT }} />
                        Remember Me
                      </label>
                      <a href="#forgot" onClick={(e) => { e.preventDefault(); setShowForgotInfo(true); }} style={linkStyle}>Forgot Password?</a>
                    </div>
                    <button type="submit" disabled={!email || !password} style={{ ...btnStyle, ...((!email || !password) ? { opacity: 0.55, cursor: 'not-allowed' } : {}) }} onMouseEnter={btnOver} onMouseLeave={btnOut}>Login to Dashboard</button>
                  </form>
                  <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.8125rem', color: '#94A3B8' }}>
                    <a href="/login/portals/sales-privacy.html" target="_blank" rel="noopener noreferrer" style={{ color: '#64748B', textDecoration: 'none', fontWeight: 600 }}>Privacy Policy</a>
                  </p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #E2E8F0', padding: '1.5rem', backgroundColor: '#FFFFFF' }}>
        <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1280px', margin: '0 auto', width: '100%', fontSize: '0.75rem', color: '#64748B', flexWrap: 'wrap', gap: '1rem' }}>
          <span>{`© 2026 Nexus CRM · ${APP_ROLE}. All rights reserved.`}</span>
          <div style={{ display: 'flex', gap: '1.5rem', fontWeight: 500 }}>
            <a href="#privacy" onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</a>
            <a href="#terms" onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>Terms of Service</a>
            <a href="#security" onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>Security</a>
          </div>
        </div>
      </div>
    </div>
    </PortalPage>
  );
}
