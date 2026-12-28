// Module registry + dashboard data. Nav sections mirror the real Tesco portals.
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const MODULES = {
  sales: {
    name: 'Sales CRM', short: 'Sales', icon: 'trend', accent: '#4f46e5', soft: 'rgba(79,70,229,.12)',
    desc: 'Leads, pipeline, quotations, order handovers and payment collection.',
    stats: ['Leads', 'Pipeline', 'Win rate'], // figures come from /api/overview
    nav: ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Approvals', 'Team & Logins', 'Notifications', 'Settings'],
  },
  design: {
    name: 'Design CRM', short: 'Design', icon: 'compass', accent: '#7c3aed', soft: 'rgba(124,58,237,.12)',
    desc: 'Design requirements, drawings, revisions, approvals and file submittals.',
    stats: ['Active', 'Review', 'Approved'], // figures come from /api/overview
    nav: ['Dashboard', 'Design Requests', 'Design Team', 'Pending Approvals', 'Documents', 'Assigned Tasks', 'Head Feedback', 'File Manager', 'Notifications', 'Team Accounts'],
  },
  execution: {
    name: 'Execution CRM', short: 'Exec', icon: 'build', accent: '#2563eb', soft: 'rgba(37,99,235,.12)',
    desc: 'Sites, daily updates, material requests, work schedules and handovers.',
    stats: ['Sites', 'Updates', 'Delayed'], // figures come from /api/overview
    nav: ['Dashboard', 'Projects', 'Team & Logins', 'Daily Reports', 'Handovers', 'Material Requests', 'My Sites', 'Submit Update', 'My Updates', 'Design Requests', 'Work Schedule', 'Account', 'Alerts'],
  },
  hrms: {
    name: 'HRMS', short: 'HRMS', icon: 'users', accent: '#0d9488', soft: 'rgba(13,148,136,.12)',
    desc: 'Employees, payroll, attendance, allowance, live tracking and assets.',
    stats: ['Staff', 'Present', 'Payroll'], // figures come from /api/overview
    nav: ['Dashboard', 'Employees', 'New Employee', 'Access Management', 'Department', 'Designation', 'Manager', 'Payroll', 'Allowance', 'Attendance', 'Leave & Permission', 'Approvals', 'Attendance Requests', 'Reports', 'Live Tracking', 'Daily Routes', 'Announcements', 'Complaint Register', 'Assets', 'Settings'],
  },
  erm: {
    name: 'ERP / ERM', short: 'ERM', icon: 'layers', accent: '#4caa17', soft: 'rgba(76,170,23,.12)',
    desc: 'Employee self-service — attendance, leave, allowance, payslip and manager access.',
    stats: ['Present', 'Absent', 'Pending'], // figures come from /api/erm/stats, after signing in to ERM
    nav: ['Dashboard', 'Attendance', 'Leave Management', 'Allowance', 'Payslip', 'Notifications', 'Raise Complaint', 'Manager Access', 'Profile'],
  },
  procurement: {
    name: 'Procurement', short: 'Procure', icon: 'cart', accent: '#4f46e5', soft: 'rgba(79,70,229,.12)',
    desc: 'Vendors, fabricators, purchase orders, material requests and payments.',
    stats: ['POs', 'Vendors', 'Due'], // figures come from /api/overview
    nav: ['Dashboard', 'Vendors', 'Fabricators', 'Projects', 'Purchase Orders', 'Material Requests', 'Sales Handovers', 'Delivery Challan', 'Payment Progress'],
  },
}

export const ORDER = ['sales', 'design', 'execution', 'hrms', 'erm', 'procurement']

export const navIcons = {
  'View Individual Accounts':'people','Activity History':'activity',
  'Dashboard':'grid','Lead Management':'lead','Sales Pipeline':'trend','Appointments':'cal','Quotations':'quote',
  'Order Confirmation':'folder','Payment Collection':'wallet','Notifications':'bell','Settings':'gear',
  'Assigned Tasks':'ruler','Head Feedback':'shield','File Manager':'folder',
  'Design Team':'people','Pending Approvals':'check','Documents':'doc','Team Accounts':'people',
  'Projects':'build','Account':'id',
  'My Sites':'grid','Submit Update':'plus','My Updates':'doc','Alerts':'bell','Leave Management':'sun',
  'Projects / Sites':'build','Daily Updates':'activity','Material Requests':'box','Work Schedule':'cal',
  'Handovers':'hand','Daily Reports':'doc','Team & Logins':'people','Design Requests':'ruler',
  'Employees':'people','New Employee':'plus','Department':'org','Designation':'tie',
  'Employees':'people','Payroll':'wallet','Allowance':'receipt','Attendance':'clock','Reports':'chart',
  'Leave & Permission':'sun','Approvals':'check','Attendance Requests':'clock','Access Management':'shield','Manager':'people',
  'Live Tracking':'pin','Daily Routes':'route','Announcements':'bell','Complaint Register':'doc','Assets':'cube',
  'Leave':'sun','Payslip':'wallet','Raise Complaint':'shield','Manager Access':'people','Profile':'id',
  'Vendors':'vendor','Fabricators':'wrench','Projects':'build','Purchase Orders':'receipt',
  'Sales Handovers':'hand','Delivery Challan':'truck','Payment Progress':'money',
}
