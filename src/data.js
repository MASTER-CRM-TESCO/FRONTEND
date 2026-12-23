// Module registry + dashboard data. Nav sections mirror the real Tesco portals.
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const MODULES = {
  sales: {
    name: 'Sales CRM', short: 'Sales', icon: 'trend', accent: '#4f46e5', soft: 'rgba(79,70,229,.12)',
    desc: 'Leads, pipeline, quotations, order handovers and payment collection.',
    stats: [['105', 'Leads'], ['₹28.6Cr', 'Pipeline'], ['38%', 'Win rate']], badge: '105',
    nav: ['Dashboard', 'Lead Management', 'Sales Pipeline', 'Appointments', 'Quotations', 'Order Confirmation', 'Payment Collection', 'Approvals', 'Team & Logins', 'Notifications', 'Settings'],
    metrics: [
      { grad: 'orange', icon: 'lead', val: '105', label: 'Total Leads', sub: '68 unassigned' },
      { grad: 'blue', icon: 'trend', val: '₹28.6 Cr', label: 'Pipeline', sub: '23 open deals' },
      { grad: 'teal', icon: 'check', val: '1', label: 'Order Confirmed', sub: 'this month' },
      { grad: 'green', icon: 'quote', val: '6', label: 'Quotation Sent', sub: '4 pending · 2 approved' },
    ],
    fin: [
      { label: 'Total Collected', val: '₹1.28 L', sub: 'received', color: '#16a34a' },
      { label: 'Pending Payments', val: '₹0', sub: 'awaiting clearance', color: '#2563eb', pct: 0 },
      { label: 'Overdue Payments', val: '₹0', sub: 'past due', color: '#ef4444', pct: 0 },
    ],
  },
  design: {
    name: 'Design CRM', short: 'Design', icon: 'compass', accent: '#7c3aed', soft: 'rgba(124,58,237,.12)',
    desc: 'Design requirements, drawings, revisions, approvals and file submittals.',
    stats: [['14', 'Active'], ['6', 'Review'], ['48', 'Approved']], badge: '14',
    nav: ['Dashboard', 'Design Requests', 'Design Team', 'Pending Approvals', 'Documents', 'Assigned Tasks', 'Head Feedback', 'Notifications', 'Team Accounts'],
    metrics: [
      { grad: 'orange', icon: 'ruler', val: '7', label: 'Assigned Design', sub: 'needs drafting' },
      { grad: 'blue', icon: 'clock', val: '5', label: 'In Progress', sub: 'on the board' },
      { grad: 'teal', icon: 'doc', val: '6', label: 'Waiting Review', sub: 'submittals sent' },
      { grad: 'green', icon: 'check', val: '48', label: 'Approved', sub: 'release to site' },
    ],
    fin: [
      { label: 'Billable Designs', val: '₹18.4 L', sub: 'active briefs', color: '#16a34a' },
      { label: 'Approved Value', val: '₹12.2 L', sub: '66% signed off', color: '#2563eb', pct: 66 },
      { label: 'Pending Value', val: '₹6.2 L', sub: 'in review', color: '#f59e0b', pct: 34 },
    ],
  },
  execution: {
    name: 'Execution CRM', short: 'Exec', icon: 'build', accent: '#2563eb', soft: 'rgba(37,99,235,.12)',
    desc: 'Sites, daily updates, material requests, work schedules and handovers.',
    stats: [['42', 'Sites'], ['128', 'Updates'], ['8', 'Delayed']], badge: '42',
    nav: ['Dashboard', 'Projects', 'Team & Logins', 'Daily Reports', 'Handovers', 'Material Requests', 'My Sites', 'Submit Update', 'My Updates', 'Design Requests', 'Work Schedule', 'My Account', 'Alerts'],
    metrics: [
      { grad: 'orange', icon: 'build', val: '42', label: 'Active Sites', sub: '8 near handover' },
      { grad: 'blue', icon: 'activity', val: '128', label: 'Updates Today', sub: 'from 36 engineers' },
      { grad: 'teal', icon: 'box', val: '12', label: 'Materials Pending', sub: '₹4.2 Cr' },
      { grad: 'green', icon: 'check', val: '34', label: 'On Track', sub: '81% of sites' },
    ],
    fin: [
      { label: 'Project Value', val: '₹42.0 Cr', sub: '42 live sites', color: '#16a34a' },
      { label: 'Billed to Date', val: '₹26.0 Cr', sub: '62% invoiced', color: '#2563eb', pct: 62 },
      { label: 'Pending Billing', val: '₹16.0 Cr', sub: 'outstanding', color: '#f59e0b', pct: 38 },
    ],
  },
  hrms: {
    name: 'HRMS', short: 'HRMS', icon: 'users', accent: '#0d9488', soft: 'rgba(13,148,136,.12)',
    desc: 'Employees, payroll, attendance, allowance, live tracking and assets.',
    stats: [['128', 'Staff'], ['96%', 'Present'], ['₹41.2L', 'Payroll']], badge: '128',
    nav: ['Dashboard', 'Employees', 'New Employee', 'Department', 'Designation', 'Payroll', 'Allowance', 'Attendance', 'Leave & Permission', 'Approvals', 'Reports', 'Live Tracking', 'Daily Routes', 'Announcements', 'Complaint Register', 'Assets', 'Settings'],
    metrics: [
      { grad: 'orange', icon: 'users', val: '128', label: 'Total Employees', sub: '6 departments' },
      { grad: 'blue', icon: 'check', val: '123', label: 'Present Today', sub: '96% attendance' },
      { grad: 'teal', icon: 'sun', val: '5', label: 'On Leave', sub: '2 pending' },
      { grad: 'green', icon: 'tie', val: '7', label: 'Open Positions', sub: '4 in interview' },
    ],
    fin: [
      { label: 'Payroll Processed', val: '₹41,20,000', sub: 'December 2026', color: '#16a34a' },
      { label: 'Reimbursements', val: '₹1,24,500', sub: '8 claims settled', color: '#2563eb', pct: 60 },
      { label: 'Pending Approvals', val: '₹32,000', sub: '5 items awaiting', color: '#f59e0b', pct: 20 },
    ],
  },
  erm: {
    name: 'ERP / ERM', short: 'ERM', icon: 'layers', accent: '#4caa17', soft: 'rgba(76,170,23,.12)',
    desc: 'Employee self-service — attendance, leave, allowance, payslip and manager access.',
    stats: [['54', 'Users'], ['82%', 'Util.'], ['5', 'Pending']], badge: '54',
    nav: ['Dashboard', 'Attendance', 'Leave Management', 'Allowance', 'Payslip', 'Notifications', 'Raise Complaint', 'Manager Access', 'Profile'],
    metrics: [
      { grad: 'orange', icon: 'layers', val: '54', label: 'Resources', sub: 'allocated' },
      { grad: 'blue', icon: 'check', val: '19', label: 'Present (month)', sub: 'this cycle' },
      { grad: 'teal', icon: 'sun', val: '0', label: 'On Leave', sub: 'today' },
      { grad: 'green', icon: 'wallet', val: '₹3,988', label: 'Allowance Due', sub: 'pending approval' },
    ],
    fin: [
      { label: 'Working Hours', val: '05:50', sub: 'today', color: '#16a34a' },
      { label: 'Allowance Claimed', val: '₹3,988', sub: 'this month', color: '#2563eb', pct: 45 },
      { label: 'Payslip', val: 'Dec 2026', sub: 'available after month end', color: '#f59e0b', pct: 0 },
    ],
  },
  procurement: {
    name: 'Procurement', short: 'Procure', icon: 'cart', accent: '#4f46e5', soft: 'rgba(79,70,229,.12)',
    desc: 'Vendors, fabricators, purchase orders, material requests and payments.',
    stats: [['416', 'POs'], ['50', 'Vendors'], ['₹5.09L', 'Due']], badge: '416',
    nav: ['Dashboard', 'Vendors', 'Fabricators', 'Projects', 'Purchase Orders', 'Material Requests', 'Sales Handovers', 'Delivery Challan', 'Payment Progress'],
    metrics: [
      { grad: 'orange', icon: 'receipt', val: '416', label: 'Total POs', sub: '₹1.93 Cr value' },
      { grad: 'blue', icon: 'box', val: '18', label: 'Material Requests', sub: 'from Execution' },
      { grad: 'teal', icon: 'vendor', val: '50', label: 'Vendors', sub: '12 fabricators' },
      { grad: 'purple', icon: 'wallet', val: '₹5.89 Cr', label: 'Outstanding', sub: 'client payments' },
    ],
    fin: [
      { label: 'Total Order Value', val: '₹10.96 Cr', sub: 'all projects', color: '#16a34a' },
      { label: 'Total Received', val: '₹5.07 Cr', sub: '46% collected', color: '#2563eb', pct: 46 },
      { label: 'Outstanding', val: '₹5.89 Cr', sub: '15 not received', color: '#ef4444', pct: 54 },
    ],
  },
}

