// The sign-in of a connected department portal, shown in place of the module until someone has
// signed in there: the login page of that portal, as it is in the original.
import { DEPARTMENTS, signIns, needsSignIn } from '../lib/department.js'
import { formDialog } from '../lib/dialog.jsx'
import { refreshLive } from '../live/useLive.js'
import { getUser } from '../lib/auth.js'
import { savedSalesRole } from '../lib/role.js'
import { toast } from '../lib/toast.jsx'
import Opening from './Opening.jsx'
import DesignLogin from '../pages/login/Design.jsx'
import ProcurementLogin from '../pages/login/Procurement.jsx'
import ExecutionLogin from '../pages/login/Execution.jsx'
import SalesLogin from '../pages/login/Sales.jsx'

const holds = (role) => [...(getUser()?.access || []), ...(getUser()?.more || [])].some((a) => a.role === role)
const roleFor = (id) => DEPARTMENTS[id].roles.find(holds) || DEPARTMENTS[id].roles[0]
// Sales has a portal, with its own login page, for each role. People get the one of the role they
// have in Master CRM, or of the one they chose when they hold several.
function salesRole() {
  const { roles } = DEPARTMENTS.sales, all = getUser()?.isSuperAdmin, saved = savedSalesRole()
  return roles.includes(saved) && (all || holds(saved)) ? saved : all ? 'Sales Head' : roleFor('sales')
}

export default function PortalLogin({ id }) {
  if (signIns[id].direct()) return <Opening portal={signIns[id]} name={DEPARTMENTS[id].name} />
  return id === 'design' ? <DesignLogin /> : id === 'procurement' ? <ProcurementLogin /> : id === 'execution' ? <ExecutionLogin /> : <SalesLogin role={salesRole()} />
}

// Orders reach Execution through the Sales Portal, which has logins of its own.
const signInToSalesPortal = () => formDialog({
  title: 'Sign in to Sales Portal', submitLabel: 'Sign in', message: 'Use the login you already have in the Sales Portal.', values: { role: roleFor('handover') },
  fields: [{ k: 'role', label: 'Role', type: 'select', options: DEPARTMENTS.handover.roles, required: true }, { k: 'userId', label: DEPARTMENTS.handover.login, required: true }, { k: 'password', label: 'Password', type: 'password', required: true }],
  onSubmit: async (v) => { await signIns.handover.login(v); refreshLive(); toast('Signed in to Sales Portal') },
})
export function HandoverSignIn() {
  signIns.handover.use() // hides itself after signing in
  if (!needsSignIn('handover') || signIns.handover.direct()) return null
  return (
    <div className="review-note" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
      <span>Orders are sent to Execution, Procurement and Design through the Sales Portal. Sign in to it to send them and to see their status.</span><button type="button" className="btn sm" onClick={signInToSalesPortal}>Sign in to Sales Portal</button>
    </div>
  )
}
