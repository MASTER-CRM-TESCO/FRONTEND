// Adapters: backend records → the object/array row shapes HrmsPages.jsx renders.
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-GB').replace(/\//g, '-') : '—')
const nm = (e) => (e.fullName || `${e.firstName || ''} ${e.lastName || ''}`).trim()

// Employees → {name,id,dept,role,manager,status,email}
export const employeeRows = (d) => d.map((e) => ({
  name: nm(e), id: e.employeeId || '—', dept: e.departmentName || '—', role: e.designationTitle || '—',
  manager: e.assignedTo || '—', status: e.status || 'Active', email: e.email || '—',
}))
// Departments → {name,manager,count,status}
export const departmentRows = (d) => d.map((x) => ({ name: x.name || '', manager: x.manager || '—', count: x.count || 0, status: x.status || 'Active' }))
// Designations → {title,dept,count}
export const designationRows = (d) => d.map((x) => ({ title: x.title || '', dept: x.dept || '—', count: x.count || 0 }))
// Attendance → {name,id,role,dept,in,out,hrs,status}
export const attendanceRows = (d) => d.map((a) => ({
  name: a.employeeName || '', id: a.employeeId || '—', role: a.role || '—', dept: a.department || '—',
  in: a.checkIn || '—', out: a.checkOut || '—', hrs: a.workHours || '—', status: a.status || 'Present',
}))
// Announcements → [title, category, priority, body, by, date]
export const announcementRows = (d) => d.map((a) => [a.title || '', a.category || 'General', a.priority || 'Low', a.description || '', a.postedBy || a.createdByName || 'HR', fmt(a.publishDate || a.createdAt)])
