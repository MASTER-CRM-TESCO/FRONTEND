// The login page of the original Design CRM (App.jsx, shown before anyone is signed in), copied as
// it is. The Design CRM checks the login and knows the role from the account; Master CRM keeps no
// password.
import { useState } from 'react';
import css from './css/design.css?inline';
import { design as icons } from './icons.jsx';
import PortalPage from './PortalPage.jsx';
import { useHere } from './useHere.js';
import { signIns } from '../../lib/department.js';
import { refreshLive } from '../../live/useLive.js';

const { ShieldCheck, AtSign, Eye, EyeOff, CheckCircle2 } = icons;

export default function DesignLogin() {
  const [loginRole, setLoginRole] = useState('Design Head');
  const [loginEmail, setLoginEmail] = useState(''), [loginPassword, setLoginPassword] = useState(''), [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState(''), [loginBusy, setLoginBusy] = useState(false), here = useHere();
  const handleLogin = async (e) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginError(''); setLoginBusy(true);
    try {
      await signIns.design.login({ userId: loginEmail, password: loginPassword }, rememberMe);
      refreshLive();
    } catch (err) { if (here.current) setLoginError(err.message || 'Login failed. Check your email and password.'); }
    finally { if (here.current) setLoginBusy(false); }
  };

  const ACCENT = '#4F46E5', ACCENT_DARK = '#4338CA', ACCENT_SHADOW = 'rgba(79,70,229,0.25)';
  const HERO_FROM = '#EEF2FF', HERO_TO = '#E0E7FF', HERO_BORDER = 'rgba(199,210,254,0.5)';
  const dLabel = { display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' };
  const dInput = { width: '100%', padding: '0.75rem 2.5rem 0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #CBD5E1', outline: 'none', fontSize: '0.875rem', color: '#0F172A', boxSizing: 'border-box', transition: 'border-color 0.2s' };
  const dFocus = (e) => (e.target.style.borderColor = ACCENT);
  const dBlur = (e) => (e.target.style.borderColor = '#CBD5E1');
  return (
    <PortalPage css={css} background="#f8fafc" fonts="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700&display=swap">
    <div className="login-page-wrapper" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F8FAFC', fontFamily: 'var(--font-sans)' }}>
      <style>{`
        @media (min-width: 1024px) {
          .login-page-wrapper { height: 100vh !important; min-height: 100vh !important; overflow: hidden !important; }
          .login-container { padding: 1rem 1.5rem !important; max-height: calc(100vh - 60px) !important; }
          .login-grid { gap: 2.5rem !important; }
          .left-hero-card { padding: 1.75rem 2.25rem !important; gap: 1.15rem !important; }
          .hero-title { font-size: 2rem !important; }
          .hero-image-container { aspect-ratio: 1.45 !important; max-height: 280px !important; }
          .right-login-card { padding: 2rem !important; }
        }
      `}</style>

      <div className="login-container" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem', maxWidth: '1280px', margin: '0 auto', width: '100%' }}>
        <div className="login-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', width: '100%', alignItems: 'center' }}>

          {/* Left hero */}
          <div className="left-hero-card" style={{ background: `linear-gradient(135deg, ${HERO_FROM} 0%, ${HERO_TO} 100%)`, border: `1px solid ${HERO_BORDER}`, borderRadius: '1.5rem', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', boxShadow: '0 4px 20px -2px rgba(199,210,254,0.35)' }}>
            <img data-home src="/login/portals/tesco-logo.png" alt="Tesco Structures" style={{ height: 44, width: 'auto', maxWidth: '250px', objectFit: 'contain', display: 'block', alignSelf: 'flex-start', marginLeft: -6 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <h1 className="hero-title" style={{ fontSize: '2.25rem', fontWeight: 800, color: '#1E1B4B', lineHeight: 1.2, letterSpacing: '-1px', margin: 0 }}>Design, Delivered<br />with Precision</h1>
              <p style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.6, margin: 0 }}>Receive design requests, assign tasks to your team, submit drawings and track approvals &mdash; one clear workspace from request to released design.</p>
            </div>
            <div className="hero-image-container" style={{ position: 'relative', borderRadius: '1rem', overflow: 'hidden', boxShadow: '0 10px 30px -5px rgba(30,27,75,0.15)', border: '1px solid rgba(255,255,255,0.8)', aspectRatio: '1.45', backgroundColor: '#1E1B4B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ position: 'absolute', color: 'rgba(255,255,255,0.55)', fontSize: '0.85rem', fontWeight: 600 }}>Design Workspace</span>
              <img src="/login/portals/design-hero.png" alt="Design workspace preview" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', position: 'relative' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
              {['Design Requests', 'Task Assignment', 'Drawing Submittals', 'Head Approvals', 'Revision Tracking'].map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', fontWeight: 600, color: '#1E1B4B' }}>
                  <CheckCircle2 size={16} color={ACCENT} fill={HERO_TO} /><span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right login card */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <div className="right-login-card" style={{ width: '100%', maxWidth: '460px', backgroundColor: '#FFFFFF', borderRadius: '1.25rem', padding: '2rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02), 0 10px 15px -3px rgba(0,0,0,0.03)', border: '1px solid #E2E8F0' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem' }}>Welcome Back &#128075;</h2>
                <p style={{ fontSize: '0.875rem', color: '#64748B', margin: 0 }}>Sign in to continue to the Design portal.</p>
              </div>
              {loginError && <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', fontSize: '0.82rem', marginBottom: '1rem' }}>{loginError}</div>}
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={dLabel}>Role</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <select value={loginRole} onChange={(e) => setLoginRole(e.target.value)} style={{ width: '100%', padding: '0.75rem 2.5rem 0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #CBD5E1', backgroundColor: '#F1F5F9', fontSize: '0.875rem', fontWeight: 600, color: '#0F172A', appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none', cursor: 'pointer' }} onFocus={dFocus} onBlur={dBlur}>
                      <option value="Design Head">Design Head</option>
                      <option value="Design Team">Design Team</option>
                    </select>
                    <ShieldCheck size={16} color={ACCENT} style={{ position: 'absolute', right: 12, pointerEvents: 'none' }} />
                  </div>
                </div>
                <div>
                  <label style={dLabel}>Email / Employee ID</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input required type="text" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="e.g. name@company.com" name="design-user" autoComplete="section-design username" style={dInput} onFocus={dFocus} onBlur={dBlur} />
                    <AtSign size={16} color="#94A3B8" style={{ position: 'absolute', right: 12, pointerEvents: 'none' }} />
                  </div>
                </div>
                <div>
                  <label style={dLabel}>Password</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input required type={showLoginPassword ? 'text' : 'password'} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Enter password" name="design-password" autoComplete="section-design current-password" style={dInput} onFocus={dFocus} onBlur={dBlur} />
                    <button type="button" onClick={() => setShowLoginPassword(!showLoginPassword)} style={{ position: 'absolute', right: 12, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: 0 }} aria-label="Toggle password">
                      {showLoginPassword ? <EyeOff size={16} color="#94A3B8" /> : <Eye size={16} color="#94A3B8" />}
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.8125rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#64748B' }}>
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} style={{ accentColor: ACCENT }} />
                    Remember Me
                  </label>
                </div>
                <button type="submit" disabled={loginBusy || !loginEmail || !loginPassword} style={{ backgroundColor: ACCENT, color: '#FFFFFF', border: 'none', borderRadius: '0.5rem', padding: '0.875rem', fontWeight: 700, fontSize: '0.875rem', cursor: (loginBusy || !loginEmail || !loginPassword) ? 'not-allowed' : 'pointer', boxShadow: `0 4px 12px ${ACCENT_SHADOW}`, marginTop: '0.25rem', opacity: (loginBusy || !loginEmail || !loginPassword) ? 0.55 : 1, transition: 'background-color 0.2s' }} onMouseEnter={(e) => { if (!(loginBusy || !loginEmail || !loginPassword)) e.currentTarget.style.backgroundColor = ACCENT_DARK; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ACCENT; }}>{loginBusy ? 'Signing in…' : 'Login to Dashboard'}</button>
                <a href="/login/portals/design-privacy.html" target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', marginTop: '0.875rem', fontSize: '0.8125rem', fontWeight: 600, color: '#64748B', textDecoration: 'none' }}>Privacy Policy</a>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #E2E8F0', padding: '1.5rem', backgroundColor: '#FFFFFF' }}>
        <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1280px', margin: '0 auto', width: '100%', fontSize: '0.75rem', color: '#64748B', flexWrap: 'wrap', gap: '1rem' }}>
          <span>&copy; {new Date().getFullYear()} Tesco Structures &middot; Design Portal. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '1.5rem', fontWeight: 500 }}>
            <a href="#terms" onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>Terms of Service</a>
            <a href="#security" onClick={(e) => e.preventDefault()} style={{ color: 'inherit', textDecoration: 'none' }}>Security</a>
          </div>
        </div>
      </div>
    </div>
    </PortalPage>
  );
}
