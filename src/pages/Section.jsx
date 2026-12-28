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
import DesignApprovals from './DesignApprovals.jsx'
import DesignHeadFeedback from './DesignHeadFeedback.jsx'
import DesignFileManager from './DesignFileManager.jsx'
import DesignAssignedTasks from './DesignAssignedTasks.jsx'
import AccountPage from './AccountPage.jsx'
import ExecutionWorkSchedule from './ExecutionWorkSchedule.jsx'
import ExecutionProjects from './ExecutionProjects.jsx'
import ExecutionTeamDashboard from './ExecutionTeamDashboard.jsx'
import ExecutionSubmitUpdate from './ExecutionSubmitUpdate.jsx'
import ExecutionReports from './ExecutionReports.jsx'
import ExecutionTeam from './ExecutionTeam.jsx'
import ExecutionAlerts from './ExecutionAlerts.jsx'
import { ErmGate, ErmAttendance, ErmLeave, ErmAllowance, ErmPayslip, ErmNotifications, ErmComplaint, ErmManagerAccess, ErmProfile } from './ErmPages.jsx'
import { HrmsGate, HrmsEmployees, HrmsDepartment, HrmsDesignation, HrmsManagers, HrmsAccess, HrmsAttendanceRequests, HrmsAllowance, HrmsPayroll, HrmsAttendance, HrmsLeave, HrmsApprovals, HrmsAssets, HrmsAnnouncements, HrmsComplaint, HrmsReports, HrmsSettings, HrmsNewEmployee, HrmsLiveTracking, HrmsDailyRoutes } from './HrmsPages.jsx'
import { ProcVendors, ProcFabricators, ProcProjects, ProcPurchaseOrders, ProcMaterialRequests, ProcSalesHandovers, ProcDeliveryChallan, ProcPaymentProgress } from './ProcurementPages.jsx'
import IndividualAccounts, { ActivityHistory } from './IndividualAccounts.jsx'
import { canViewAccounts } from '../lib/role.js'
import { useViewed } from '../lib/viewing.js'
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
  const key = `${moduleId}/${section}`, seen = useViewed(moduleId)

  // The list closes as soon as an account is open: the page is then that employee's dashboard.
  if (section === 'view-individual-accounts' && canViewAccounts(moduleId) && !seen) return <IndividualAccounts key={key} id={moduleId} />
  if (section === 'activity-history' && seen) return <ActivityHistory key={key} id={moduleId} />
  // Forms are not part of an account that is only viewed.
  if (seen && (FORMS[moduleId]?.[section] || section === 'submit-update')) return <Navigate to={'/' + moduleId} replace />

  if (moduleId === 'sales' && section === 'team-logins') return <TeamAccounts key={key} moduleId="sales" title="Account Management" sub="Create and manage Sales Manager and Coordinator login accounts"
    roles={['Sales Manager', 'Sales Coordinator']} tabs={[['Manager Accounts', 'Sales Manager'], ['Coordinator Accounts', 'Sales Coordinator']]} />
  if (moduleId === 'sales' && section === 'appointments') return <SalesAppointments key={key} />
  if (moduleId === 'sales' && section === 'notifications') return <SalesNotifications key={key} />
  if (moduleId === 'sales' && section === 'settings') return <SalesSettings key={key} />
  if (moduleId === 'sales' && section === 'approvals') return <SalesApprovals key={key} />
  if (moduleId === 'design' && section === 'notifications') return <DesignNotifications key={key} />
  if (moduleId === 'design' && section === 'team-accounts') return <TeamAccounts key={key} moduleId="design" title="Team Accounts" sub="Create and manage Design Team login credentials." roles={['Design Team', 'Design Head']}
    designations={['Design Engineer', 'Structural Design Engineer', 'Structural Engineer']} onWork={(u) => nav(`/design/design-team?name=${encodeURIComponent(u.name)}`)} />
  if (moduleId === 'design' && section === 'design-team') return <DesignTeam key={key} />
  if (moduleId === 'design' && section === 'pending-approvals') return <DesignApprovals key={key} />
  if (moduleId === 'design' && section === 'head-feedback') return <DesignHeadFeedback key={key} />
  if (moduleId === 'design' && section === 'file-manager') return <DesignFileManager key={key} />
  if (moduleId === 'design' && section === 'assigned-tasks') return <DesignAssignedTasks key={key} />
  if (moduleId === 'execution' && section === 'team-logins') return <ExecutionTeam key={key} />
  if (moduleId === 'execution' && section === 'projects') return <ExecutionProjects key={key} />
  if (moduleId === 'execution' && section === 'my-sites') return <ExecutionTeamDashboard key={key} />
  if (moduleId === 'execution' && section === 'submit-update') return <ExecutionSubmitUpdate key={key} />
  if (moduleId === 'execution' && (section === 'my-updates' || section === 'daily-reports')) return <ExecutionReports key={key} all={section === 'daily-reports'} />
  if (moduleId === 'execution' && section === 'alerts') return <ExecutionAlerts key={key} />
  if (moduleId === 'execution' && section === 'work-schedule') return <ExecutionWorkSchedule key={key} />
  if (moduleId === 'execution' && section === 'account') return <AccountPage key={key} />
  if (moduleId === 'erm' && section === 'attendance') return <ErmGate key={key}><ErmAttendance /></ErmGate>
  if (moduleId === 'erm' && section === 'leave-management') return <ErmGate key={key}><ErmLeave /></ErmGate>
  if (moduleId === 'erm' && section === 'allowance') return <ErmGate key={key}><ErmAllowance /></ErmGate>
  if (moduleId === 'erm' && section === 'payslip') return <ErmGate key={key}><ErmPayslip /></ErmGate>
  if (moduleId === 'erm' && section === 'notifications') return <ErmGate key={key}><ErmNotifications /></ErmGate>
  if (moduleId === 'erm' && section === 'raise-complaint') return <ErmGate key={key}><ErmComplaint /></ErmGate>
  if (moduleId === 'erm' && section === 'manager-access') return <ErmGate key={key}><ErmManagerAccess /></ErmGate>
  if (moduleId === 'erm' && section === 'profile') return <ErmGate key={key}><ErmProfile /></ErmGate>
  if (moduleId === 'hrms' && section === 'employees') return <HrmsGate key={key}><HrmsEmployees /></HrmsGate>
  if (moduleId === 'hrms' && section === 'department') return <HrmsGate key={key}><HrmsDepartment /></HrmsGate>
  if (moduleId === 'hrms' && section === 'designation') return <HrmsGate key={key}><HrmsDesignation /></HrmsGate>
  if (moduleId === 'hrms' && section === 'manager') return <HrmsGate key={key}><HrmsManagers /></HrmsGate>
  if (moduleId === 'hrms' && section === 'access-management') return <HrmsGate key={key}><HrmsAccess /></HrmsGate>
  if (moduleId === 'hrms' && section === 'attendance-requests') return <HrmsGate key={key}><HrmsAttendanceRequests /></HrmsGate>
  if (moduleId === 'hrms' && section === 'allowance') return <HrmsGate key={key}><HrmsAllowance /></HrmsGate>
  if (moduleId === 'hrms' && section === 'payroll') return <HrmsGate key={key}><HrmsPayroll /></HrmsGate>
  if (moduleId === 'hrms' && section === 'attendance') return <HrmsGate key={key}><HrmsAttendance /></HrmsGate>
  if (moduleId === 'hrms' && section === 'leave-permission') return <HrmsGate key={key}><HrmsLeave /></HrmsGate>
  if (moduleId === 'hrms' && section === 'approvals') return <HrmsGate key={key}><HrmsApprovals /></HrmsGate>
  if (moduleId === 'hrms' && section === 'assets') return <HrmsGate key={key}><HrmsAssets /></HrmsGate>
  if (moduleId === 'hrms' && section === 'announcements') return <HrmsGate key={key}><HrmsAnnouncements /></HrmsGate>
  if (moduleId === 'hrms' && section === 'complaint-register') return <HrmsGate key={key}><HrmsComplaint /></HrmsGate>
  if (moduleId === 'hrms' && section === 'reports') return <HrmsGate key={key}><HrmsReports /></HrmsGate>
  if (moduleId === 'hrms' && section === 'settings') return <HrmsGate key={key}><HrmsSettings /></HrmsGate>
  if (moduleId === 'hrms' && section === 'new-employee') return <HrmsGate key={key}><HrmsNewEmployee /></HrmsGate>
  if (moduleId === 'hrms' && section === 'live-tracking') return <HrmsGate key={key}><HrmsLiveTracking /></HrmsGate>
  if (moduleId === 'hrms' && section === 'daily-routes') return <HrmsGate key={key}><HrmsDailyRoutes /></HrmsGate>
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