export const ORDER = ['sales', 'design', 'execution', 'hrms', 'erm', 'procurement']

export const navIcons = {
  'Dashboard':'grid','Lead Management':'lead','Sales Pipeline':'trend','Appointments':'cal','Quotations':'quote',
  'Order Confirmation':'folder','Payment Collection':'wallet','Notifications':'bell','Settings':'gear',
  'Assigned Tasks':'ruler','Head Feedback':'shield','File Manager':'folder',
  'Design Team':'people','Pending Approvals':'check','Documents':'doc','Team Accounts':'people',
  'Projects':'build','My Account':'id',
  'My Sites':'grid','Submit Update':'plus','My Updates':'doc','Alerts':'bell','Leave Management':'sun',
  'Projects / Sites':'build','Daily Updates':'activity','Material Requests':'box','Work Schedule':'cal',
  'Handovers':'hand','Daily Reports':'doc','Team & Logins':'people','Design Requests':'ruler',
  'Employees':'people','New Employee':'plus','Department':'org','Designation':'tie',
  'Employees':'people','Payroll':'wallet','Allowance':'receipt','Attendance':'clock','Reports':'chart',
  'Leave & Permission':'sun','Approvals':'check',
  'Live Tracking':'pin','Daily Routes':'route','Announcements':'bell','Complaint Register':'doc','Assets':'cube',
  'Leave':'sun','Payslip':'wallet','Raise Complaint':'shield','Manager Access':'people','Profile':'id',
  'Vendors':'vendor','Fabricators':'wrench','Projects':'build','Purchase Orders':'receipt',
  'Sales Handovers':'hand','Delivery Challan':'truck','Payment Progress':'money',
}
