import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { getUser, logout, refreshUser, useUser } from '../lib/auth.js'
import { api } from '../lib/api.js'
import { toast } from '../lib/toast.jsx'
import { pref, setPref } from '../lib/prefs.js'

// A switch that is saved with the account. Without `k` the feature has no service behind it yet.
function Toggle({ label, desc, k }) {
  useUser() // show the saved value as soon as it changes
  const v = k ? !!pref(k) : false
  return (
    <div className="sst-tog" style={k ? undefined : { opacity: 0.55 }}>
      <div><p className="sst-tog-l">{label}</p><p className="sst-tog-d">{desc}</p></div>
      <button className={'sst-switch' + (v ? ' on' : '')} disabled={!k} aria-pressed={v} aria-label={label} onClick={async () => { if (await setPref(k, !v)) toast(`${label} ${v ? 'turned off' : 'turned on'}`, 'info') }} type="button"><span className="sst-knob" /></button>
    </div>
  )
}

function Section({ title, icon, children }) {
  return (
    <div className="card sst-sec">
      <div className="sst-sec-h"><Icon name={icon} size={20} color="var(--acc)" /><h3>{title}</h3></div>
      {children}
    </div>
  )
}

export default function SalesSettings() {
  const [name, setName] = useState(getUser()?.name || '')
  const [email, setEmail] = useState(getUser()?.email || '')

  const [priority, setPriority] = useState(pref('leadPriority'))
  const [busy, setBusy] = useState(false)
  async function save() {
    if (!name.trim()) return toast('Full name is required', 'error')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast('Enter a valid email address', 'error')
    setBusy(true)
    try {
      await api.patch('/auth/profile', { name: name.trim(), email: email.trim() })
      if (priority !== pref('leadPriority')) await api.patch('/auth/preferences', { leadPriority: priority })
      await refreshUser(); toast('Settings saved')
    } catch (e) { toast(e.message, 'error') }
    setBusy(false)
  }

  return (
    <div className="sst">
      <div className="sst-head">
        <h2>Settings</h2>
        <button className="sst-save" onClick={save} disabled={busy}><Icon name="check" size={16} /> {busy ? 'Saving…' : 'Save Changes'}</button>
      </div>

      <Section title="Profile Settings" icon="id">
        <div className="sst-grid">
          <div className="sst-field"><label>Full Name</label><input type="text" value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="sst-field"><label>Email Address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        </div>
      </Section>

      <Section title="Notification Preferences" icon="bell">
        <Toggle label="Email Notifications" desc="Not available: no email service is connected to Master CRM." />
        <Toggle label="SMS Alerts" desc="Not available: no SMS service is connected to Master CRM." />
        <Toggle label="Browser Push Notifications" desc="Receive real-time updates while dashboard is open." k="browserAlerts" />
      </Section>

      <Section title="CRM Workflow Settings" icon="tie">
        <div className="sst-field" style={{ marginBottom: 16 }}>
          <label>Default Lead Priority</label>
          <select value={priority} onChange={e => setPriority(e.target.value)}><option>Medium Priority</option><option>Low Priority</option><option>High Priority</option></select>
        </div>
        <Toggle label="Auto-Assign Leads" desc="Not available: the assignment rule has not been defined." />
      </Section>

      <Section title="Account & Session" icon="shield">
        <div className="sst-session">
          <div><p className="sst-tog-l">Active Session</p><p className="sst-tog-d">You are currently logged in as {getUser()?.email}</p></div>
          <button className="sst-logout" type="button" onClick={logout}><Icon name="logout" size={16} /> Logout</button>
        </div>
      </Section>
    </div>
  )
}
