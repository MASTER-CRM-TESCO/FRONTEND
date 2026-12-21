import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Icon, { Logo } from '../lib/icons.jsx'
import { login } from '../lib/auth.js'

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const [u, setU] = useState('vimal')
  const [p, setP] = useState('')
  const dest = loc.state?.from || '/'

  function submit(e) {
    e.preventDefault()
    login()
    nav(dest, { replace: true })
  }

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-logo"><img src="/favicon.png" alt="Tesco" width="36" height="36" /></div>
        <h1>Tesco Master CRM</h1>
        <p className="auth-sub">Sign in to your enterprise workspace</p>

        <label className="auth-l">Username or Email</label>
        <div className="auth-inp"><Icon name="id" size={17} /><input value={u} onChange={e => setU(e.target.value)} placeholder="Username" /></div>

        <label className="auth-l">Password</label>
        <div className="auth-inp"><Icon name="lock" size={17} /><input type="password" value={p} onChange={e => setP(e.target.value)} placeholder="••••••••" /></div>

        <div className="auth-row">
          <label className="auth-check"><input type="checkbox" defaultChecked /> Remember me</label>
          <span className="link">Forgot password?</span>
        </div>

        <button className="btn pri auth-btn" type="submit">Sign in <Icon name="chev" size={16} color="#fff" /></button>

        <div className="auth-foot">Tesco Structures LLP · Secure access</div>
      </form>
    </div>
  )
}
