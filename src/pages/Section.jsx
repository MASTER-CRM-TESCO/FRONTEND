import { useParams, useNavigate, Navigate } from 'react-router-dom'
import ListPage from '../components/ListPage.jsx'
import FormPage from '../components/FormPage.jsx'
import TeamAccounts from '../components/TeamAccounts.jsx'
import salesLists from '../lists/sales.jsx'
import salesForms from '../forms/sales.js'
import designLists from '../lists/design.jsx'
import designForms from '../forms/design.js'
import executionLists from '../lists/execution.jsx'
import executionForms from '../forms/execution.js'
import DesignNotifications from './DesignNotifications.jsx'
import DesignTeam from './DesignTeam.jsx'
import DesignAssignedTasks from './DesignAssignedTasks.jsx'
import AccountPage from './AccountPage.jsx'
import ExecutionWorkSchedule from './ExecutionWorkSchedule.jsx'
import ExecutionProjects from './ExecutionProjects.jsx'
import ExecutionTeamDashboard from './ExecutionTeamDashboard.jsx'
import ExecutionSubmitUpdate from './ExecutionSubmitUpdate.jsx'
import ExecutionMyUpdates from './ExecutionMyUpdates.jsx'
import ExecutionAlerts from './ExecutionAlerts.jsx'
import { ErmAttendance, ErmLeave, ErmAllowance, ErmPayslip, ErmNotifications, ErmComplaint, ErmManagerAccess, ErmProfile } from './ErmPages.jsx'
import { HrmsEmployees, HrmsDepartment, HrmsDesignation, HrmsAllowance, HrmsPayroll, HrmsAttendance, HrmsLeave, HrmsApprovals, HrmsAssets, HrmsAnnouncements, HrmsComplaint, HrmsReports, HrmsSettings, HrmsNewEmployee, HrmsLiveTracking, HrmsDailyRoutes } from './HrmsPages.jsx'
import { ProcVendors, ProcFabricators, ProcProjects, ProcPurchaseOrders, ProcMaterialRequests, ProcSalesHandovers, ProcDeliveryChallan, ProcPaymentProgress } from './ProcurementPages.jsx'
import SalesAppointments from './SalesAppointments.jsx'
import SalesNotifications from './SalesNotifications.jsx'
import SalesSettings from './SalesSettings.jsx'
import SalesApprovals from './SalesApprovals.jsx'


// Pages described by a config: { module: { section: config } }
const LISTS = { sales: salesLists, design: designLists, execution: executionLists }
const FORMS = { sales: salesForms, design: designForms, execution: executionForms }

