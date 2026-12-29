// The login page of the original Execution Portal (pages/Login.jsx), copied as it is. The portal
// checks the login; Master CRM keeps no password.
import { useState } from 'react';
import css from './css/execution.css?inline';
import { execution as icons } from './icons.jsx';
import PortalPage from './PortalPage.jsx';
import { useHere } from './useHere.js';
import { signIns } from '../../lib/department.js';
import { refreshLive } from '../../live/useLive.js';

const { ShieldCheck, AtSign, Eye, EyeOff, CheckCircle2 } = icons;
const ROLES = { head: 'Execution Head', engineer: 'Execution Team' };

const FEATURES = ['Project Assignment', 'Daily Site Updates', 'Site Visit Photos', 'Material Tracking', 'Progress Reports'];

function SitePhoto() {
  return (
    <figure className="site-photo">
      <img src="/login/portals/execution-site.jpg" alt="Steel structure under construction with tower cranes" />
      <figcaption>
        <span className="sp-dot" /> Live site progress
        <small>Daily updates · Photos · Material status</small>
      </figcaption>
    </figure>
  );
}

export default function ExecutionLogin() {
  const here = useHere();
  const [f, setF] = useState({ role: 'engineer', username: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await signIns.execution.login({ role: ROLES[f.role], userId: f.username, password: f.password }, remember);
      refreshLive();
    } catch (ex) { if (here.current) setErr(ex.message); } finally { if (here.current) setBusy(false); }
  };

  return (
    <PortalPage css={css} background="#f8fafc" fonts="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap">
    <div className="auth">
      <div className="auth-main">
        <section className="auth-hero">
          <div className="auth-brand"><img data-home src="/login/portals/tesco-logo.png" alt="Tesco Structures" /></div>
          <h1>Execution,<br />Tracked from Every Site</h1>
          <p>Assign sites to your team, collect daily updates with photos and track material — one clear workspace from assignment to completion.</p>
          <SitePhoto />
          <ul className="auth-feat">
            {FEATURES.map((t) => <li key={t}><CheckCircle2 size={16} /> {t}</li>)}
          </ul>
        </section>

        <section className="auth-card">
          <img className="auth-card-logo" data-home src="/login/portals/tesco-logo.png" alt="Tesco Structures" />
          <h2>Welcome Back <span className="wave">👋</span></h2>
          <p>Sign in to continue to the Execution portal.</p>
          <form onSubmit={submit}>
            {err ? <div className="alert error">{err}</div> : null}
            <label className="field">
              <span className="label">Role</span>
              <div className="ifield">
                <select className="role-select" value={f.role} onChange={set('role')}>
                  <option value="head">Execution Head</option>
                  <option value="engineer">Execution Team</option>
                </select>
                <ShieldCheck size={16} />
              </div>
            </label>
            <label className="field">
              <span className="label">Username / Employee ID</span>
              <div className="ifield"><input value={f.username} onChange={set('username')} placeholder="e.g. sathish or EMP001" autoCapitalize="none" name="execution-user" autoComplete="section-execution username" required /><AtSign size={16} /></div>
            </label>
            <label className="field">
              <span className="label">Password</span>
              <div className="ifield">
                <input type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} placeholder="Enter password" name="execution-password" autoComplete="section-execution current-password" required />
                <button type="button" className="eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </label>
            <label className="check small"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember Me</label>
            <button className="btn primary block lg" disabled={busy || !f.username || !f.password}>{busy ? 'Please wait…' : 'Login to Dashboard'}</button>
            <a className="auth-privacy" href="/login/portals/execution-privacy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
          </form>
        </section>
      </div>
      <footer className="auth-foot">
        <div className="auth-foot-in">
          <span>© {new Date().getFullYear()} Tesco Structures · Execution Portal. All rights reserved.</span>
          <span>Credentials are issued by the Execution Head</span>
        </div>
      </footer>
    </div>
    </PortalPage>
  );
}
