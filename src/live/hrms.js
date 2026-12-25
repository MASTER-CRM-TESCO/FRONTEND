// Adapters: backend records → the object/array row shapes HrmsPages.jsx renders.
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-GB').replace(/\//g, '-') : '—')
const nm = (e) => (e.fullName || `${e.firstName || ''} ${e.lastName || ''}`).trim()

// Employees → {name,id,dept,role,manager,status,email}
export const employeeRows = (d) => d.map((e) => withIdE({
  name: nm(e), id: e.employeeId || '—', dept: e.departmentName || '—', role: e.designationTitle || '—',
  manager: e.assignedTo || '—', status: e.status || 'Active', email: e.email || '—',
}, e))
const withIdE = (row, src) => { try { Object.defineProperty(row, '_id', { value: src.employeeId ?? src._id, enumerable: false }); Object.defineProperty(row, '_live', { value: true, enumerable: false }) } catch { /* noop */ } return row }
// attach the Mongo _id (and source record) as non-enumerable fields so a row can be deleted/updated
const withId = (row, src) => { try { Object.defineProperty(row, '_id', { value: src._id ?? src.id, enumerable: false }); Object.defineProperty(row, '_rec', { value: src, enumerable: false }) } catch { /* noop */ } return row }
// Departments → {name,manager,count,status}
export const departmentRows = (d) => d.map((x) => withId({ name: x.name || '', manager: x.manager || '—', count: x.count || 0, status: x.status || 'Active' }, x))
// Designations → {title,dept,count}
export const designationRows = (d) => d.map((x) => withId({ title: x.title || '', dept: x.dept || '—', count: x.count || 0 }, x))
// Leave requests → {name,role,type,duration,range,reason,manager,status,kind} (+ non-enum _id)
export const leaveRows = (d) => d.map((x) => withId({
  name: x.employeeName || x.name || '—', role: x.role || x.designation || '—', type: x.leaveType || x.type || 'Leave',
  duration: x.duration || (x.days ? `${x.days} day${x.days > 1 ? 's' : ''}` : '—'), range: x.dateRange || fmt(x.date) || '—',
  reason: x.reason || '—', manager: x.manager || x.assignedTo || '—', status: x.status || 'Pending',
  kind: /permission/i.test(x.leaveType || x.type || '') ? 'permission' : 'leave',
}, x))
// Attendance → {name,id,role,dept,in,out,hrs,status}
export const attendanceRows = (d) => d.map((a) => ({
  name: a.employeeName || '', id: a.employeeId || '—', role: a.role || '—', dept: a.department || '—',
  in: a.checkIn || '—', out: a.checkOut || '—', hrs: a.workHours || '—', status: a.status || 'Present',
}))
// Announcements → [title, category, priority, body, by, date]
export const announcementRows = (d) => d.map((a) => [a.title || '', a.category || 'General', a.priority || 'Low', a.description || '', a.postedBy || a.createdByName || 'HR', fmt(a.publishDate || a.createdAt)])
// Assets → {name,id,type,serial,emp,status} (+ non-enum _id)
export const assetRows = (d) => d.map((a) => withId({ name: a.name || '', id: a.assetId || a.id || '—', type: a.type || '—', serial: a.serial || '—', emp: a.emp || '—', status: a.status || 'Available' }, a))
// Allowances → {reqId,employee,type,route,distance,claim,approvedAmt,rejectedAmt,manager,status} (+ _id)
export const allowanceRows = (d) => d.map((a) => withId({ reqId: a.reqId || a.id || '—', employee: a.employee || a.employeeName || '—', type: a.type || 'petrol', route: a.route || '—', distance: a.distance || '—', claim: a.claim || 0, approvedAmt: a.approvedAmt || 0, rejectedAmt: a.rejectedAmt || 0, manager: a.manager || '—', status: a.status || 'Pending' }, a))
// Complaints → {id,name,subject,pri,date,status} (+ _id)
export const complaintRows = (d) => d.map((c) => withId({ id: c.employeeId || '—', name: c.name || c.employeeName || '—', subject: c.subject || '', pri: c.priority || 'Medium', date: fmt(c.createdAt), status: c.status || 'Open' }, c))
// Payslips / payroll → {name,id,dept,sal,pay,status} (+ _id)
export const payrollRows = (d) => d.map((p) => withId({ name: p.name || '—', id: p.employeeId || '—', dept: p.department || '—', sal: p.salary || 0, pay: p.payable || p.salary || 0, status: p.status || 'Pending' }, p))
