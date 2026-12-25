// Maps a generic FormPage (sections.js) submission to a real backend write, so "Add X" forms
// actually persist instead of only showing a toast. Keyed by `${moduleId}/${formKey}`.
// Each entry: { path, map(vals) -> payload }. The backend auto-generates ids (LD-/QT-/… via its
// Counter), so the payload carries only the business fields. Add an entry here to wire a form.
import { api } from './api.js'

const today = () => new Date().toLocaleDateString('en-GB') // dd/mm/yyyy
const pick = (v) => (v == null ? '' : String(v))
const notPlaceholder = (v) => (/^select /i.test(pick(v)) ? '' : pick(v))
const money = (v) => Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')) || 0

export const FORM_SUBMIT = {
  'sales/add-lead': {
    path: '/sales/leads',
    map: (v) => ({
      date: today(),
      name: pick(v['Customer Name']),
      company: pick(v['Company Name']),
      phone: pick(v['Phone Number']),
      email: pick(v['Email Address']),
      source: notPlaceholder(v['Lead Source']),
      services: notPlaceholder(v['Service']),
      workType: notPlaceholder(v['Service']),
      location: pick(v['Project Location']),
      manager: notPlaceholder(v['Assigned Manager']) || 'Unassigned',
      expectedStart: notPlaceholder(v['Expected Timeline']),
      followUp: pick(v['Next Follow-up Date & Time']),
      status: notPlaceholder(v['Status']) || 'NEW LEAD',
      projectType: notPlaceholder(v['Project Type']),
      area: pick(v['Approximate Area'] || v['Area (sq ft)']),
      designReq: notPlaceholder(v['Design Required?']) || 'No',
      notes: pick(v['Notes'] || v['Remarks'] || ''),
    }),
  },

  'sales/quotation-form': {
    path: '/sales/quotations',
    map: (v) => ({
      leadId: notPlaceholder(v['Lead ID']) === 'Pending Generation' ? '' : pick(v['Lead ID']),
      client: pick(v['Client Name']),
      services: notPlaceholder(v['Services']),
      description: notPlaceholder(v['Quotation Type']) || pick(v['Client Name']),
      amount: money(v['Project Value (₹)']),
      approvalStatus: 'Pending',
      quotationStatus: 'In Preparation',
    }),
  },

  'sales/order-confirm': {
    path: '/sales/orders',
    map: (v) => ({
      leadId: pick(v['Lead ID']),
      client: pick(v['Client Name']),
      type: pick(v['Type of Project']),
      location: pick(v['Project Location']),
      salesperson: pick(v['Salesperson Name']),
      value: money(v['Quoted Price']),
      mobile: pick(v['Mobile Number']),
      gst: pick(v['GST Number']),
      proposalRef: pick(v['Proposal Ref No']),
      dateOfOrder: pick(v['Date of Order']),
      status: 'Confirmed',
    }),
  },

  'sales/schedule-appointment': {
    path: '/sales/appointments',
    map: (v) => ({
      title: pick(v['Title']),
      customer: pick(v['Lead (Customer)']),
      manager: notPlaceholder(v['Assign to Manager']),
      phone: pick(v['Phone']),
      location: pick(v['Location']),
      date: pick(v['Date']),
      startTime: pick(v['Start Time']),
      endTime: pick(v['End Time']),
      status: notPlaceholder(v['Status']) || 'Waiting',
      type: 'Meeting',
    }),
  },

  'sales/record-payment': {
    path: '/sales/payments',
    map: (v) => ({
      leadId: pick(v['Lead ID']),
      invoiceId: pick(v['Invoice ID']),
      customer: pick(v['Customer']),
      orderValue: money(v['Order value (₹)']),
      invoiceValue: money(v['Invoice value (₹)']),
      amountCollected: money(v['Amount collected (₹)']),
      pendingPayments: money(v['Pending payments (₹)']),
      upcomingDues: money(v['Upcoming dues (₹)']),
      overduePayments: money(v['Overdue payments (₹)']),
      method: notPlaceholder(v['Payment Method']),
      refNo: pick(v['Transaction ID / Cheque No.']),
      dueDate: pick(v['Due date']),
      manager: notPlaceholder(v['Manager']),
      notes: pick(v['Payment Notes & Remarks']),
    }),
  },

  // --- Execution ---
  'execution/daily-updates-form': {
    path: '/execution/daily-reports',
    map: (v) => ({
      siteName: notPlaceholder(v['Select site']), projectName: notPlaceholder(v['Select site']),
      date: pick(v['Report Date']) || today(),
      todaysWork: pick(v["Today's Work"]) ? [pick(v["Today's Work"])] : [],
      tomorrowPlan: pick(v["Tomorrow's Plan"]) ? [pick(v["Tomorrow's Plan"])] : [],
      materialRequired: pick(v['Material']), materialStatus: notPlaceholder(v['Material Status']),
      status: notPlaceholder(v['Project Status']) || 'Work In Progress',
    }),
  },
  // Raising a design requirement from Execution goes to the Design team (cross-module).
  'execution/design-request': {
    path: '/design/requests',
    map: (v) => ({
      projectName: pick(v['Project Name']), clientName: pick(v['Client / Customer']),
      projectType: notPlaceholder(v['Project Type']), priority: notPlaceholder(v['Priority']) || 'Medium',
      designType: pick(v['Design Requirement']), notes: pick(v['Additional Details']),
      dueDate: pick(v['Due Date']), handoverRef: pick(v['Handover / Project Ref']),
      requestFrom: 'Project Team', status: 'New',
    }),
  },

  // --- Design ---
  'design/new-request': {
    path: '/design/requests',
    map: (v) => ({
      requestFrom: notPlaceholder(v['Request From']) || 'Sales Team',
      clientName: pick(v['Customer Name']), projectName: pick(v['Project Name']),
      projectType: notPlaceholder(v['Project Type']), designType: notPlaceholder(v['Design Type']),
      priority: notPlaceholder(v['Priority']) || 'Medium', requestedBy: pick(v['Requested By']),
      leadId: pick(v['Lead ID']), dueDate: pick(v['Due Date']), projectLocation: pick(v['Location']),
      notes: pick(v['Notes']), status: 'New', assignedDesigner: 'Unassigned',
    }),
  },
  'design/add-designer': {
    path: '/design/designers',
    map: (v) => ({
      name: pick(v['Full Name']), role: pick(v['Role / Title']),
      exp: pick(v['Experience']), availability: notPlaceholder(v['Availability']) || 'Full-time',
    }),
  },
  // --- HRMS ---
  'hrms/add-employee': {
    path: '/hrms/employees',
    map: (v) => ({
      firstName: pick(v['First Name']), lastName: pick(v['Last Name']),
      fullName: [pick(v['First Name']), pick(v['Last Name'])].filter(Boolean).join(' '),
      email: pick(v['Email']), phone: pick(v['Phone']), username: pick(v['Username']),
      employeeId: pick(v['Employee ID']) || undefined,
      departmentName: notPlaceholder(v['Department']), designationTitle: pick(v['Designation']),
      assignedTo: pick(v['Reporting Manager']), dateOfJoining: pick(v['Date of Joining']),
      employmentType: notPlaceholder(v['Employment Type']), workLocation: pick(v['Work Location']),
      salary: money(v['Monthly Salary (₹)']), dob: pick(v['Date of Birth']),
      gender: notPlaceholder(v['Gender']), bloodGroup: notPlaceholder(v['Blood Group']),
      maritalStatus: notPlaceholder(v['Marital Status']),
      street: pick(v['Street']), city: pick(v['City']), pincode: pick(v['Pincode']),
      qualification: notPlaceholder(v['Highest Qualification']), specialization: pick(v['Specialization']),
      institution: pick(v['Institution']), yearOfPassing: pick(v['Year of Passing']),
      experience: pick(v['Total Experience (yrs)']), previousCompany: pick(v['Previous Company']),
      status: 'Active',
    }),
  },

  'design/upload-document': {
    path: '/design/documents',
    map: (v) => ({
      name: pick(v['File']) || `${pick(v['Project']) || 'Document'}${v['Category'] ? ' — ' + notPlaceholder(v['Category']) : ''}`,
      category: notPlaceholder(v['Category']) || '2D Requirements',
      version: pick(v['Version']) || 'v1', projectName: pick(v['Project']),
      uploadDate: today(), uploadedBy: 'Design Team',
    }),
  },
}

// Returns true if this form has a backend wiring.
export const hasSubmit = (moduleId, formKey) => !!FORM_SUBMIT[`${moduleId}/${formKey}`]

// Persist a FormPage submission. Returns { ok:true } or { ok:false, error }.
export async function submitForm(moduleId, formKey, vals) {
  const entry = FORM_SUBMIT[`${moduleId}/${formKey}`]
  if (!entry) return { ok: false, error: 'not-wired' }
  try {
    const r = await api.post(entry.path, entry.map(vals))
    return { ok: !!(r && r.success !== false), data: r && r.data }
  } catch (e) {
    return { ok: false, error: e.message || 'Save failed' }
  }
}
