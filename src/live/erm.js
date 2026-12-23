// Adapters: backend ERM records → the row shapes ErmPages.jsx renders.
const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '')
const dmy = (s) => { if (!s) return '—'; const d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('en-GB').replace(/\//g, '-') }
const tm = (d) => (d ? new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—')
const today = new Date().toISOString().slice(0, 10)

// Attendance history → [date, checkIn, checkOut, workedHrs, Status, isToday]
export const ermAttendanceRows = (d) => d.map((a) => [
  dmy(a.date), tm(a.checkIn), tm(a.checkOut), a.workedHours ? `${a.workedHours}` : '00:00', cap(a.status), a.date === today,
])
// Payslips → [monthLabel, '₹net', status]
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const ermPayslipRows = (d) => d.map((p) => [p.monthLabel || `${p.month}/${p.year}`, inr(p.netPay), cap(p.status || 'processed')])