export default function Section() {
  const { moduleId, section } = useParams()
  const nav = useNavigate()
  const key = `${moduleId}/${section}`

  if (moduleId === 'sales' && section === 'team-logins') return <TeamAccounts key={key} moduleId="sales" title="Account Management" sub="Create and manage Sales Manager and Coordinator login accounts"
    roles={['Sales Manager', 'Sales Coordinator']} tabs={[['Manager Accounts', 'Sales Manager'], ['Coordinator Accounts', 'Sales Coordinator']]} />
  if (moduleId === 'sales' && section === 'appointments') return <SalesAppointments key={key} />
  if (moduleId === 'sales' && section === 'notifications') return <SalesNotifications key={key} />
  if (moduleId === 'sales' && section === 'settings') return <SalesSettings key={key} />
  if (moduleId === 'sales' && section === 'approvals') return <SalesApprovals key={key} />
  if (moduleId === 'design' && section === 'notifications') return <DesignNotifications key={key} />
  if (moduleId === 'design' && section === 'team-accounts') return <TeamAccounts key={key} moduleId="design" title="Team Accounts" sub="Create and manage Design Team login credentials." roles={['Design Team', 'Design Head']}
    designations={['PEB Detailer', 'Structural Engineer', 'Structural Design Engineer', 'Design Engineer', '3D Designer', 'Draughtsman']} onWork={(u) => nav(`/design/design-team?name=${encodeURIComponent(u.name)}`)} />
  if (moduleId === 'design' && section === 'design-team') return <DesignTeam key={key} />
  if (moduleId === 'design' && section === 'assigned-tasks') return <DesignAssignedTasks key={key} />
  if (moduleId === 'execution' && section === 'team-logins') return <TeamAccounts key={key} moduleId="execution" title="Team & Logins" sub="Create and manage login accounts for the execution team" roles={['Execution Team', 'Execution Head']}
    designations={['FABRICATION ENGINEER', 'TECHNO COMMERCIAL MANAGER', 'SENIOR SITE ENGINEER']} />
  if (moduleId === 'execution' && section === 'projects') return <ExecutionProjects key={key} />
  if (moduleId === 'execution' && section === 'my-sites') return <ExecutionTeamDashboard key={key} />
  if (moduleId === 'execution' && section === 'submit-update') return <ExecutionSubmitUpdate key={key} />
  if (moduleId === 'execution' && section === 'my-updates') return <ExecutionMyUpdates key={key} />
  if (moduleId === 'execution' && section === 'alerts') return <ExecutionAlerts key={key} />
  if (moduleId === 'execution' && section === 'work-schedule') return <ExecutionWorkSchedule key={key} />
  if (moduleId === 'execution' && section === 'account') return <AccountPage key={key} />
  if (moduleId === 'erm' && section === 'attendance') return <div className="erm-scope" key={key}><ErmAttendance /></div>
  if (moduleId === 'erm' && section === 'leave-management') return <div className="erm-scope" key={key}><ErmLeave /></div>
  if (moduleId === 'erm' && section === 'allowance') return <div className="erm-scope" key={key}><ErmAllowance /></div>
  if (moduleId === 'erm' && section === 'payslip') return <div className="erm-scope" key={key}><ErmPayslip /></div>
  if (moduleId === 'erm' && section === 'notifications') return <div className="erm-scope" key={key}><ErmNotifications /></div>
  if (moduleId === 'erm' && section === 'raise-complaint') return <div className="erm-scope" key={key}><ErmComplaint /></div>
  if (moduleId === 'erm' && section === 'manager-access') return <div className="erm-scope" key={key}><ErmManagerAccess /></div>
  if (moduleId === 'erm' && section === 'profile') return <div className="erm-scope" key={key}><ErmProfile /></div>
  if (moduleId === 'hrms' && section === 'employees') return <HrmsEmployees key={key} />
  if (moduleId === 'hrms' && section === 'department') return <HrmsDepartment key={key} />
  if (moduleId === 'hrms' && section === 'designation') return <HrmsDesignation key={key} />
  if (moduleId === 'hrms' && section === 'allowance') return <HrmsAllowance key={key} />
  if (moduleId === 'hrms' && section === 'payroll') return <HrmsPayroll key={key} />
  if (moduleId === 'hrms' && section === 'attendance') return <HrmsAttendance key={key} />
  if (moduleId === 'hrms' && section === 'leave-permission') return <HrmsLeave key={key} />
  if (moduleId === 'hrms' && section === 'approvals') return <HrmsApprovals key={key} />
  if (moduleId === 'hrms' && section === 'assets') return <HrmsAssets key={key} />
  if (moduleId === 'hrms' && section === 'announcements') return <HrmsAnnouncements key={key} />
  if (moduleId === 'hrms' && section === 'complaint-register') return <HrmsComplaint key={key} />
  if (moduleId === 'hrms' && section === 'reports') return <HrmsReports key={key} />
  if (moduleId === 'hrms' && section === 'settings') return <HrmsSettings key={key} />
  if (moduleId === 'hrms' && section === 'new-employee') return <HrmsNewEmployee key={key} />
  if (moduleId === 'hrms' && section === 'live-tracking') return <HrmsLiveTracking key={key} />
  if (moduleId === 'hrms' && section === 'daily-routes') return <HrmsDailyRoutes key={key} />
  if (moduleId === 'procurement' && section === 'vendors') return <ProcVendors key={key} />
  if (moduleId === 'procurement' && section === 'fabricators') return <ProcFabricators key={key} />
  if (moduleId === 'procurement' && section === 'projects') return <ProcProjects key={key} />
  if (moduleId === 'procurement' && section === 'purchase-orders') return <ProcPurchaseOrders key={key} />
  if (moduleId === 'procurement' && section === 'material-requests') return <ProcMaterialRequests key={key} />
  if (moduleId === 'procurement' && section === 'sales-handovers') return <ProcSalesHandovers key={key} />
  if (moduleId === 'procurement' && section === 'delivery-challan') return <ProcDeliveryChallan key={key} />
  if (moduleId === 'procurement' && section === 'payment-progress') return <ProcPaymentProgress key={key} />
  if (LISTS[moduleId]?.[section]) return <ListPage key={key} cfg={LISTS[moduleId][section]} />
  if (FORMS[moduleId]?.[section]) return <FormPage key={key} def={FORMS[moduleId][section]} />
  return <Navigate to={'/' + moduleId} replace />
}
