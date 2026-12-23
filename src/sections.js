// Per-module/section page definitions. Cells: string | {av} | {tag,k} | {bar,c}
// kind: 'list' | 'form' | 'reports' | 'settings'
import { MODULES } from './data.js'
const A = n => ({ av: n })
const T = (text, k = 'gray') => ({ tag: text, k })
const B = (bar, c = '#4f46e5') => ({ bar, c })

export const SECTIONS = {
  /* ---------------- HRMS ---------------- */
  'hrms/employees': {
    kind: 'list', title: 'Employee Directory', sub: 'Manage and view all registered team members',
    tabs: [['All Employees', '62'], ['Active', '39'], ['Resigned', '23']],
    filters: ['All Departments', 'All Designations'], newLabel: 'Add Employee',
    cols: ['Employee', 'Emp ID', 'Dept & Role', 'Manager', 'Status', 'Action'],
    rows: [
      [A('Balasundharam'), 'TES072', 'Sales · BDE', A('Praveenraja P'), T('Active', 'green'), { link: 'Details · Edit' }],
      [A('Nantha Kumar'), 'TES071', 'Sales · BD Manager', A('Praveenraja P'), T('Active', 'green'), { link: 'Details · Edit' }],
      [A('Vijay Raghavan'), 'TES070', 'Sales · BD Manager', A('Praveenraja P'), T('Inactive', 'gray'), { link: 'Details · Edit' }],
      [A('Sathya'), 'TES069', 'Design · PEB Detailer', A('Karthick M'), T('Active', 'green'), { link: 'Details · Edit' }],
      [A('Haqikur Rahman'), 'TES074', 'Execution · Labour', A('Vimal Kumar'), T('Active', 'green'), { link: 'Details · Edit' }],
      [A('Saravanan'), 'TES067', 'Sales · Sales Head', A('Saleem'), T('Active', 'green'), { link: 'Details · Edit' }],
      [A('Kannan M'), 'TES063', 'Sales · BD Manager', A('Praveenraja P'), T('Terminated', 'red'), { link: 'Details · Edit' }],
    ],
  },
  'hrms/payroll': {
    kind: 'list', title: 'Payroll Management', sub: 'Manage Indian salaries, PF, TDS and distribution',
    filters: ['November 2026'], newLabel: 'Upload Report',
    cols: ['Employee', 'Pay Period', 'Monthly Salary', 'Payable', 'Status', 'Action'],
    rows: [
      [A('Balasundharam'), 'Nov 2026', '₹20,000', 'Report Not Uploaded', T('Pending', 'amber'), { link: 'Edit · Payslip' }],
      [A('Ilam parithi'), 'Nov 2026', '₹60,000', 'Report Not Uploaded', T('Pending', 'amber'), { link: 'Edit · Payslip' }],
      [A('Saravanan'), 'Nov 2026', '₹70,000', 'Report Not Uploaded', T('Pending', 'amber'), { link: 'Edit · Payslip' }],
      [A('Mohamed Thariq'), 'Nov 2026', '₹30,000', 'Report Not Uploaded', T('Pending', 'amber'), { link: 'Edit · Payslip' }],
    ],
  },
  'hrms/allowance': {
    kind: 'list', title: 'Allowance Approvals', sub: 'Petrol and travel allowance requests',
    tabs: [['Petrol', ''], ['Travel', '']],
    tiles: [['Total', '₹3,988.95'], ['Approved', '₹0'], ['Rejected', '₹0'], ['Pending', '₹3,988.95']],
    filters: ['All employees'], newLabel: 'Export',
    cols: ['Request ID', 'Employee', 'Route (From → To)', 'Distance', 'Claim', 'Manager', 'Status'],
    rows: [
      ['TES065', A('Megana B'), 'Check-in → Check-out', '2.17 km', '₹7.6', 'Awaiting', T('Awaiting Manager', 'amber')],
      ['TES072', A('Balasundharam'), 'Check-in → Check-out', '3.56 km', '₹12.46', 'Awaiting', T('Awaiting Manager', 'amber')],
      ['TES0104', A('Sadir Alam'), 'Check-in → Check-out', '26.77 km', '₹93.7', 'Awaiting', T('Awaiting Manager', 'amber')],
      ['LAB001', A('Qayum A'), 'Check-in → Check-out', '27.12 km', '₹94.92', 'Awaiting', T('Awaiting Manager', 'amber')],
    ],
  },
  'hrms/attendance': {
    kind: 'list', title: 'Attendance Management', sub: 'Daily logs — December 19, 2026',
    tiles: [['Present', '24'], ['Absent', '15'], ['Permission', '2'], ['Late', '4']],
    filters: ['December 2026'], newLabel: 'Export',
    cols: ['Employee', 'Role', 'Check In', 'Check Out', 'Hours', 'Status'],
    rows: [
      [A('Shekh Samim Alam'), 'Labour', '07:02 AM', '—', '0h', T('Present', 'green')],
      [A('Saravanan'), 'Sales Head', '08:39 AM', '—', '0h', T('Present', 'green')],
      [A('Praveenraja P'), 'Sales Manager', '09:40 AM', '—', '0h', T('Present', 'green')],
      [A('Megana B'), 'BDE', '10:01 AM', '—', '0h', T('Late', 'red')],
      [A('Ilam parithi'), 'BD Manager', '10:01 AM', '02:15 PM', '4h 13m', T('Half Day', 'amber')],
    ],
  },
  'hrms/live-tracking': {
    kind: 'list', title: 'Live Employee Tracking', sub: 'Real-time onsite staff movements',
    tiles: [['Active', '0'], ['In Office', '9'], ['Offline', '15'], ['Total', '24']],
    filters: ['All'], newLabel: '',
    cols: ['Employee', 'Role', 'Location', 'Checked In', 'Time'],
    rows: [
      [A('Sathish S'), 'Project Manager', 'Locating…', 'Office', '09:42'],
      [A('Pavithra B'), 'HR', 'No recent location', 'Office', '10:08'],
      [A('Suresh P'), 'Techno Commercial Mgr', 'Locating…', 'Office', '09:54'],
      [A('Monica R'), 'Web Developer', 'Locating…', 'Office', '09:55'],
    ],
  },
  'hrms/daily-routes': {
    kind: 'list', title: 'Daily Routes', sub: 'GPS-derived travel distance for every employee',
    tiles: [['With Data', '0'], ['Filed Allowance', '0'], ['Auto-Tracked', '0'], ['Total KM', '0.0 km']],
    filters: ['2026-12-19'], newLabel: 'Export',
    cols: ['Emp ID', 'Employee', 'Designation', 'Check-In', 'Check-Out', 'Distance', 'Allowance'],
    rows: [], empty: 'No route data for the selected date.',
  },
  'hrms/announcements': {
    kind: 'list', title: 'Company Announcements', sub: 'Latest news and updates across the organization',
    newLabel: 'Post Announcement', cols: ['Title', 'Audience', 'Posted', 'By'], rows: [],
    empty: 'No announcements yet. Click Post Announcement to create one.',
  },
  'hrms/complaint-register': {
    kind: 'list', title: 'Employee Feedback & Complaints', sub: 'Review and manage issues raised by the team',
    filters: ['All Priorities'],
    cols: ['Emp ID', 'Employee', 'Subject', 'Priority', 'Date', 'Action'],
    rows: [
      ['TES014', A('Parthiban A'), 'AC repair in design room', T('Critical', 'red'), '2026-08-04', { link: 'View Details' }],
      ['TES022', A('Akash A'), 'AC cleaning required', T('Medium', 'amber'), '2026-07-29', { link: 'View Details' }],
    ],
  },
  'hrms/assets': {
    kind: 'list', title: 'Company Assets', sub: 'Track IT equipment and ID cards assigned to employees',
    tiles: [['Total Assets', '95'], ['Laptops', '21'], ['SIM Cards', '20'], ['ID Cards', '28']],
    filters: ['All Types'], newLabel: 'Add Asset',
    cols: ['Emp ID', 'Employee', 'Asset', 'Type', 'Serial', 'Condition', 'Status'],
    rows: [
      ['TES069', A('Sathya'), 'HP 15S', 'Laptop', 'AST021', 'Good', T('Assigned', 'green')],
      ['TES054', A('Karthikeyan N'), 'ThinkPad 20Q6', 'Laptop', 'AST013', 'Good', T('Assigned', 'green')],
      ['TES002', A('Saleem Khan A'), 'HP EliteBook 840', 'Laptop', 'AST016', 'Good', T('Assigned', 'green')],
      ['TES054', A('Karthikeyan N'), 'ID Card', 'ID Card', 'ID018', 'Good', T('Assigned', 'green')],
    ],
  },

  /* ---------------- SALES ---------------- */
  // Columns, filters, statuses and form fields mirror the live Sales Coordinator CRM.
  'sales/lead-management': {
    kind: 'list', title: 'Lead Management', sub: 'All leads across sources, services and owners',
    tiles: [['Total Leads', '105'], ['Unassigned', '68'], ['New Lead', '96'], ['Follow-up Due', '71']],
    filters: ['STATUS (ALL)', 'LEAD SOURCE (ALL)', 'SERVICES (ALL)', 'ASSIGN TO (ALL)'], newLabel: 'Add New Lead',
    cols: ['S.No.', 'Date', 'Lead ID', 'Customer Name', 'Work Type', 'Project Location', 'Services', 'Project Value', 'Phone Number', 'Email', 'City', 'Expected Start', 'Area (sq ft)', 'Status', 'Design Req', 'Assign To', 'Follow-up', 'Actions', 'Notes'],
    rows: [
      ['1', '19-12-26', 'LD-1775', A('SMl industries'), 'TENSILE', 'Hosur', 'Tensile Roofing', '₹4,67,223', '9842xxxxxx', 'sml@mail.com', 'Hosur', '05-Jan', '2,400', T('NEW LEAD', 'teal'), T('Yes', 'green'), A('Thariq'), '22-Dec', { link: 'View · Edit' }, 'Site survey pending'],
      ['2', '18-12-26', 'LD-1771', A('Hosur Marriage Hall'), 'PEB', 'Hosur', 'PEB Structure', '—', '9003xxxxxx', '—', 'Hosur', '—', '6,500', T('QUOTATION SEND', 'violet'), T('No', 'gray'), A('Madhan'), '21-Dec', { link: 'View · Edit' }, 'Quote v2 sent'],
      ['3', '17-12-26', 'LD-1763', A('Jagdesh'), '3D Design', 'Chennai', '3D Design', '—', '8870xxxxxx', '—', 'Chennai', '—', '—', T('HOT', 'red'), T('Yes', 'green'), A('Agsal'), '20-Dec', { link: 'View · Edit' }, 'Call back today'],
      ['4', '16-12-26', 'LD-1760', A('Nikhil kumar'), 'PEB', 'Bengaluru', 'PEB + 2D', '—', '7708xxxxxx', '—', 'Bengaluru', '12-Jan', '8,000', T('WARM', 'amber'), T('No', 'gray'), T('UNASSIGNED', 'gray'), '19-Dec', { link: 'View · Edit' }, '—'],
      ['5', '15-12-26', 'LD-1754', A('Rasha Karambaya'), 'Other roofing', 'Salem', 'Other Roofing', '₹1,30,000', '9500xxxxxx', '—', 'Salem', '—', '1,800', T('ORDER CONFIRMED', 'green'), T('No', 'gray'), A('Thariq'), '—', { link: 'View · Edit' }, 'Advance received'],
    ],
  },
  'sales/sales-pipeline': {
    kind: 'list', title: 'Sales Pipeline', sub: 'Open opportunities by stage',
    tiles: [
      ['Total Pipeline', '23', 'All open deals', 'indigo', 'filter'],
      ['Hot', '₹8.6 Cr', 'Total value · high probability', 'red', 'flame'],
      ['Warm', '₹5.3 Cr', 'Total value · medium probability', 'amber', 'activity'],
      ['Cold', '₹1.2 Cr', 'Total value · low probability', 'cyan', 'snow'],
      ['Lost', '4', 'Closed deals', 'red', 'xcircle'],
    ],
    filters: ['Filter by Stage', 'Filter by Sales Executive', 'Filter by Service'],
    cols: ['Lead id', 'Customer', 'Service', 'Stage', 'Assigned to', 'Expected close', 'Project value', 'Last activity', 'Follow-up'],
    rows: [
      ['LD-1775', A('Comfort Modulars'), 'PEB', T('Proposal', 'violet'), A('Thariq'), '28-Dec', '₹1.4 Cr', 'Quote sent', '22-Dec'],
      ['LD-1770', A('Sunrise Builders'), 'TENSILE', T('Qualified', 'blue'), A('Madhan'), '05-Jan', '₹3.2 Cr', 'Site visit', '24-Dec'],
      ['LD-1763', A('Zenith Corp'), 'Other roofing', T('Negotiation', 'amber'), A('Agsal'), '10-Jan', '₹8.6 Cr', 'Call back', '26-Dec'],
    ],
  },
  'sales/appointments': {
    kind: 'list', title: 'Appointments', sub: 'Scheduled client meetings and site visits',
    tiles: [['Total', '8'], ['Today', '2'], ['Upcoming', '5'], ['Completed', '1']],
    filters: ['Sales Executive'], newLabel: 'Schedule Appointment',
    cols: ['Lead ID', 'Customer Name', 'Appointment Date', 'Meeting Time', 'Location / Address', 'Assigned to', 'Status'],
    rows: [
      ['LD-1771', A('Hosur Marriage Hall'), '23-Dec-26', '11:30 AM', 'Hosur site', A('Thariq'), T('Upcoming', 'blue')],
      ['LD-1760', A('Nikhil kumar'), '24-Dec-26', '04:00 PM', 'Client office, Bengaluru', A('Agsal'), T('Upcoming', 'blue')],
      ['LD-1754', A('Rasha Karambaya'), '21-Dec-26', '10:00 AM', 'Salem', A('Madhan'), T('Completed', 'green')],
    ],
  },
  'sales/quotations': {
    kind: 'list', title: 'Quotations', sub: 'Prepared and sent quotations',
    tiles: [
      ['Requested Quotations', '6', 'All quotation requests', 'blue', 'doc'],
      ['Pending Quotations', '4', 'Awaiting client/mgr approval', 'amber', 'clock'],
      ['Completed Quotations', '6', 'Prepared & sent to clients', 'blue', 'send'],
      ['Approved Quotations', '2', 'Accepted quotations', 'green', 'thumbup'],
    ],
    filters: ['Approval Status'], newLabel: 'Upload Quotation',
    cols: ['Description', 'Amount', 'Lead ID', 'Customer Name', 'Approval Status', 'Quotations Status', 'Upload Quotation', 'Action'],
    rows: [
      ['PEB Building — Hosur Marriage Hall', '₹18,20,000', 'LD-1771', { av: 'Hosur Marriage Hall', sub: 'PEB Building' }, T('Pending', 'amber'), T('Prepared', 'green'), { file: 'Hosur_Marriage_Hall_Quote.pdf' }, { acts: ['view', 'download', 'delete'] }],
      ['PEB Building — Architect Siraj', '₹9,50,000', 'LD-1770', { av: 'Siraj', sub: 'PEB Building' }, T('Pending', 'amber'), T('In Preparation', 'amber'), { file: 'Architect_Siraj_Quote.pdf' }, { acts: ['view', 'download', 'delete'] }],
      ['Tensile Roofing — Jagdesh', '₹4,30,000', 'LD-1763', { av: 'Jagdesh', sub: 'Tensile' }, T('Pending', 'amber'), T('In Preparation', 'amber'), { upload: 1 }, { acts: ['view', 'download', 'delete'] }],
      ['PEB Building — Nikhil Kumar', '₹12,75,000', 'LD-1760', { av: 'Nikhil kumar', sub: 'PEB Building' }, T('Pending', 'amber'), T('Prepared', 'green'), { file: 'Nikhil_Kumar_Quotation.pdf' }, { acts: ['view', 'download', 'delete'] }],
      ['PEB Building — Rasha Karambaya', '₹6,40,000', 'LD-1611', { av: 'Rasha Karambaya', sub: 'PEB Building' }, T('Approved', 'green'), T('Prepared', 'green'), { file: 'DOC-20261124_Rasha.pdf' }, { acts: ['view', 'download', 'delete'] }],
    ],
  },
  'sales/order-confirmation': {
    kind: 'list', title: 'Order Confirm', sub: 'Manage all sales to project handovers.',
    filters: ['From', 'To', 'All Managers'], newLabel: 'New Handover Form',
    cols: ['Lead id', 'Client name', 'Project type', 'Location', 'Salesperson', 'Value', 'Actions'],
    rows: [
      ['LD-1775', A('SMI industries'), 'Tensile roofing', 'Hosur', A('Saravanan'), '₹4.67 Lakhs', { link: 'Edit' }],
    ],
  },
  'sales/payment-collection': {
    kind: 'list', title: 'Payment Collection', sub: 'Invoices, collections and dues',
    filters: ['From', 'To', 'All Managers'],
    tiles: [
      ['Total Collected', '₹1.28 Lakhs', 'Total Collected', 'green', 'checkcircle'],
      ['Upcoming Dues', '₹0', 'Upcoming Dues', 'blue', 'clock'],
      ['Pending Payments', '₹3.39 Lakhs', 'Pending Payments', 'amber', 'alert'],
      ['Overdue Payments', '₹0', 'Overdue Payments', 'red', 'xcircle'],
    ],
    newLabel: 'Record Payment',
    cols: ['Lead id', 'Customer', 'Order value', 'Amount collect', 'Pending payments', 'Upcoming dues', 'Overdue payments', 'Invoice value', 'Method', 'Due date', 'Actions'],
    rows: [
      [{ two: 'LD-1775', sub: 'INV-1024' }, A('SMI industries'), '₹4,67,223', '₹1,27,726', '₹3,39,497', '₹0', '₹0', '₹4,67,223', 'Bank Transfer', '15-12-2026', { acts: ['view', 'edit', 'download', 'delete'] }],
    ],
  },

  /* ---------------- PROCUREMENT ---------------- */
  'procurement/vendors': {
    kind: 'list', title: 'Vendors', sub: 'Supplier master',
    tiles: [['Total Vendors', '50'], ['Active', '50'], ['Purchase Value', '₹1.74 Cr'], ['Preferred', '9']],
    filters: ['Category'], newLabel: 'Add Vendor',
    cols: ['Vendor ID', 'Vendor Name', 'Contact', 'Material / Service', 'Credit Limit', 'Terms', 'Status'],
    rows: [
      ['VEN-002', 'HANUMAN STEEL TRADERS', 'Sanjit', 'Plate / Tube / Structurals', '₹50,00,000', '30 Days', T('Ongoing', 'green')],
      ['VEN-003', 'MNJ STEEL DISTRIBUTORS', 'Wahid', 'Plate / Tube / Structurals', '₹50,00,000', '30 Days', T('Ongoing', 'green')],
      ['VEN-009', 'RADICAL TECHNO PRODUCTS', 'Radical', 'Thread Rod / Anchor Bolt', '₹0', 'Advance', T('Ongoing', 'green')],
    ],
  },
  'procurement/fabricators': {
    kind: 'list', title: 'Fabricators', sub: 'Fabrication partners',
    tiles: [['Total', '12'], ['Active', '12'], ['Purchase Value', '₹18.89 L'], ['Blocked', '0']],
    newLabel: 'Add Fabricator',
    cols: ['Fabricator ID', 'Name', 'Contact', 'Service', 'Status'],
    rows: [
      ['FAB-001', 'Basheerudin', 'Basheerudin', 'Structural Steel Works', T('Ongoing', 'green')],
      ['FAB-004', 'Murugan', 'Murugan', 'Wall Panel Works', T('Ongoing', 'green')],
      ['FAB-008', 'Rajini Fabricator', '—', 'Fabrication Works', T('Ongoing', 'green')],
    ],
  },
  'procurement/projects': {
    kind: 'list', title: 'Projects', sub: 'All project sites',
    tiles: [['Total Projects', '65'], ['Ongoing', '54'], ['Budget', '₹3.27 Cr'], ['On Hold', '4']],
    newLabel: 'Add Project',
    cols: ['Project', 'Code', 'Client', 'Budget', 'Created', 'Status'],
    rows: [
      ['DK Mahal', 'PRJ-005', A('Senthil Kumar'), '₹10,000', '16-Oct', T('Ongoing', 'green')],
      ['GouthamChand - Ragam', 'PRJ-006', '—', '₹60,00,000', '16-Oct', T('Ongoing', 'green')],
      ['Susee Vehicle Dealers', 'PRJ-008', A('Susee'), '₹5,000', '16-Oct', T('Ongoing', 'green')],
    ],
  },
  'procurement/purchase-orders': {
    kind: 'list', title: 'Purchase Orders', sub: 'Purchase order & material tracking',
    tiles: [['Total POs', '416'], ['PO Value', '₹1.93 Cr'], ['Pending', '—'], ['Overdue', '—']],
    tabs: [['All POs', ''], ['Pending', ''], ['Completed', ''], ['Overdue', '']], newLabel: 'New PO',
    cols: ['PO No', 'Vendor', 'Project', 'Items', 'PO Value', 'Pending', 'Exp. Delivery'],
    rows: [
      ['PO-001', 'MNJ Steel', 'Veltech / SVU', '3', '₹2,44,418', '2.99 MT', '—'],
      ['PO-006', 'MNJ Steel', 'Vetri Hyundai', '3', '₹18,55,538', '23.47 MT', '—'],
      ['PO-003', 'MNJ Steel', 'SVU', '4', '₹2,85,779', '3.47 MT', '—'],
    ],
  },
  'procurement/material-requests': {
    kind: 'list', title: 'Material Requests', sub: 'From Execution Head — approve & create PO',
    tabs: [['All', ''], ['Pending', '1'], ['Approved', '1'], ['PO Created', '0'], ['Rejected', '2']],
    cols: ['Ref', 'Project', 'Material', 'Qty', 'Requested By', 'Status', 'Action'],
    rows: [
      ['MR-2026-004', 'PEB · HO-2026-005', 'Tensile 3mm', '1', A('Sathish'), T('Pending Approval', 'amber'), { link: 'Approve · Reject' }],
      ['MR-2026-003', 'tensile · HO-2026-003', '90dia 3mm', '1', A('Vimal'), T('Approved', 'green'), { link: 'Create PO' }],
    ],
  },
  'procurement/sales-handovers': {
    kind: 'list', title: 'Sales Handovers', sub: 'From Sales — read-only for purchase planning',
    tiles: [['Total', '5'], ['Pending', '5'], ['Accepted', '0'], ['Project Value', '₹1.06 Cr']],
    cols: ['Handover ID', 'Project', 'Client', 'Value', 'Status', 'Action'],
    rows: [
      ['HO-2026-010', 'Tensile add-on (PEB roof)', A('John Prabhakaran'), '₹90,000', T('Submitted', 'blue'), { link: 'Review' }],
      ['HO-2026-009', 'Tensile roofing + GI gutter', A('Saravanan'), '₹1,05,022', T('Submitted', 'blue'), { link: 'Review' }],
    ],
  },
  'procurement/delivery-challan': {
    kind: 'list', title: 'Delivery Challans', sub: 'Goods receipt notes',
    tiles: [['Total', '3'], ['Received', '3'], ['Partial', '0'], ['Pending', '0']],
    tabs: [['All', ''], ['Pending', ''], ['Partial', ''], ['Received', '']], newLabel: 'New Challan',
    cols: ['DC No', 'Vendor', 'Project', 'PO', 'Material', 'Value', 'Status'],
    rows: [
      ['DC-003', '—', 'Sholingur', '—', 'MS Round Tube', '₹25,800', T('Received', 'green')],
      ['DC-002', 'Popular Steel', 'Vetri Hyundai', 'PO-318', 'MS Round Tube', '₹17,000', T('Received', 'green')],
    ],
  },
  'procurement/payment-progress': {
    kind: 'list', title: 'Payment Progress', sub: 'Client payment tracking across all projects',
    tabs: [['Client Payment', ''], ['Vendor Payment', '']],
    tiles: [['Order Value', '₹10.96 Cr'], ['Received', '₹5.07 Cr'], ['Outstanding', '₹5.89 Cr'], ['Overdue', '0']],
    newLabel: 'New client order',
    cols: ['Project', 'Client', 'Order Value', 'Paid %', 'Received', 'Outstanding', 'Status'],
    rows: [
      ['IITM', A('Manoj'), '₹3,57,894', B(76, '#16a34a'), '₹2,72,970', '₹84,924', T('Partial', 'amber')],
      ['SBIOA', A('Senthil Ramesh'), '₹46,65,720', B(57, '#16a34a'), '₹26,67,100', '₹19,98,620', T('Partial', 'amber')],
      ['AceJobs', A('Vidhya Priya'), '₹1,30,000', B(100, '#16a34a'), '₹1,30,000', '₹0', T('Paid', 'green')],
    ],
  },

  /* ---------------- EXECUTION ---------------- */
  // Columns, filters, statuses and forms mirror the live Execution portal.
  'execution/projects': {
    kind: 'list', title: 'Projects & Sites', sub: 'Assign accepted handovers to the team and monitor every site',
    filters: ['All statuses', 'All engineers'],
    cols: ['Project', 'Client', 'Assign Engineer', 'Priority', 'Status', 'Work Schedule', 'Last Update', 'Due', 'Actions'],
    rows: [
      [{ two: 'PEB', sub: 'CHENNAI' }, 'SAMPLE', 'SATHISH', T('Urgent', 'red'), T('Work In Progress', 'blue'), '✓ 2 activities · 15-12-2026', '17-11-2026', '30-11-2026', { acts: ['edit'] }],
      [{ two: 'PEB', sub: 'CHENNAI' }, 'SAMPLE', 'SATHISH', T('Urgent', 'red'), T('Work In Progress', 'blue'), 'Not set', '17-12-2026', '05-01-2027', { acts: ['edit'] }],
      [{ two: 'tensile', sub: 'ecr' }, 'suresh', 'SURESH', T('High', 'amber'), T('Work In Progress', 'blue'), 'Not set', '19-11-2026', '31-01-2027', { acts: ['edit'] }],
      [{ two: 'TENSILE', sub: 'TRICHY' }, 'EXAMPLE', 'SATHISH', T('High', 'amber'), T('Work In Progress', 'blue'), 'Not set', '02-12-2026', '30-11-2026', { acts: ['edit'] }],
      [{ two: 'fghj', sub: 'fghj' }, 'wertyu', 'MUGESH', T('Medium', 'gray'), T('Work In Progress', 'blue'), 'Not set', '17-12-2026', '29-01-2027', { acts: ['edit'] }],
    ],
  },
  'execution/daily-updates': {
    kind: 'list', title: 'Daily Updates', sub: 'Site reports submitted by engineers today',
    filters: ['All engineers', 'All sites'], newLabel: 'Submit Update',
    cols: ['Engineer', 'Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'],
    rows: [
      [A('Mugesh'), 'GI Tuff', A('Hari'), 'Purlin fixing', 'Sheet laying', 'MS Flat · Required', T('Work In Progress', 'blue'), { link: '📷 1' }],
      [A('Sathish'), 'PEB', A('Comfort Modulars'), 'Column erection', 'Rafter fit-up', 'Steel 90×40 · Ordered', T('Work In Progress', 'blue'), { link: '📷 2' }],
    ],
  },
  'execution/material-requests': {
    kind: 'list', title: 'Material Requests', sub: 'Review team requests, then approve & forward to Procurement — or reject',
    tabs: [['All', ''], ['To Approve', '0'], ['Pending Approval', '1'], ['Approved', '1'], ['PO Created', '0'], ['Rejected', '2']],
    cols: ['Ref', 'Project', 'Category', 'Material', 'Qty', 'BOQ', 'Requested', 'Status', 'PO', 'Action'],
    rows: [
      ['MR-2026-004', { two: 'PEB', sub: 'HO-2026-005' }, T('Sheet Material', 'teal'), { two: 'Tensile', sub: '3mm' }, '1 1', '—', { two: '17-12-2026', sub: 'SATHISH' }, T('Pending Approval', 'amber'), '—', { link: 'History' }],
      ['MR-2026-003', { two: 'tensile', sub: 'HO-2026-003' }, '—', { two: '90dia', sub: '3mm' }, '1', '—', { two: '19-11-2026', sub: 'Vimal' }, T('Approved', 'green'), '—', { link: 'History' }],
      ['MR-2026-002', { two: 'tensile', sub: 'HO-2026-003' }, '—', { two: '80*40', sub: '3mm · Rejected: not available immediately' }, '3 3', '—', { two: '19-11-2026', sub: 'SURESH' }, T('Rejected', 'red'), '—', { link: 'History' }],
      ['MR-2026-001', { two: 'PEB', sub: 'HO-2026-001' }, '—', { two: 'roof sheet', sub: '40mm · Rejected: unavailable' }, '40 500', '—', { two: '19-11-2026', sub: 'Vimal' }, T('Rejected', 'red'), '—', { link: 'History' }],
    ],
  },
  'execution/handovers': {
    kind: 'list', title: 'Handovers', sub: 'Project handovers received from the Sales team · 5 pending',
    cols: ['Reference', 'Project', 'Client', 'Value', 'From (Sales)', 'Status', 'Received', 'Action'],
    rows: [
      ['HO-2026-010', { two: 'Tensile fabric structure – add-on to the PEB roofing order', sub: 'Sholinghur' }, 'Mr. John Prabhakaran', '₹90,000', A('Saleem Khan A'), T('Submitted', 'blue'), '18 Dec 2026', { acts: ['view'] }],
      ['HO-2026-009', { two: 'Tensile fabric roofing with GI rain-water gutter', sub: 'Thoraipakkam / Karapakkam, Chennai' }, 'Mr. Saravanan', '₹1,05,022', A('Saleem Khan A'), T('Submitted', 'blue'), '18 Dec 2026', { acts: ['view'] }],
      ['HO-2026-008', { two: '8 mm clear compact polycarbonate roofing (canopy)', sub: 'Tirupati, Andhra Pradesh' }, 'Mr. Balakumar', '₹3,46,684', A('Saleem Khan A'), T('Submitted', 'blue'), '17 Dec 2026', { acts: ['view'] }],
      ['HO-2026-007', { two: 'PEB factory building with mezzanine office', sub: 'Pallikaranai, Chennai' }, 'M/s Comfort Modulars', '₹97,94,000', A('Saleem Khan A'), T('Submitted', 'blue'), '04 Dec 2026', { acts: ['view'] }],
    ],
  },
  'execution/daily-reports': {
    kind: 'list', title: 'Daily Reports', sub: 'Every site update stored date-wise',
    filters: ['All engineers', 'All sites'], newLabel: 'Export',
    cols: ['Engineer', 'Site', 'Client', "Today's Work", 'Tomorrow', 'Material', 'Status', 'Photos'],
    rows: [
      [A('Mugesh'), 'GI Tuff', A('Hari'), 'Purlin fixing', 'Sheet laying', 'MS Flat', T('Work In Progress', 'blue'), { link: '📷 1' }],
      [A('Sathish'), 'PEB', A('Comfort Modulars'), 'Column erection', 'Rafter fit-up', 'Steel 90×40', T('Work In Progress', 'blue'), { link: '📷 2' }],
    ],
  },
  'execution/work-schedule': {
    kind: 'list', title: 'Work Schedule', sub: 'Planned tasks and milestones per project',
    filters: ['Choose a project'], newLabel: 'Add Task',
    cols: ['Project', 'Task', 'Start', 'End', 'Assigned', 'Progress', 'Status'],
    rows: [
      ['PEB', 'Foundation', '10-Dec', '18-Dec', A('Sathish'), B(100, '#16a34a'), T('Completed', 'green')],
      ['PEB', 'Erection', '19-Dec', '05-Jan', A('Sathish'), B(45, '#2563eb'), T('Work In Progress', 'blue')],
      ['Tensile', 'Fabric install', '20-Dec', '31-Jan', A('Suresh'), B(15, '#2563eb'), T('Work In Progress', 'blue')],
    ],
  },
  'execution/team-logins': {
    kind: 'list', title: 'Team & Logins', sub: 'Create login credentials and manage access',
    tabs: [['All', ''], ['Delayed', ''], ['Pending today', '']], newLabel: 'Create Login',
    filters: ['All engineers'],
    cols: ['Engineer', 'Designation', 'Username', 'Employee ID', 'Active Sites', 'Status'],
    rows: [
      [A('Mugesh'), 'Fabrication Engineer', 'mugesh', 'EMP055', '1', T('Active', 'green')],
      [A('Sathish'), 'Senior Site Engineer', 'sathish', 'EMP010', '3', T('Active', 'green')],
      [A('Suresh'), 'Techno Commercial Mgr', 'suresh', 'EMP029', '1', T('Active', 'green')],
    ],
  },
  'execution/design-requests': {
    kind: 'list', title: 'Design Requests', sub: 'Raise design requirements to the Design Head',
    newLabel: 'New Design Request',
    cols: ['Handover Ref', 'Project', 'Scope', 'Raised', 'Status'],
    rows: [
      ['HO-2026-003', 'Sree Brindaavan PEB', '2D + 3D structural drawings, BOQ', '2d ago', T('In Progress', 'blue')],
      ['HO-2026-007', 'Comfort Modulars PEB', 'Mezzanine working drawings', '5d ago', T('Submitted', 'amber')],
    ],
  },

  /* ---------------- DESIGN (mirrors the live Design CRM — Design Head) ---------------- */
  'design/design-requests': {
    kind: 'list', title: 'Design Requests', sub: 'Drawing requirements raised by sales and project teams',
    tabs: [['All', ''], ['Sales Team', ''], ['Project Team', '']],
    tiles: [['New Requests', '2'], ['Pending Assign', '3'], ['In Progress', '6'], ['Waiting Review', '0'], ['Revision', '3'], ['Completed', '9']],
    filters: ['All statuses', 'All members', 'From'],
    newLabel: 'New Request',
    cols: ['Request ID', 'Project / Client', 'Lead ID', 'Project Type', 'Design Type', 'Status'],
    rows: [
      ['REQ-2026-024', { two: 'Balakumar Polycarbonate Canopy 56×8 ft', sub: 'Mr. Balakumar · Tirupati' }, 'LD-PR2711-14', 'Other', '2D + 3D', T('Revision', 'red')],
      ['REQ-2026-023', { two: 'Comfort Modulars PEB Factory + Mezzanine', sub: 'M/s Comfort Modulars · Mr. Dwarakesh' }, 'LD-PR0611-14', 'PEB', 'Structural', T('In Progress', 'blue')],
      ['REQ-2026-022', { two: 'Comfort Modulars PEB Factory', sub: 'M/s Comfort Modulars & Interiors' }, 'N/A', 'PEB', 'Structural', T('Waiting Review', 'amber')],
      ['REQ-2026-021', { two: 'Tensile Canopy', sub: 'Sidharth' }, 'SA-14-3', 'Other', '3D', T('In Progress', 'blue')],
      ['REQ-2026-020', { two: 'Tensile Canopy', sub: 'Sidharth' }, 'SA-14-2', 'Other', '3D', T('Completed', 'green')],
      ['REQ-2026-019', { two: 'Tensile Canopy', sub: 'Sidharth' }, 'SA-14-1', 'Other', '2D + 3D', T('Pending Assign', 'amber')],
    ],
  },
  'design/design-team': {
    kind: 'list', title: 'Design Team', sub: 'Designers, workloads and delivery metrics',
    tiles: [['Pending Assignment', '3', 'Allocating', 'amber', 'userx'], ['Active Projects', '6', 'In production', 'blue', 'clock'], ['Pending Review', '0', 'Drawing submittals', 'violet', 'alert'], ['Completed', '9', 'Approved drawings', 'green', 'checkcircle']],
    newLabel: 'Add Designer',
    cols: ['Designer', 'Role', 'Current Tasks', 'Pending Review', 'Revisions', 'Completed', 'Action'],
    rows: [
      [A('Sathya'), 'PEB Detailer', '0 Active', '0', '0', '0', { link: 'View' }],
      [A('Karthick M'), 'Structural Engineer', '0 Active', '0', '0', '0', { link: 'View' }],
      [A('Parthiban A'), 'Structural Design Engineer', '4 Active', '0', '0', '4', { link: 'View' }],
      [A('Yasar Arafath'), 'Design Engineer', '3 Active', '0', '0', '5', { link: 'View' }],
    ],
  },
  'design/pending-approvals': {
    kind: 'list', title: 'Review Queue', sub: 'Designs submitted by the team, waiting for your review · 0 pending',
    cols: ['Project / ID', 'Deliverable', 'Designer', 'Submitted', 'Status', 'Action'],
    rows: [],
    empty: 'No designs waiting for approval.',
  },
  'design/documents': {
    kind: 'list', title: 'Documents', sub: 'Project documents repository — drawings, specs and references',
    tabs: [['All', ''], ['2D Requirements', ''], ['3D Briefs', ''], ['BOQ Files', ''], ['Site References', '']],
    newLabel: 'Upload Document',
    cols: ['Document', 'Project', 'Uploaded By', 'Version', 'Upload Date', 'Actions'],
    rows: [
      [{ file: 'Comfort_Modulars_2D_GA.pdf' }, 'Comfort Modulars PEB', A('Karthick M'), 'v1', '09 Dec 2026', { acts: ['view', 'download', 'delete'] }],
      [{ file: 'Tensile_Canopy_3D_Brief.pdf' }, 'Tensile Canopy · BSH', A('Yasar Arafath'), 'v2', '06 Dec 2026', { acts: ['view', 'download', 'delete'] }],
      [{ file: 'Warehouse_BOQ.xlsx' }, 'Warehouse · Krishnan Moorthy', A('Parthiban A'), 'v1', '02 Dec 2026', { acts: ['view', 'download', 'delete'] }],
    ],
  },
  'design/notifications': {
    kind: 'list', title: 'Notifications', sub: 'Design department alerts and updates',
    cols: ['Notification', 'Reference', 'Time', 'Status'],
    rows: [
      [{ two: 'Request assigned to Yasar Arafath A', sub: 'New structural drawing task' }, 'REQ-2026-023', '09 Dec, 11:40 am', T('Unread', 'blue')],
      [{ two: 'Revision requested on 3D render', sub: 'Client feedback received' }, 'REQ-2026-020', '06 Dec, 04:15 pm', T('Read', 'gray')],
      [{ two: 'New design request from Sales', sub: 'Tensile canopy — Sidharth' }, 'REQ-2026-021', '28 Nov, 10:12 am', T('Read', 'gray')],
    ],
  },
  'design/head-feedback': {
    kind: 'list', title: 'Head Feedback', sub: 'Drawings and estimation sheets signed off by the Design Head',
    tabs: [['Revision', '0'], ['Approved Designs', '5']],
    cols: ['Project Name / ID', 'Deliverable', 'Approved File', 'Designer', 'Status', 'Action'],
    rows: [
      [{ two: 'REQ-2026-014', sub: 'TENSILE ROOFING' }, 'TENSILE', { link: 'sherbin yesudhas (TENSILE).skp' }, A('Yasar Arafath A'), T('Approved', 'green'), { link: 'View Specs' }],
      [{ two: 'REQ-2026-012', sub: 'GI_TUFF' }, 'GI_ROOFING', { link: 'HARI(GI) THIRUPORUR 3D.skp' }, A('Yasar Arafath A'), T('Approved', 'green'), { link: 'View Specs' }],
      [{ two: 'REQ-2026-011', sub: 'PUFF ROOFING' }, 'PUFF ROOF', { link: 'RAM PUFF 3D.pdf' }, A('Yasar Arafath A'), T('Approved', 'green'), { link: 'View Specs' }],
      [{ two: 'REQ-2026-009', sub: 'TENSILE CANOPY' }, '—', { link: 'BSH_R2.skp' }, A('Yasar Arafath A'), T('Approved', 'green'), { link: 'View Specs' }],
      [{ two: 'REQ-2026-007', sub: 'TENSILE CANOPY' }, 'GA Revision', { link: 'BSH TENSILE 3D(R2).pdf' }, A('Yasar Arafath A'), T('Approved', 'green'), { link: 'View Specs' }],
    ],
    empty: 'All clear! No pending revision requests from Design Head.',
  },
  'design/file-manager': {
    kind: 'list', title: 'File Manager & Submittal History', sub: 'All uploaded CAD drawings, PDF packages and 3D submittals',
    cols: ['File Name', 'Project', 'Type / Size', 'Version', 'Submitted By', 'Date', 'Download'],
    rows: [
      ['SIDHARTH (TENSILE) 3D.pdf', 'TENSILE', 'PDF · 67.61 MB', 'v1.0', A('Yasar Arafath A'), '2026-11-17 09:54', { link: 'CAD Download' }],
      ['SRIKANTH PONAMARAVATI.pdf', 'TENSILE', 'PDF · 12.83 MB', 'v1.0', A('Parthiban A'), '2026-11-17 04:59', { link: 'CAD Download' }],
      ['sherbin yesudhas (TENSILE).skp', 'TENSILE ROOFING', '3D · 8.80 MB', 'v1.0', A('Yasar Arafath A'), '2026-11-16 09:45', { link: 'CAD Download' }],
      ['HARI TENNIS COURT.pdf', 'TENSILE ROOFING', 'PDF · 18.32 MB', 'v1.0', A('Parthiban A'), '2026-11-16 04:37', { link: 'CAD Download' }],
      ['HARI(GI) THIRUPORUR 3D.skp', 'GI_TUFF', '3D · 10.2 MB', 'v1.0', A('Yasar Arafath A'), '2026-11-14 08:56', { link: 'CAD Download' }],
      ['Dwrakesh area detail.png', 'Asset Tree', 'PDF · 1.3 MB', 'v1.0', A('Parthiban A'), '2026-11-14 05:01', { link: 'CAD Download' }],
    ],
  },
  'design/team-accounts': {
    kind: 'list', title: 'Team Accounts', sub: 'Create and manage design portal access',
    tiles: [['Team Members', '5'], ['Active', '5'], ['Open Tasks', '12'], ['Logins Today', '4']],
    newLabel: 'Create Account',
    cols: ['Employee', 'Employee ID', 'Login', 'Role', 'Status', 'Actions'],
    rows: [
      [A('Karthick M'), 'TES038', 'karthick', 'Design Head', T('Active', 'green'), { acts: ['view', 'edit', 'delete'] }],
      [A('Yasar Arafath A'), 'TES051', 'yasar', 'Design Engineer', T('Active', 'green'), { acts: ['view', 'edit', 'delete'] }],
      [A('Sathya'), 'TES069', 'sathya', 'PEB Detailer', T('Active', 'green'), { acts: ['view', 'edit', 'delete'] }],
      [A('Parthiban A'), 'TES014', 'parthiban', 'Structural Design Engineer', T('Active', 'green'), { acts: ['view', 'edit', 'delete'] }],
      [A('Akash A'), 'TES022', 'akash', 'Draughtsman', T('Active', 'green'), { acts: ['view', 'edit', 'delete'] }],
    ],
  },

  /* ---------------- ERM (self-service forms) ---------------- */
  'erm/attendance': {
    kind: 'list', title: 'My Attendance', sub: 'December 2026 · monthly summary',
    tiles: [['Present', '19'], ['Absents', '0'], ['Late In', '0'], ['Permissions', '0']],
    cols: ['Date', 'Status', 'Check In', 'Check Out', 'Working Hrs', 'Action'],
    rows: [
      ['19-12-2026', T('Present', 'green'), '09:49 AM', '—', '00:00', { link: 'Request' }],
      ['18-12-2026', T('Present', 'green'), '09:35 AM', '07:07 PM', '09:32', { link: 'Request' }],
      ['17-12-2026', T('Present', 'green'), '09:45 AM', '07:00 PM', '09:16', { link: 'Window Closed' }],
    ],
  },
  'erm/payslip': {
    kind: 'list', title: 'Payslip', sub: 'Your pay summary',
    cols: ['Month', 'Status', 'Net Pay', 'Action'], rows: [],
    empty: 'No payslips for 2026 yet. Payslips can be requested after the calendar month ends.',
  },
  'erm/manager-access': {
    kind: 'list', title: 'Manager Access', sub: 'Team members, approvals and live tracking',
    tabs: [['Team Members', ''], ['Approvals', ''], ['Live Tracking', ''], ['Team Report', ''], ['Announcement', '']],
    cols: ['Member', 'Emp ID', 'Role', 'Department', 'Status'],
    rows: [
      [A('Pragatheeswaran M'), 'TES026', 'Web Developer', 'Software Dev', T('Inactive', 'gray')],
      [A('Suganya S'), 'TES032', 'Web Developer', 'Software Dev', T('Inactive', 'gray')],
    ],
  },

  /* ---------------- TEAM & LOGINS (per module) ---------------- */
  'sales/team-logins': {
    kind: 'list', title: 'Team & Logins', sub: 'Create and manage sales portal access',
    tabs: [['Executives', '6'], ['Managers', '3'], ['Heads', '1']],
    tiles: [['Team Members', '10'], ['Active', '8'], ['Managers', '3'], ['Logins Today', '7']],
    newLabel: 'Create Login',
    cols: ['Member', 'Role', 'Username', 'Emp ID', 'Open Leads', 'Status'],
    rows: [
      [A('Praveenraja P'), 'Sales Manager', 'praveenraja', 'TES045', '18', T('Active', 'green')],
      [A('Saravanan'), 'Sales Head', 'saravanan', 'TES067', '—', T('Active', 'green')],
      [A('Mohamed Thariq'), 'BDE', 'thariq', 'TES058', '14', T('Active', 'green')],
      [A('Madhan'), 'BDE', 'madhan', 'TES061', '11', T('Active', 'green')],
      [A('Agsal'), 'BDE', 'agsal', 'TES064', '9', T('Active', 'green')],
      [A('Megana B'), 'BDE', 'megana', 'TES065', '7', T('Active', 'green')],
      [A('Ilam parithi'), 'BD Manager', 'ilamparithi', 'TES047', '12', T('Active', 'green')],
      [A('Vijay Raghavan'), 'BD Manager', 'vijay', 'TES070', '0', T('Inactive', 'gray')],
    ],
  },
  'design/team-logins': {
    kind: 'list', title: 'Team Accounts', sub: 'Create and manage design portal access',
    tiles: [['Team Members', '5'], ['Active', '5'], ['Open Tasks', '12'], ['Logins Today', '4']],
    newLabel: 'Create Account',
    cols: ['Employee', 'Employee ID', 'Login', 'Role', 'Status', 'Actions'],
    rows: [
      [A('Karthick M'), 'TES038', 'karthick', 'Design Head', T('Active', 'green'), { link: 'Edit' }],
      [A('Yasar Arafath A'), 'TES051', 'yasar', 'PEB Detailer', T('Active', 'green'), { link: 'Edit' }],
      [A('Sathya'), 'TES069', 'sathya', 'PEB Detailer', T('Active', 'green'), { link: 'Edit' }],
      [A('Parthiban A'), 'TES014', 'parthiban', '3D Designer', T('Active', 'green'), { link: 'Edit' }],
      [A('Akash A'), 'TES022', 'akash', 'Draughtsman', T('Active', 'green'), { link: 'Edit' }],
    ],
  },
  'procurement/team-logins': {
    kind: 'list', title: 'Team & Logins', sub: 'Create and manage procurement portal access',
    tabs: [['Purchase', '2'], ['Accounts', '2']],
    tiles: [['Team Members', '4'], ['Active', '4'], ['Open POs', '32'], ['Logins Today', '3']],
    newLabel: 'Create Login',
    cols: ['Member', 'Role', 'Username', 'Emp ID', 'Scope', 'Status'],
    rows: [
      [A('Suresh P'), 'Purchase Manager', 'suresh.p', 'TES029', 'POs · Vendors', T('Active', 'green')],
      [A('Naveen Kumar'), 'Purchase Executive', 'naveen', 'TES041', 'Material Requests', T('Active', 'green')],
      [A('Divya R'), 'Accounts Manager', 'divya', 'TES033', 'Payments · Ledgers', T('Active', 'green')],
      [A('Ramesh K'), 'Accounts Executive', 'ramesh', 'TES049', 'Vendor Payments', T('Active', 'green')],
    ],
  },
  'erm/team-logins': {
    kind: 'list', title: 'Team & Logins', sub: 'Employee self-service portal access',
    tabs: [['All Users', '54'], ['Managers', '8'], ['Inactive', '6']],
    tiles: [['Portal Users', '54'], ['Active', '48'], ['Managers', '8'], ['Logins Today', '37']],
    filters: ['All Departments'], newLabel: 'Create Login',
    cols: ['Member', 'Role', 'Username', 'Emp ID', 'Department', 'Status'],
    rows: [
      [A('Sathish S'), 'Project Manager', 'sathish', 'TES010', 'Execution', T('Active', 'green')],
      [A('Pavithra B'), 'HR', 'pavithra', 'TES019', 'HRM', T('Active', 'green')],
      [A('Monica R'), 'Web Developer', 'monica', 'TES036', 'Software Dev', T('Active', 'green')],
      [A('Pragatheeswaran M'), 'Web Developer', 'pragatheesh', 'TES026', 'Software Dev', T('Inactive', 'gray')],
      [A('Suganya S'), 'Web Developer', 'suganya', 'TES032', 'Software Dev', T('Inactive', 'gray')],
    ],
  },
}

