import { useState } from 'react'
import Icon from '../lib/icons.jsx'

function Toggle({ label, desc, on }) {
  const [v, setV] = useState(on)
  return (
    <div className="sst-tog">
      <div><p className="sst-tog-l">{label}</p>{desc && <p className="sst-tog-d">{desc}</p>}</div>
      <button className={'sst-switch' + (v ? ' on' : '')} onClick={() => setV(!v)} type="button"><span className="sst-knob" /></button>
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
  const [name, setName] = useState('Indhumathi T')
  const [email, setEmail] = useState('indhumathi@tescostructures.com')

  return (
    <div className="sst">
      <div className="sst-head">
        <h2>Settings</h2>
        <button className="sst-save"><Icon name="check" size={16} /> Save Changes</button>
      </div>

      <Section title="Profile Settings" icon="id">
        <div className="sst-grid">
          <div className="sst-field"><label>Full Name</label><input type="text" value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="sst-field"><label>Email Address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        </div>
      </Section>

      <Section title="Notification Preferences" icon="bell">
        <Toggle label="Email Notifications" desc="Receive daily summaries and critical alerts via email." on={true} />
        <Toggle label="SMS Alerts" desc="Get instant SMS for hot leads and urgent appointments." on={false} />
        <Toggle label="Browser Push Notifications" desc="Receive real-time updates while dashboard is open." on={true} />
      </Section>

      <Section title="CRM Workflow Settings" icon="tie">
        <div className="sst-field" style={{ marginBottom: 16 }}>
          <label>Default Lead Priority</label>
          <select><option>Medium Priority</option><option>Low Priority</option><option>High Priority</option></select>
        </div>
        <Toggle label="Auto-Assign Leads" desc="Automatically assign incoming leads based on manager availability." on={false} />
      </Section>

      <Section title="Account & Session" icon="shield">
        <div className="sst-session">
          <div><p className="sst-tog-l">Active Session</p><p className="sst-tog-d">You are currently logged in as {email}</p></div>
          <button className="sst-logout" type="button"><Icon name="logout" size={16} /> Logout</button>
        </div>
      </Section>
    </div>
  )
}
