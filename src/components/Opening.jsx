// Shown to a Managing Director in place of a portal's sign-in, for the moment the backend needs to
// open the portal for them, or with the reason when the portal cannot be opened.
import { useState, useEffect } from 'react'
import { ListState } from './ListPage.jsx'

export default function Opening({ portal, name }) {
  const problem = portal.useProblem(), [slow, setSlow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t) }, [problem])
  return (
    <div className="panel">
      <ListState loading={!problem} error={problem} onRetry={portal.retry} text="" />
      {slow && !problem && <p role="status" className="page-sub" style={{ textAlign: 'center' }}>The {name} server is starting up. This can take up to a minute.</p>}
    </div>
  )
}
