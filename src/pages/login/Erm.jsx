// The login page of the original ERM (pages/Auth.jsx), copied as it is. The ERM checks the login;
// Master CRM keeps no password. Its other screens (codes by email) cannot be reached there: only
// HR resets a password. ErmGate shows this until someone has signed in.
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import css from './css/erm.css?inline';
import { erm as icons } from './icons.jsx';
import PortalPage, { SCROLLBAR } from './PortalPage.jsx';
import { useHere } from './useHere.js';
import Opening from '../../components/Opening.jsx';
import { ermLogin, useErmSession, refreshErm, ermPortal } from '../../lib/ermAuth.js';

const { Eye, EyeOff, Mail, Lock, AlertCircle } = icons;

/* ═══ Background ════════════════════════════════════ */
const AuthBackground = () => {
  const [particles] = useState(() => Array.from({ length: 18 }, () => ({
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 6}s`,
    animationDuration: `${4 + Math.random() * 4}s`,
    width: `${3 + Math.random() * 4}px`,
    height: `${3 + Math.random() * 4}px`,
    opacity: 0.15 + Math.random() * 0.3,
  })));
  return (
    <div className="auth-bg">
      <div className="auth-bg-glow glow-1" />
      <div className="auth-bg-glow glow-2" />
      <div className="auth-bg-grid" />
      {particles.map((style, i) => <div key={i} className="auth-particle" style={style} />)}
    </div>
  );
};

/* ═══ Inline error banner ═══════════════════════════ */
const ErrorBanner = ({ message }) => {
  if (!message) return null;
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 8,
      padding: '10px 12px', borderRadius: 8,
      background: '#FEF2F2', border: '1px solid #FECACA',
      color: '#991B1B', fontSize: 13, marginBottom: 12,
    }}>
      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{message}</span>
    </div>
  );
};

/* ═══ SCREEN 1 – LOGIN ══════════════════════════════ */
const LoginScreen = () => {
  const here = useHere();
  const navigate = useNavigate();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);
  // #519 — Password resets are handled by HR, not self-service. Clicking
  // "Forgot Password?" shows this professional message instead of an OTP flow.
  const [forgotMsg, setForgotMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setForgotMsg('');
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await ermLogin(email.trim(), password, true);
      navigate('/erm', { replace: true });
    } catch (err) {
      // Common server messages: "Invalid credentials" (401), "User not found",
      // or network errors. Surface whichever the server sent.
      if (here.current) setError(err?.message || 'Could not sign in. Please try again.');
    } finally {
      if (here.current) setBusy(false);
    }
  };

  return (
    <div className="auth-card auth-card-enter">
      <div className="auth-logo">
        <img data-home src="/erm-logo.svg" alt="TESCO ERM Logo" style={{ height: '64px' }} />
      </div>
      <h1 className="auth-title">Sign In to your Account</h1>
      <p className="auth-subtitle">Enter your credentials to log in</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        {forgotMsg && (
          <div
            role="status"
            style={{
              background: '#F1F9EE',
              border: '1px solid #CDE8C0',
              color: '#2F6B1E',
              borderRadius: 10,
              padding: '10px 12px',
              fontSize: 13,
              lineHeight: 1.5,
              marginBottom: 12,
            }}
          >
            {forgotMsg}
          </div>
        )}

        <div className="auth-input-wrap">
          <Mail size={17} className="auth-input-icon" />
          <input
            type="email"
            placeholder="john.doe@tesco.com"
            required
            className="auth-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            name="erm-email" autoComplete="section-erm username"
          />
        </div>

        <div className="auth-input-wrap">
          <Lock size={17} className="auth-input-icon" />
          <input
            type={showPw ? 'text' : 'password'}
            placeholder="Enter password"
            required
            className="auth-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            name="erm-password" autoComplete="section-erm current-password"
          />
          <button type="button" className="auth-eye" onClick={() => setShowPw(v => !v)}>
            {showPw ? <Eye size={17} /> : <EyeOff size={17} />}
          </button>
        </div>

        <div className="auth-row">
          <label className="auth-remember">
            <input type="checkbox" /> <span>Remember me</span>
          </label>
          <button
            type="button"
            className="auth-link"
            onClick={() => {
              setError('');
              setForgotMsg(
                'For your security, passwords can only be reset by HR. Please contact HR and they will help you regain access to your Tesco ERM account.',
              );
            }}
          >
            Forgot Password?
          </button>
        </div>

        <button
          type="submit"
          className="auth-btn"
          disabled={busy || !email.trim() || !password.trim()}
          style={(busy || !email.trim() || !password.trim()) ? {
            background:  '#94A3B8',
            boxShadow:   'none',
            cursor:      'not-allowed',
            opacity:     0.85,
          } : undefined}
        >
          {busy ? 'Signing in…' : 'Log In'}
        </button>
      </form>
    </div>
  );
};

export const ErmLogin = () => (
  <PortalPage css={css} background="#F5F7FA" scrollbar={SCROLLBAR.erm} fonts="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap">
    <div className="auth-page">
      <AuthBackground />
      <div className="auth-center">
        <LoginScreen />
      </div>
      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} Tesco Structures LLP</span>
        <span className="auth-footer-sep">·</span>
        <a
          href="/login/portals/erm-privacy.html"
          target="_blank"
          rel="noopener noreferrer"
          className="auth-footer-link"
        >
          Privacy Policy
        </a>
      </footer>
    </div>
  </PortalPage>
);

// The page inside is rebuilt for every sign-in, so no figures of a previous person remain.
export function ErmGate({ children }) {
  const s = useErmSession(), token = s?.token;
  useEffect(() => { if (token) refreshErm(); }, [token]);
  return s ? <div className="erm-scope" key={token}>{children}</div> : ermPortal.direct() ? <Opening portal={ermPortal} name="ERM" /> : <ErmLogin />;
}