/* Forms */
export const FORMS = {
  'hrms/add-employee': {
    title: 'Add New Employee', sub: 'Enter basic user details and credentials',
    steps: ['User Information', 'Employment', 'Education', 'Submit'],
    stepGroups: [
      [
        { title: 'Personal details', icon: 'id', fields: [['First Name', 'text', '', 1], ['Last Name', 'text', '', 1], ['Date of Birth', 'date', '', 1], ['Gender', 'select', 'Male,Female,Other', 1], ['Blood Group', 'select', 'A+,A-,B+,B-,AB+,AB-,O+,O-', 1], ['Marital Status', 'select', 'Single,Married', 1]] },
        { title: 'Login & contact', icon: 'lock', fields: [['Username', 'text', '', 1], ['Password', 'password', '', 1], ['Email', 'text', '', 1], ['Phone', 'text', '', 1]] },
        { title: 'Address', icon: 'pin', fields: [['Street', 'text', '', 2], ['City', 'text', '', 1], ['Pincode', 'text', '', 1]] },
      ],
      [
        { title: 'Employment', icon: 'tie', fields: [['Employee ID', 'text', '', 1], ['Department', 'select', 'Design,Digital Marketing,Digital Sales,Execution,Finance,HRM,Management,Purchase,Sales,Software Dev,UI UX', 1], ['Designation', 'text', '', 1], ['Reporting Manager', 'text', '', 1], ['Date of Joining', 'date', '', 1], ['Employment Type', 'select', 'Full-time,Part-time,Contract,Intern', 1], ['Work Location', 'text', '', 1], ['Monthly Salary (₹)', 'text', '', 1]] },
      ],
      [
        { title: 'Education', icon: 'doc', fields: [['Highest Qualification', 'select', 'Diploma,B.E / B.Tech,B.Sc,B.Com,M.E / M.Tech,MBA,Other', 1], ['Specialization', 'text', '', 1], ['Institution', 'text', '', 2], ['Year of Passing', 'text', '', 1], ['Total Experience (yrs)', 'text', '', 1], ['Previous Company', 'text', '', 2]] },
      ],
      [
        { title: 'Review & submit', icon: 'check', review: true, fields: [] },
      ],
    ],
  },
  // Exact 5-step Add New Lead wizard from the live Sales Coordinator portal.
  'sales/add-lead': {
    title: 'Add New Lead', sub: 'Saved to draft', submitLabel: 'Submit Lead',
    steps: ['Basic Info', 'Project Details', 'Quotations', 'Order Confirm', 'Review'],
    stepGroups: [
      // 1 — Basic Info
      [{ title: 'Basic Information', icon: 'lead', fields: [
        ['Customer Name', 'text', '', 1, 1], ['Company Name', 'text', '', 1, 0],
        ['Phone Number', 'text', '', 1, 1], ['Email Address', 'text', '', 1, 0],
        ['Lead Source', 'select', 'WEBSITE ENQUIRY,REFERRAL,META LEADS,GOOGLE ADS,WALK-IN,OTHER', 1, 1],
        ['Service', 'select', 'PEB Building,Tensile,Other Roofing,2D Design,3D Design', 1, 1],
        ['Project Location', 'text', '', 1, 0],
        ['Assigned Manager', 'select', 'Select Manager,Praveenraja P,Saravanan', 1, 1],
        ['Expected Timeline', 'select', 'Select Expected Timeline,Immediately,Within 1 Month,Within 3 Months,Just Planning', 1, 0],
        ['Next Follow-up Date & Time', 'datetime', '', 1, 0],
        ['Status', 'select', 'NEW,HOT,WARM,COLD,QUOTATION SEND,APPT FIXED,ORDER CONFIRMED,LOST,JUNK', 1, 1],
      ] }],
      // 2 — Project Details
      [
        { title: 'Project Details', icon: 'build', fields: [
          ['Service', 'chips', 'PEB Building,Tensile,Other roofing,Other Service', 2],
          ['Project Type', 'chips', 'Industrial,Warehouse,Commercial,Cold Storage,Institutional,Other', 2],
          ['Structure Type', 'chips', 'Clear Span,Multi-span,Mezzanine,Multi-storey,Other', 2],
          ['Site Condition', 'chips', 'Flat,Slope,Filled,Rock,Other', 2],
          ['Soil Test Done?', 'toggle', 'Done,Not Done', 1],
        ] },
        { title: 'Final Project Details', icon: 'doc', fields: [
          ['Approximate Area', 'text', '', 1, 0], ['Site Visit Required?', 'toggle', 'Yes,No', 1],
          ['Expected Start Date', 'chips', 'Immediately,Within 1 Month,Within 3 Months,Just Planning,Other', 2],
        ] },
      ],
      // 3 — Quotations
      [{ title: 'Quotation', icon: 'quote', fields: [
        ['Lead ID', 'readonly', 'Pending Generation', 1], ['Client Name', 'text', '', 1, 0],
        ['Services', 'select', 'PEB Building,Tensile,Other Roofing,2D Design,3D Design', 2, 0],
        ['Quotation Type', 'select', 'Initial Quotation,Revised Quotation,Final Quotation', 1, 0],
        ['Project Value (₹)', 'text', '', 1, 0], ['Upload File (PDF)', 'file', '', 1, 0],
        ['Attachments', 'file', '', 2, 0],
      ] }],
      // 4 — Order Confirm
      [
        { title: '1. Client & Project Details', icon: 'id', fields: [
          ['Client Name', 'text', '', 1, 1], ['Project Location', 'text', '', 1, 1], ['Contact Details (Phone/Email)', 'text', '', 1, 0],
          ['Billing Name', 'text', '', 1, 0], ['Mobile Number', 'text', '', 1, 1], ['Alternate Mobile Number', 'text', '', 1, 0],
          ['Site Address', 'textarea', '', 1, 1], ['Billing Address', 'textarea', '', 1, 0],
          ['GST Number', 'text', '', 1, 0], ['Email ID / WhatsApp Number', 'text', '', 1, 0], ['Salesperson Name', 'text', '', 1, 1],
          ['Date of Order', 'date', '', 1, 1], ['Proposal Ref No', 'text', '', 1, 1],
        ] },
        { title: '2. Scope of Work', icon: 'clip', fields: [
          ['Type of Project', 'text', '', 1, 1], ['Project Size/Area', 'text', '', 1, 1],
          ['3D Design', 'check', '3D Design', 1], ['2D Design', 'check', '2D Design', 1],
          ['Transportation Client Scope', 'toggle', 'Yes,No', 1], ['Scaffolding Client Scope', 'toggle', 'Yes,No', 1],
        ] },
        { title: '3. Timeline & Delivery Commitment', icon: 'cal', fields: [
          ['Tentative Start Date', 'date', '', 1, 1], ['Tentative Completion Date', 'date', '', 1, 1],
          ['Lead Time Promised', 'readonly', 'Auto-calculated', 1],
        ] },
        { title: '4. Pricing & Payment Terms', icon: 'wallet', fields: [
          ['Quoted Price', 'text', '', 1, 1], ['Payment Terms Schedule', 'milestone', '', 2],
        ] },
        { title: '5. Confirmations & Declarations', icon: 'shield', fields: [
          ['Salesperson Declaration', 'check', 'I confirm that all details communicated to the client and project team are accurate and have been agreed upon. I also acknowledge that the project will commence once the design has been confirmed.', 2],
          ['Signature of Salesperson', 'sign', '', 2, 0],
        ] },
      ],
      // 5 — Review
      [{ title: 'Review & submit', icon: 'check', review: true, fields: [] }],
    ],
  },
  // Sales forms — fields mirror the live Sales Coordinator CRM.
  'sales/quotation-form': {
    title: 'Quotation', sub: 'Prepare and upload a quotation',
    groups: [{ title: 'Quotation', icon: 'quote', fields: [
      ['Lead ID', 'readonly', 'Pending Generation', 1], ['Client Name', 'text', '', 1, 0],
      ['Services', 'select', 'PEB Building,Tensile,Other Roofing,2D Design,3D Design', 2, 0],
      ['Quotation Type', 'select', 'Initial Quotation,Revised Quotation,Final Quotation', 1, 0],
      ['Project Value (₹)', 'text', '', 1, 0], ['Upload File (PDF)', 'file', '', 1, 0],
      ['Attachments', 'file', '', 2, 0],
    ] }],
  },
  'sales/order-confirm': {
    title: 'Order Confirmation', sub: 'Confirm order and hand over to projects', submitLabel: 'Confirm Order',
    steps: ['Client & Project', 'Scope & Timeline', 'Pricing & Declaration'],
    stepGroups: [
      [{ title: '1. Client & Project Details', icon: 'id', fields: [
        ['Client Name', 'text', '', 1, 1], ['Project Location', 'text', '', 1, 1], ['Contact Details (Phone/Email)', 'text', '', 1, 0],
        ['Billing Name', 'text', '', 1, 0], ['Mobile Number', 'text', '', 1, 1], ['Alternate Mobile Number', 'text', '', 1, 0],
        ['Site Address', 'textarea', '', 1, 1], ['Billing Address', 'textarea', '', 1, 0],
        ['GST Number', 'text', '', 1, 0], ['Email ID / WhatsApp Number', 'text', '', 1, 0], ['Salesperson Name', 'text', '', 1, 1],
        ['Date of Order', 'date', '', 1, 1], ['Proposal Ref No', 'text', '', 1, 1],
      ] }],
      [
        { title: '2. Scope of Work', icon: 'clip', fields: [
          ['Type of Project', 'text', '', 1, 1], ['Project Size/Area', 'text', '', 1, 1],
          ['3D Design', 'check', '3D Design', 1], ['2D Design', 'check', '2D Design', 1],
          ['Transportation Client Scope', 'toggle', 'Yes,No', 1], ['Scaffolding Client Scope', 'toggle', 'Yes,No', 1],
        ] },
        { title: '3. Timeline & Delivery Commitment', icon: 'cal', fields: [
          ['Tentative Start Date', 'date', '', 1, 1], ['Tentative Completion Date', 'date', '', 1, 1],
          ['Lead Time Promised', 'readonly', 'Auto-calculated', 1],
        ] },
      ],
      [
        { title: '4. Pricing & Payment Terms', icon: 'wallet', fields: [
          ['Quoted Price', 'text', '', 1, 1], ['Payment Terms Schedule', 'milestone', '', 2],
        ] },
        { title: '5. Confirmations & Declarations', icon: 'shield', review: true, fields: [
          ['Salesperson Declaration', 'check', 'I confirm that all details communicated to the client and project team are accurate and have been agreed upon. I also acknowledge that the project will commence once the design has been confirmed.', 2],
          ['Signature of Salesperson', 'sign', '', 2, 0],
        ] },
      ],
    ],
  },
  'sales/schedule-appointment': {
    title: 'Schedule New Appointment', sub: 'Book a client meeting or site visit', submitLabel: 'Schedule Appointment',
    groups: [{ title: 'Appointment', icon: 'cal', fields: [
      ['Title', 'text', '', 2, 0],
      ['Lead (Customer)', 'text', '', 1, 0], ['Assign to Manager', 'select', 'Select manager,Praveenraja P,Saravanan', 1, 0],
      ['Phone', 'text', '', 1, 0], ['Location', 'text', '', 1, 0],
      ['Date', 'date', '', 1, 0], ['Start Time', 'time', '', 1, 0],
      ['End Time', 'time', '', 1, 0], ['Status', 'select', 'Waiting,Assigned,Completed,Rescheduled', 1, 0],
    ] }],
  },
  'sales/record-payment': {
    title: 'Record Payment', sub: 'Log a collection against an order', submitLabel: 'Record Payment',
    groups: [{ title: 'Payment', icon: 'wallet', fields: [
      ['Lead ID', 'text', '', 1, 0], ['Invoice ID', 'text', '', 1, 0],
      ['Customer', 'text', '', 2, 0],
      ['Order value (₹)', 'text', '', 1, 0], ['Invoice value (₹)', 'text', '', 1, 0],
      ['Amount collected (₹)', 'text', '', 1, 0], ['Pending payments (₹)', 'text', '', 1, 0],
      ['Upcoming dues (₹)', 'text', '', 1, 0], ['Overdue payments (₹)', 'text', '', 1, 0],
      ['Payment Method', 'select', 'Select Method,Bank Transfer,UPI,Cheque,Cash', 1, 0], ['Transaction ID / Cheque No.', 'text', '', 1, 0],
      ['Payment Date', 'date', '', 1, 0], ['Due date', 'date', '', 1, 0],
      ['Manager', 'select', 'Select Manager,Praveenraja P,Saravanan', 2, 0],
      ['Payment Notes & Remarks', 'textarea', '', 2, 0],
    ] }],
  },
  'sales/file-project': {
    title: 'File Project', sub: 'Confirm order and hand over to projects',
    groups: [{ title: 'Order confirmation', icon: 'folder', fields: [
      ['Lead ID', 'text', '', 1], ['Client Name', 'text', '', 1],
      ['Project Type', 'select', 'PEB,Tensile,Other roofing,2D Design,3D Design', 1], ['Location', 'text', '', 1],
      ['Salesperson', 'select', 'Saravanan,Thariq,Madhan,Agsal', 1], ['Value (₹)', 'text', '', 1],
      ['Notes', 'textarea', '', 2],
    ] }],
  },
  // Procurement forms — fields mirror the live Procurement app form screens.
  'procurement/add-vendor': {
    title: 'Add Vendor', sub: 'Create a supplier record',
    groups: [{ title: 'Vendor details', icon: 'vendor', fields: [
      ['Company / person name', 'text', '', 1], ['Contact Person', 'text', '', 1],
      ['Mobile', 'text', '', 1], ['Email', 'text', '', 1],
      ['GST Number', 'text', '', 1], ['Credit Limit (₹)', 'text', '', 1],
      ['Material / Service', 'text', '', 1], ['Payment Terms', 'select', 'Advance,7 Days,15 Days,30 Days,45 Days', 1],
      ['Address', 'textarea', '', 2], ['Status', 'select', 'Ongoing,Blocked', 1],
    ] }],
  },
  'procurement/add-project': {
    title: 'Add Project', sub: 'Create a project / client order', steps: ['Client & Project', 'Commercials & Schedule'],
    stepGroups: [
      [{ title: 'Client & project', icon: 'build', fields: [
        ['Project Name', 'text', '', 1], ['Project Code', 'text', '', 1],
        ['Client Name', 'text', '', 1], ['Mobile Number', 'text', '', 1],
        ['Alternate Mobile', 'text', '', 1], ['Email / WhatsApp', 'text', '', 1],
        ['GST Number', 'text', '', 1], ['Project Type', 'select', 'PEB,Tensile,2D Design,3D Design,Other', 1],
        ['Project Size / Area', 'text', '', 1], ['Project Location', 'text', '', 1],
        ['Billing Name', 'text', '', 1], ['Billing Address', 'textarea', '', 2], ['Site Address', 'textarea', '', 2],
      ] }],
      [{ title: 'Commercials & schedule', icon: 'wallet', review: true, fields: [
        ['Lead ID / Reference', 'text', '', 1], ['Proposal Ref No', 'text', '', 1],
        ['Salesperson', 'text', '', 1], ['Quoted Price (₹)', 'text', '', 1],
        ['Allocated Budget (₹)', 'text', '', 1], ['Date of Order', 'date', '', 1],
        ['Tentative Start', 'date', '', 1], ['Tentative Completion', 'date', '', 1],
        ['Lead Time Promised', 'text', '', 1], ['Status', 'select', 'Ongoing,On Hold,Completed', 1], ['Notes', 'textarea', '', 2],
      ] }],
    ],
  },
  'procurement/new-po': {
    title: 'New Purchase Order', sub: 'Raise a PO with material line items', steps: ['PO Details', 'Materials & Summary'],
    stepGroups: [
      [{ title: 'PO details', icon: 'receipt', fields: [
        ['PO Number', 'text', '', 1], ['PO Date', 'date', '', 1],
        ['Vendor', 'select', 'MNJ Steel,Hanuman Steel,Popular Steel,Radical Techno', 1], ['Project', 'select', 'PEB,Tensile,Veltech / SVU,Vetri Hyundai', 1],
        ['Delivery Date', 'date', '', 1], ['Payment Method', 'select', 'Bank Transfer,Cheque,UPI,Cash', 1],
        ['Payment Due', 'text', '', 1], ['Tax Type', 'select', 'CGST + SGST,IGST', 1],
        ['Transport (₹)', 'text', '', 1], ['Loading (₹)', 'text', '', 1], ['Terms', 'textarea', '', 2], ['Notes', 'textarea', '', 2],
      ] }],
      [{ title: 'Material items', icon: 'box', review: true, fields: [
        ['Material', 'text', '', 1], ['Size / grade', 'text', '', 1],
        ['Specification', 'text', '', 1], ['Qty', 'text', '', 1],
        ['Unit', 'select', 'Nos,MT,Kg,Sq ft,Rmt', 1], ['Rate (₹)', 'text', '', 1],
        ['Status', 'select', 'Pending,Approved,Completed', 1],
      ] }],
    ],
  },
  'procurement/new-challan': {
    title: 'New Delivery Challan', sub: 'Record a goods movement', steps: ['Challan Details', 'Items & Transport'],
    stepGroups: [
      [{ title: 'Challan details', icon: 'truck', fields: [
        ['DC Number', 'text', '', 1], ['Date', 'date', '', 1],
        ['Vendor', 'select', 'MNJ Steel,Hanuman Steel,Popular Steel', 1], ['Project', 'select', 'PEB,Tensile,Vetri Hyundai', 1],
        ['Related PO', 'text', '', 1], ['Supplier Ref', 'text', '', 1],
        ['Consignee Name', 'text', '', 1], ['Consignee Mobile', 'text', '', 1], ['Consignee Address', 'textarea', '', 2],
        ['Purpose of Movement', 'select', 'Supply,Job Work,Return,Transfer', 1], ['Delivery Status', 'select', 'Pending,Partial,Received', 1],
      ] }],
      [{ title: 'Items & transport', icon: 'box', review: true, fields: [
        ['Material', 'text', '', 1], ['Make', 'text', '', 1],
        ['Qty', 'text', '', 1], ['Unit', 'select', 'Nos,MT,Kg', 1],
        ['Weight', 'text', '', 1], ['Value (₹)', 'text', '', 1],
        ['Driver', 'text', '', 1], ['Driver Mobile', 'text', '', 1], ['Vehicle No', 'text', '', 1], ['Remarks', 'textarea', '', 2],
      ] }],
    ],
  },
  'design/submit-design': {
    title: 'Upload Submittal', sub: 'Submit a design deliverable to the Design Head',
    groups: [{ title: 'Design files', icon: 'folder', fields: [
      ['Deliverable Category', 'select', '2D Drawing / GA Layout,3D Exterior Render,3D Structural Model / BIM,BOQ', 1],
      ['Deliverable Type', 'text', '', 1], ['File Name', 'text', '', 1], ['Submission Version', 'text', '', 1],
      ['Revision Tag', 'text', '', 1], ['Select Design File', 'text', '', 1], ['Engineer Remarks', 'textarea', '', 2],
    ] }],
  },
  'design/new-request': {
    title: 'New Design Request', sub: 'Raise a drawing requirement to the design team',
    groups: [
      { title: 'Request details', icon: 'inbox', fields: [
        ['Request From', 'select', 'Sales Team,Project Team,Internal', 2],
        ['Customer Name', 'text', '', 1, 1], ['Project Name', 'text', '', 1, 1],
        ['Project Type', 'select', 'PEB,Tensile,Warehouse,Cold Storage,Industrial,Other', 1],
        ['Design Type', 'select', '2D + 3D,2D,3D,Structural,BIM', 1],
        ['Service / Scope', 'text', '', 1], ['Priority', 'select', 'Low,Medium,High,Urgent', 1],
        ['Requested By', 'text', '', 1], ['Lead ID', 'text', '', 1],
        ['Due Date', 'date', '', 1], ['Location', 'text', '', 1],
        ['Budget (₹)', 'text', '', 1], ['Timeline', 'text', '', 1],
      ] },
      { title: 'Attachments / Documents', icon: 'folder', fields: [
        ['Attachments', 'file', '', 2], ['Notes', 'textarea', '', 2],
      ] },
    ],
    submitLabel: 'Create Request',
  },
  'design/add-designer': {
    title: 'Add Team Member', sub: 'Add a designer to the design team',
    groups: [{ title: 'Designer details', icon: 'people', fields: [
      ['Full Name', 'text', '', 2, 1],
      ['Role / Title', 'text', '', 2],
      ['Experience', 'text', '', 1], ['Availability', 'select', 'Full-time,Part-time,Contract', 1],
    ] }],
    submitLabel: 'Add Designer',
  },
  'design/upload-document': {
    title: 'Upload Document', sub: 'Add a drawing, spec or reference to the repository',
    groups: [{ title: 'Document', icon: 'doc', fields: [
      ['File', 'file', '', 2, 1],
      ['Category', 'select', '2D Requirements,3D Briefs,BOQ Files,Site References', 1],
      ['Version', 'text', '', 1], ['Project', 'text', '', 2],
    ] }],
    submitLabel: 'Upload',
  },
  'design/create-account': {
    title: 'Create Team Account', sub: 'Grant design portal access',
    groups: [{ title: 'Account', icon: 'id', fields: [
      ['Employee Name', 'text', '', 1], ['Employee ID', 'text', '', 1],
      ['Username', 'text', '', 1], ['Email', 'text', '', 1],
      ['Password', 'password', '', 1], ['Confirm Password', 'password', '', 1],
      ['Designation', 'text', '', 1], ['Access Role', 'select', 'Design Team,Design Head', 1], ['Account Status', 'select', 'Active,Inactive', 1],
    ] }],
  },
  'erm/leave': {
    title: 'Apply Leave / Permission', sub: 'Submit a leave request',
    groups: [{ title: 'Leave details', icon: 'sun', fields: [['Leave Type', 'select', 'Casual Leave,Sick Leave,Earned Leave,Unpaid Leave', 1], ['Start Date', 'date', '', 1], ['End Date', 'date', '', 1], ['Half Day?', 'select', 'No,Yes', 1], ['Reason', 'textarea', '', 2]] }],
  },
  'erm/allowance': {
    title: 'Allowance Claim', sub: 'Submit a travel or petrol claim',
    groups: [{ title: 'Claim', icon: 'receipt', fields: [['Type', 'select', 'Travel,Petrol', 1], ['Date', 'date', '', 1], ['From', 'text', '', 1], ['To', 'text', '', 1], ['Amount (₹)', 'text', '', 1], ['Notes', 'textarea', '', 2]] }],
  },
  'erm/raise-complaint': {
    title: 'Raise a Complaint', sub: 'Your feedback helps us create a better workplace',
    groups: [{ title: 'Complaint', icon: 'shield', fields: [['Subject', 'text', '', 2], ['Priority', 'select', 'Low,Medium,High,Critical', 1], ['Category', 'text', '', 1], ['Detailed Description', 'textarea', '', 2]] }],
  },
  'execution/daily-updates-form': {
    title: 'Submit Daily Update', sub: 'Submit progress for your site',
    groups: [{ title: 'Site update', icon: 'activity', fields: [
      ['Select site', 'select', '— Select site —,PEB,Tensile,GI Tuff', 1], ['Report Date', 'date', '', 1],
      ["Today's Work", 'textarea', '', 2], ["Tomorrow's Plan", 'textarea', '', 2],
      ['Material', 'text', '', 1], ['Material Status', 'select', 'Required,Ordered,Delivered', 1],
      ['Project Status', 'select', 'Work In Progress,On Hold,Completed,Delayed', 1], ['Photos', 'text', '', 1],
    ] }],
  },
  'execution/design-request': {
    title: 'New Design Request', sub: 'Raise a design requirement to the Design team',
    groups: [{ title: 'Request', icon: 'ruler', fields: [
      ['Project Name', 'text', '', 1, 1], ['Client / Customer', 'text', '', 1],
      ['Project Type', 'select', 'PEB,Tensile,Warehouse,Cold Storage,Other', 1], ['Priority', 'select', 'Low,Medium,High,Urgent', 1],
      ['Design Requirement', 'textarea', '', 2, 1], ['Additional Details', 'textarea', '', 2],
      ['Due Date', 'date', '', 1], ['Handover / Project Ref', 'text', '', 1],
      ['Reference files', 'file', '', 2],
    ] }],
    submitLabel: 'Submit to Design Team',
  },
}

