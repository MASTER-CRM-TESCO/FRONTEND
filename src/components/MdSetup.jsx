// Shown to a Managing Director in place of an employee login page while this module's login for them
// has not been set on the server. The backend names what is missing.
import { Link } from 'react-router-dom'
import Icon from '../lib/icons.jsx'

const HEAD = { design: 'Design Head', procurement: 'Purchase Head', execution: 'Execution Head', sales: 'Sales Head' }

export default function MdSetup({ id, name, email, missing }) {
  return (
    <div className="panel">
      <div className="empty" style={{ maxWidth: 560, margin: '0 auto' }}>
        <Icon name="alert" size={30} />
        <p><b>{name} is not set up for your login yet.</b></p>
        <p>{HEAD[id] ? `It needs a ${HEAD[id]} account in ${name} with your name and ${email}. ` : ''}Then these settings are needed in Render, under Environment:</p>
        <p style={{ overflowWrap: 'anywhere' }}><b>{missing.join(', ')}</b></p>
        <p>After that it opens with your Master CRM login only.</p>
        <Link className="btn sm" to={`/${id}?signin`}>Sign in to {name} for now</Link>
      </div>
    </div>
  )
}
