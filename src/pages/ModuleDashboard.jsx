import { useParams } from 'react-router-dom'
import { getSalesRole, getDesignRole, getExecRole } from '../lib/role.js'
import SalesDashboard from './SalesDashboard.jsx'
import DesignDashboard from './DesignDashboard.jsx'
import ExecutionDashboard from './ExecutionDashboard.jsx'
import { ErmDashboard } from './ErmPages.jsx'
import HrmsDashboard from './HrmsDashboard.jsx'
import ProcurementDashboard from './ProcurementPages.jsx'

export default function ModuleDashboard() {
  const { moduleId } = useParams()
  if (moduleId === 'sales') return <SalesDashboard key={getSalesRole()} />
  if (moduleId === 'design') return <DesignDashboard key={getDesignRole()} />
  if (moduleId === 'execution') return <ExecutionDashboard key={getExecRole()} />
  if (moduleId === 'erm') return <div className="erm-scope"><ErmDashboard /></div>
  if (moduleId === 'hrms') return <HrmsDashboard />
  if (moduleId === 'procurement') return <ProcurementDashboard />
  return <div className="placeholder"><h3>Module not found</h3></div>
}