// Create-login form shared across every module's "Team & Logins" page
const createLogin = (mod) => ({
  title: 'Create Login', sub: `Grant ${mod} portal access to a team member`,
  steps: ['Member Details', 'Access & Review'],
  stepGroups: [
    [{
      title: 'Member details', icon: 'id', fields: [
        ['Full Name', 'text', '', 1], ['Employee ID', 'text', '', 1],
        ['Role / Designation', 'text', '', 1], ['Department', 'select', 'Sales,Design,Execution,Procurement,HRM,Accounts,Software Dev', 1],
        ['Email', 'text', '', 1], ['Phone', 'text', '', 1],
      ],
    }],
    [{
      title: 'Credentials & access', icon: 'lock', review: true, fields: [
        ['Username', 'text', '', 1], ['Temporary Password', 'password', '', 1],
        ['Access Level', 'select', 'Member,Manager,Head,Admin', 1], ['Status', 'select', 'Active,Inactive', 1],
      ],
    }],
  ],
})
;['sales', 'design', 'execution', 'procurement', 'erm', 'hrms'].forEach(m => {
  FORMS[`${m}/create-login`] = createLogin(MODULES[m]?.name || m)
})

// Which list sections open a form via their primary button
export const NEW_FORM = {
  'hrms/employees': 'add-employee',
  'sales/lead-management': 'add-lead',
  'sales/quotations': 'quotation-form', 'sales/appointments': 'schedule-appointment',
  'sales/payment-collection': 'record-payment', 'sales/order-confirmation': 'order-confirm',
  'execution/daily-updates': 'daily-updates-form',
  'execution/design-requests': 'design-request',
  'procurement/vendors': 'add-vendor', 'procurement/projects': 'add-project',
  'procurement/purchase-orders': 'new-po', 'procurement/delivery-challan': 'new-challan',
  'design/design-requests': 'new-request', 'design/design-team': 'add-designer',
  'design/documents': 'upload-document', 'design/team-accounts': 'create-account',
  'sales/team-logins': 'create-login',
  'execution/team-logins': 'create-login', 'procurement/team-logins': 'create-login',
  'erm/team-logins': 'create-login', 'hrms/team-logins': 'create-login',
  'erm/attendance': 'leave',
}

export const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
