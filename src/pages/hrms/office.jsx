// Payroll, announcements, the complaint register and HR's own settings.
import { useState } from 'react'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { useUser } from '../../lib/auth.js'
import { useHrmsSession } from '../../lib/hrmsAuth.js'
import { formDialog, infoDialog, closeDialog, confirmDialog } from '../../lib/dialog.jsx'
import { printPayslip, linesOf } from '../../lib/payslip.js'
import { openFile } from '../../lib/files.js'
import { pref, setPref } from '../../lib/prefs.js'
import { toast } from '../../lib/toast.jsx'
import { useApi } from '../../live/useLive.js'
import { ListState } from '../../components/ListPage.jsx'
import { dmy, inr, num, uniq, words, monthName, amountInWords } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, MonthSelect, drawerForm, removeRecord, matches, avColor, initials, monthNow, shiftMonth, Downloads, monthsOnRecord } from './kit.jsx'

/* ===== PAYROLL MANAGEMENT ===== */
const EARN = [['basicSalary', 'Basic + DA'], ['hraAllowance', 'HRA'], ['performanceBonus', 'Performance bonus'], ['otherEarnings', 'Other earnings']]
const DEDUCT = [['providentFund', 'PF'], ['otherDeductions', 'Professional Tax'], ['incomeTax', 'Income Tax'], ['healthInsurance', 'Health insurance'], ['lopDeduction', 'Loss of pay']]

// What the uploaded report would create. HR picks the lines and assigns names it did not match.
function Review({ data, period, staff }) {
  const [rows, setRows] = useState(data.rows.map((r) => ({ ...r, on: !!r.employeeId && r.netPay > 0 }))), [busy, setBusy] = useState(false)
  const set = (i, p) => setRows((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)))
  const chosen = rows.filter((r) => r.on), labour = data.type === 'labour', flagged = rows.filter((r) => r.employeeId && r.flags.length)
  const TALLY = [['Rows', rows.length], ['Matched', rows.filter((r) => r.employeeId).length], ['Unmatched', rows.filter((r) => !r.employeeId).length], ['Flagged', flagged.length]]
  const amount = (r, f) => (r.netPay == null ? '—' : inr(f(r)))
  const preview = (r) => { const e = staff.find((x) => x.employeeId === r.employeeId); printPayslip({ ...r, monthLabel: monthName(period.month, period.year) }, e) }
  const commit = async () => {
    setBusy(true)
    const ok = await act(() => api.post('/hrms/payroll/commit', { ...period, type: data.type, rows: chosen.map((r) => ({ employeeId: r.employeeId, raw: r.raw })) }), (r) => `${r.data.generated} payslips saved for ${monthName(period.month, period.year)}`)
    setBusy(false)
    if (ok) closeDialog()
  }
  return (
    <div className="hrms-scope">
      <p style={{ margin: 0, color: 'var(--mut)', fontSize: 13.5 }}><b>{labour ? 'LABOUR REPORT' : 'EMPLOYEE REPORT'}</b> · {data.type === 'labour' ? 'Labour report: wages are days × rate, plus overtime.' : 'Employee report: amounts come from each person’s salary on record.'} Payslips that already exist for {monthName(period.month, period.year)} are replaced.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>{TALLY.map(([l, n]) => <span key={l} className={`h-badge ${l === 'Matched' ? 'green' : n && l !== 'Rows' ? 'amber' : 'gray'}`}>{l}: {n}</span>)}</div>
      <div className="h-table-wrap" style={{ maxHeight: '52vh', overflow: 'auto', marginTop: 12 }}><table className="h-table">
        <thead><tr><th><input type="checkbox" aria-label="Select all" checked={rows.some((r) => r.employeeId) && rows.every((r) => r.on || !r.employeeId)} onChange={(e) => setRows((l) => l.map((r) => ({ ...r, on: e.target.checked && !!r.employeeId })))} /></th><th>Name</th><th>Employee</th><th>Paid Days</th><th>{labour ? 'Wages' : 'Basic+DA'}</th><th>{labour ? 'OT' : 'HRA'}</th><th>Deductions</th><th>Net Pay</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.line}>
            <td><input type="checkbox" aria-label={`Select ${r.name}`} checked={r.on} disabled={!r.employeeId} onChange={(e) => set(i, { on: e.target.checked })} /></td>
            <td><b>{r.name}</b><div className="h-emp-sub">{r.designation}</div></td>
            <td><select className="h-select" style={{ height: 34, maxWidth: 200 }} aria-label={`Employee for ${r.name}`} value={r.employeeId} onChange={(e) => set(i, { employeeId: e.target.value, on: !!e.target.value, netPay: undefined, flags: [], assigned: !!e.target.value })}><option value="">Not matched. Assign employee…</option>{staff.map((s) => <option key={s.employeeId} value={s.employeeId}>{s.name} ({s.employeeId})</option>)}</select></td>
            <td>{r.paidDays}</td><td>{amount(r, (x) => x.earnings.basicSalary)}</td><td>{amount(r, (x) => x.earnings.hraAllowance)}</td><td>{amount(r, (x) => x.totalDeductions)}</td><td>{r.netPay == null ? (r.employeeId ? 'Worked out on saving' : '—') : inr(r.netPay)}</td><td><Pill text={!r.employeeId ? 'Unmatched' : r.flags.length ? 'Flagged' : 'OK'} kind={!r.employeeId ? 'gray' : r.flags.length ? 'amber' : 'green'} />{r.assigned && <div className="h-emp-sub">assigned by you</div>}</td><td>{r.employeeId && r.netPay != null && <Btn title="Preview or download this payslip" onClick={() => preview(r)}>PDF</Btn>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {flagged.length > 0 && <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 14px', marginTop: 12, fontSize: 12.5 }}><b>Flags for HR review</b>{flagged.map((r) => <div key={r.line}><b>{r.name}:</b> {r.flags.join(' ')}</div>)}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 14 }}><span className="h-emp-sub" style={{ flex: '1 1 260px' }}>{chosen.length} selected. Unmatched rows are skipped. Flagged rows are saved with the salary-structure values; adjust the employee record if the report is correct.</span><Acts><button className="hbtn" disabled={busy} onClick={closeDialog}>Cancel</button><button className="hbtn pri" disabled={busy || !chosen.length} onClick={commit}>{busy ? 'Pushing…' : `Confirm & push ${chosen.length} payslip${chosen.length === 1 ? '' : 's'}`}</button></Acts></div>
    </div>
  )
}
function Slip({ slip, r }) {
  const block = (t, kind, total) => <><h4 style={{ margin: '16px 0 4px', fontSize: 14, fontWeight: 800 }}>{t}</h4>{[...linesOf(kind, slip[kind]), ['Total', total]].map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 13.5, fontWeight: l === 'Total' ? 800 : 500 }}><span>{l}</span><span>{inr(v)}</span></div>)}</>
  const SUMMARY = [['Employee Name', r.name], ['Designation', r.designation], ['Employee ID', r.employeeId], ['Date of Joining', dmy(r.joiningDate, '')], ['Pay Period', slip.monthLabel], ['PF A/C Number', r.pfAccountNumber], ['UAN', r.uan]]
  return <div><h4 style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 800 }}>EMPLOYEE SUMMARY</h4><div className="dlg-grid" style={{ gap: '4px 24px' }}>{SUMMARY.map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--mut)' }}>{l}</span><b style={{ textAlign: 'right' }}>{v || '—'}</b></div>)}</div>
    {block('Earnings', 'earnings', slip.totalGross)}{block('Deductions', 'deductions', slip.totalDeductions)}<p style={{ fontSize: 17, fontWeight: 800, color: '#166534', textAlign: 'right' }}>Net pay {inr(slip.netPay)}</p><p style={{ margin: 0, fontSize: 13, color: 'var(--mut)', textAlign: 'right' }}>{amountInWords(slip.netPay)}</p></div>
}
export function HrmsPayroll() {
  const [m, setM] = useState(shiftMonth(monthNow(), -1)), [q, setQ] = useState(''), [busy, setBusy] = useState('')
  const res = useApi(`/hrms/payroll?month=${m.month}&year=${m.year}`, (r) => r), rows = res.data?.data || [], reqs = res.data?.requests || []
  const label = monthName(m.month, m.year), done = (r) => r.payslip?.status === 'processed'
  // As in the original HRMS, payslips come from the uploaded report of a finished month.
  const status = (r) => (done(r) ? 'Generated' : !r.working ? 'Terminated' : r.payslip ? 'Requested' : 'Pending')
  const missing = () => (res.data?.reported ? 'Not in report' : 'Report Not Uploaded')
  const shown = rows.filter((r) => matches(q, r.name, r.employeeId, r.department)), made = rows.filter(done).length
  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = ''
    if (!file) return
    setBusy('upload')
    try {
      const j = await api.send(`/hrms/payroll/parse?month=${m.month}&year=${m.year}`, file)
      infoDialog({ title: `Review payroll import: ${file.name}`, width: 1080, plain: true, body: <Review data={j.data} period={m} staff={rows.filter((x) => x.working)} /> })
    } catch (x) { toast(x.message, 'error') } finally { setBusy('') }
  }
  const removeMonth = async () => {
    if (await confirmDialog({ title: `Delete the uploaded report for ${label}?`, message: `${made} payslips will be deleted. Employees who had requested theirs go back to the waiting list. This cannot be undone.`, confirmLabel: 'Delete', danger: true })) act(() => api.post('/hrms/payroll/delete', m), (r) => `${r.data.deleted} payslips deleted`)
  }
  // `p` is the month, which for a request can be another one than the month on screen.
  const edit = (r, p = m) => {
    const label = monthName(p.month, p.year), s = p === m && done(r) ? r.payslip : r.estimate, vals = { ...s.earnings, ...s.deductions }
    formDialog({
      title: `${p === m && done(r) ? 'Edit' : 'Create'} Payslip`, submitLabel: p === m && done(r) ? 'Save Changes' : 'Create Payslip', width: 640, message: `Modify salary details for ${r.name}, ${label}. The employee gets the payslip in ERM as soon as it is saved.`,
      values: { ...Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, String(v)])), pfAccountNumber: r.pfAccountNumber, uan: r.uan },
      fields: [{ k: 'id', label: 'Employee ID', type: 'readonly', value: () => r.employeeId }, { k: 'nm', label: 'Employee Name', type: 'readonly', value: () => r.name }, { k: 'dp', label: 'Department', type: 'readonly', value: () => r.department || '—' }, { k: 'pp', label: 'Pay Period', type: 'readonly', value: () => label },
        { k: '#1', type: 'head', label: 'Earnings' }, ...EARN.map(([k, l]) => ({ k, label: `${l} (₹)`, type: 'amount' })), { k: '#2', type: 'head', label: 'Deductions' }, ...DEDUCT.map(([k, l]) => ({ k, label: `${l} (₹)`, type: 'amount' })),
        { k: '#3', type: 'head', label: 'PF / UAN Details' }, { k: 'pfAccountNumber', label: 'PF A/C Number', placeholder: 'e.g. KA/BNG/0000000/000/0000000', help: 'Leave blank while PF is not in use.' }, { k: 'uan', label: 'UAN', placeholder: '12-digit UAN', check: (v) => (/^\d{12}$/.test(v) ? '' : 'UAN has 12 digits') }, { k: 'net', label: 'Net pay', type: 'readonly', value: (v) => inr(EARN.reduce((t, [k]) => t + num(v[k]), 0) - DEDUCT.reduce((t, [k]) => t + num(v[k]), 0)) }],
      onSubmit: async (v) => { const g = (l) => Object.fromEntries(l.map(([k]) => [k, num(v[k])])); saved('Payslip saved', await api.patch(`/hrms/payroll/${encodeURIComponent(r.employeeId)}`, { month: p.month, year: p.year, earnings: g(EARN), deductions: g(DEDUCT), pfAccountNumber: v.pfAccountNumber || '', uan: v.uan || '' })) },
    })
  }
  const preview = (r) => infoDialog({ title: 'Employee Payslip', width: 560, body: <Slip slip={{ ...r.payslip, monthLabel: label }} r={r} />, foot: <button className="btn pri" onClick={() => printPayslip(r.payslip, r)}><Icon name="download" size={14} color="#fff" /> Print / Download PDF</button> })
  return (
    <div className="hrms-scope">
      <HHead title="Payroll Management" sub="Manage Indian salaries, PF, TDS, and financial distribution.">
        <MonthSelect value={m} onChange={setM} from={1} count={monthsOnRecord() - 1} aria-label="Pay period" />
        <Downloads name={`payroll-${m.year}-${m.month}`} title={`Payroll, ${label}`} cols={['Employee', 'Emp ID', 'Department', 'Monthly Salary', 'Gross', 'Deductions', 'Payable', 'Status']} rows={shown.map((r) => { const s = done(r) ? r.payslip : r.estimate; return [r.name, r.employeeId, r.department, r.salary, s.totalGross, s.totalDeductions, s.netPay, status(r)] })} />
        {made > 0 && <button className="hbtn" style={{ color: '#dc2626' }} onClick={removeMonth}><Icon name="trash" size={14} /> Delete Report</button>}
        <label className="hbtn pri" style={{ cursor: 'pointer' }}><Icon name="upload" size={14} color="#fff" /> {busy ? 'Reading…' : 'Upload Report'}<input type="file" accept=".xlsx,.csv" onChange={upload} disabled={!!busy || !rows.length} style={{ display: 'none' }} /></label>
      </HHead>
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Payslip Requests <span className="h-badge amber" style={{ marginLeft: 6 }}>{reqs.length} pending</span></div><div className="card-subtitle">Filed by employees on ERM Mobile / ERM Web.</div></div>
        <HTable bare size={5} rows={reqs} res={res} empty="No payslip requests. Employees will appear here the moment they tap “Request payslip”." cols={['Employee', 'Emp ID', 'Requested for', 'Requested at', 'Status', 'Action']} row={(r) => <tr key={r._id}><td><Emp name={r.employeeName} /></td><td>{r.employeeId}</td><td>{r.monthLabel}</td><td style={{ color: 'var(--h-mut)' }}>{dmy(r.requestedAt)}</td><td><Pill text="Pending HR" kind="amber" /></td><td>{rows.some((x) => x.employeeId === r.employeeId) ? <button className="hbtn sm pri" onClick={() => edit(rows.find((x) => x.employeeId === r.employeeId), r)}>Create</button> : '—'}</td></tr>} />
      </div>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search payroll records…" /></div>
      <HTable cols={['Employee', 'Pay Period', 'Monthly Salary', 'Payable Amount', 'Status', 'Action']} rows={shown} res={res} empty={rows.length ? 'No records match.' : 'No employees yet.'} row={(r) => (
        <tr key={r.employeeId}>
          <td><Emp name={r.name} sub={`${r.employeeId} · ${r.department || '—'}`} /></td><td>{label}</td><td style={{ fontWeight: 600 }}>{inr(r.salary)}</td>
          <td style={{ fontWeight: 700, color: done(r) ? '#166534' : 'var(--h-light)' }}>{done(r) ? inr(r.payslip.netPay) : <>{missing()}{r.working && <div className="h-emp-sub">Estimate {inr(r.estimate.netPay)}</div>}</>}</td><td><Pill text={status(r)} /></td>
          <td><Acts>{done(r) && <Btn onClick={() => preview(r)}>Payslip</Btn>}{(done(r) || r.working) ? <Btn onClick={() => edit(r)}>{done(r) ? 'Edit' : 'Create Payroll'}</Btn> : <span className="h-emp-sub">Terminated employee</span>}</Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== ANNOUNCEMENTS ===== */
const CATS = ['General', 'Event', 'Benefits', 'Policy', 'Office', 'HR', 'Holiday', 'Training', 'Other']
export function HrmsAnnouncements() {
  const res = useApi('/hrms/announcements'), rows = res.data || [], [cat, setCat] = useState('All'), [q, setQ] = useState('')
  const shown = rows.filter((a) => (cat === 'All' || a.category === cat) && matches(q, a.title, a.description)).sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0))
  const form = (a) => drawerForm({
    title: a ? 'Edit Announcement' : 'New Announcement', submitLabel: a ? 'Update' : 'Post Now', message: a ? '' : 'Every employee gets this in ERM, on the web and on their phone.', values: a || { category: 'General', priority: 'Low', attachments: [] },
    fields: [{ k: 'title', label: 'Title', required: true, placeholder: 'e.g., Upcoming Holiday Schedule' }, { k: 'category', label: 'Category', type: 'select', required: true, options: CATS }, { k: 'priority', label: 'Priority', type: 'chips', required: true, wide: true, options: uniq(['Low', 'Medium', 'High', 'Urgent', a?.priority]) }, { k: 'description', label: 'Content', type: 'textarea', required: true, placeholder: 'Share details about the announcement...' }, { k: 'attachments', label: 'Attachments', type: 'files', help: 'Up to 5 MB each.' }, { k: 'isPinned', label: 'Keep at the top', type: 'check' }],
    onSubmit: async (v) => { const b = { title: v.title.trim(), category: v.category, priority: v.priority, description: v.description.trim(), attachments: v.attachments || [], isPinned: !!v.isPinned }; await (a ? api.patch(`/hrms/announcements/${a._id}`, b) : api.post('/hrms/announcements', b)); saved(a ? 'Announcement updated' : 'Announcement posted') },
  })
  const edge = (p) => (['High', 'Urgent'].includes(p) ? '#ef4444' : p === 'Medium' ? '#f59e0b' : '#43a047')
  return (
    <div className="hrms-scope">
      <HHead title="Company Announcements" sub="Stay updated with the latest news and updates across the organization."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Post Announcement</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search announcements…" /><div className="h-tabs">{['All', ...uniq(rows.map((a) => a.category))].map((c) => <button key={c} className={`h-tab ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div></div>
      {!shown.length && <div className="card"><ListState loading={res.loading} error={res.data ? '' : res.error} onRetry={res.reload} text={rows.length ? 'No announcements match.' : 'No announcements yet. Use Post Announcement to create one.'} /></div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {shown.map((a) => (
          <div key={a._id} className="card" style={{ borderLeft: `4px solid ${edge(a.priority)}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><Pill text={a.category} kind="blue" /><Pill text={a.priority} />{a.isPinned && <Pill text="Pinned" kind="violet" />}{Date.now() - new Date(a.createdAt).getTime() < 3 * 864e5 && <Pill text="New" kind="green" />}</div>
              <span className="h-emp-sub">{dmy(a.publishDate || a.createdAt)}</span>
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{a.title}</div>
            <p style={{ fontSize: 13.5, color: 'var(--h-mut)', lineHeight: 1.6, marginBottom: 12, whiteSpace: 'pre-wrap' }}>{a.description}</p>
            {(a.attachments || []).map((f) => <button key={f.id} className="link" style={{ textAlign: 'left', marginBottom: 6 }} onClick={() => openFile(f)}>{f.name}{f.size ? ` · ${f.size > 1048576 ? `${(f.size / 1048576).toFixed(1)} MB` : `${Math.ceil(f.size / 1024)} KB`}` : ''}</button>)}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid var(--h-line)', paddingTop: 10 }}>
              <span className="h-av" style={{ width: 28, height: 28, fontSize: 11, background: avColor(a.postedBy) }}>{initials(a.postedBy)}</span><span style={{ fontSize: 12.5, fontWeight: 600, flex: 1 }}>{a.postedBy}</span>
              <Btn onClick={() => form(a)}>Edit</Btn><Btn red onClick={() => removeRecord(`/hrms/announcements/${a._id}`, a.title)}>Delete</Btn>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ===== COMPLAINT REGISTER ===== */
const CSTATUS = ['open', 'in-progress', 'resolved', 'closed'], PRIORITY = ['low', 'medium', 'high', 'critical']
export function HrmsComplaint() {
  const res = useApi('/hrms/complaints'), rows = res.data || [], [pri, setPri] = useState(''), [q, setQ] = useState('')
  const shown = rows.filter((r) => (!pri || r.priority === pri) && matches(q, r.employeeName, r.subject, r.employeeId))
  const patch = (r, b, msg) => act(() => api.patch(`/hrms/complaints/${r._id}`, b), msg)
  const view = (r) => formDialog({
    title: 'Feedback Details', submitLabel: 'Save', width: 560, values: { status: r.status, priority: r.priority, hrResponse: r.hrResponse || '' },
    message: <><b style={{ color: 'var(--ink)', fontSize: 15 }}>{r.subject}</b><br /><b>{r.employeeName}</b> ({r.employeeId}) · Date Submitted {dmy(r.createdAt)} · Priority {words(r.priority)}<br /><span style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)' }}>{r.description}</span></>,
    fields: [{ k: 'status', label: 'Status', type: 'select', required: true, options: CSTATUS.map((s) => [s, words(s)]) }, { k: 'priority', label: 'Priority', type: 'select', required: true, options: PRIORITY.map((s) => [s, words(s)]) }, { k: 'hrResponse', label: 'Reply to the employee', type: 'textarea', wide: true, check: (v) => (v.length > 1000 ? 'At most 1000 characters' : '') }],
    onSubmit: async (v) => { await api.patch(`/hrms/complaints/${r._id}`, v); saved('Complaint updated') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Employee Feedback & Complaints" sub="Review and manage issues raised by the team.">
        <Downloads name="complaints" title="Employee Feedback & Complaints" cols={['Emp ID', 'Employee', 'Subject', 'Description', 'Priority', 'Date', 'Status', 'Reply']} rows={shown.map((r) => [r.employeeId, r.employeeName, r.subject, r.description, words(r.priority), dmy(r.createdAt), words(r.status), r.hrResponse])} />
      </HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search feedback…" /><select className="h-select" aria-label="Priority" value={pri} onChange={(e) => setPri(e.target.value)}><option value="">All Priorities</option>{PRIORITY.map((p) => <option key={p} value={p}>{words(p)}</option>)}</select></div>
      <HTable cols={['Emp ID', 'Employee', 'Subject', 'Priority', 'Date', 'Status', 'Action']} rows={shown} res={res} empty={rows.length ? 'No feedback records found.' : 'No complaints have been raised.'} row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{r.employeeId}</td><td><Emp name={r.employeeName} /></td><td><b>{r.subject}</b><div className="h-emp-sub">{r.description.length > 70 ? `${r.description.slice(0, 70)}…` : r.description}</div></td><td><Pill text={words(r.priority)} /></td><td style={{ color: 'var(--h-mut)' }}>{dmy(r.createdAt)}</td><td><Pill text={words(r.status)} /></td>
          <td><Acts><Btn onClick={() => view(r)}>View Details</Btn><select className="h-select" style={{ height: 32 }} aria-label={`Status of ${r.subject}`} value={r.status} onChange={(e) => patch(r, { status: e.target.value }, `Marked ${words(e.target.value)}`)}>{CSTATUS.map((s) => <option key={s} value={s}>{words(s)}</option>)}</select></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== GLOBAL SETTINGS ===== */
// The first four are kept in HRMS for all HR accounts, the last one belongs to this browser. The
// password is the one of the HRMS account.
const NOTIF = [['email', 'Email Notifications', 'Daily digests and priority alerts via email.'], ['inApp', 'In-App Notifications', 'Notification bell in the top bar.'], ['announcement', 'Announcement Notifications', 'Alert me when HR posts a new announcement.'], ['attendanceAlerts', 'Attendance Alerts', 'Late check-in / missing checkout alerts.']]
function Switch({ label, note, on, disabled, onClick }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px 0', borderBottom: '1px solid var(--h-line)' }}>
      <div><div style={{ fontWeight: 700, fontSize: 14 }}>{label}</div><div className="h-emp-sub" style={{ marginTop: 3 }}>{note}</div></div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick} style={{ width: 44, height: 24, border: 0, borderRadius: 999, background: on ? 'var(--h-primary)' : '#cbd5e1', position: 'relative', cursor: 'pointer', opacity: disabled ? .5 : 1, flex: 'none' }}><span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'all .2s' }} /></button>
    </div>
  )
}
export function HrmsSettings() {
  useUser()
  const account = useHrmsSession()?.user.email
  const [sec, setSec] = useState('notifications'), [pw, setPw] = useState({ cur: '', nw: '', cf: '' }), [busy, setBusy] = useState(false)
  const stored = useApi('/hrms/settings/notifications'), [draft, setDraft] = useState(null), ticks = draft || stored.data
  const keep = async () => { setBusy(true); if (await act(() => api.patch('/hrms/settings/notifications', draft), 'Settings saved in HRMS')) setDraft(null); setBusy(false) }
  const change = async (e) => {
    e.preventDefault()
    if (!pw.cur) return toast('Enter your current password', 'error')
    if (pw.nw.length < 6) return toast('The new password needs at least 6 characters', 'error')
    if (pw.nw !== pw.cf) return toast('The new passwords do not match', 'error')
    setBusy(true)
    if (await act(() => api.post('/hrms/password', { oldPassword: pw.cur, newPassword: pw.nw }), 'HRMS password updated')) setPw({ cur: '', nw: '', cf: '' })
    setBusy(false)
  }
  const NAV = [['notifications', 'Notifications', 'bell'], ['security', 'Security & Privacy', 'shield']]
  return (
    <div className="hrms-scope">
      <HHead title="Global Settings" sub="Configure your personal preferences and system-wide configurations.">{sec === 'notifications' && <button className="hbtn pri" disabled={!draft || busy} onClick={keep}>{busy ? 'Saving…' : 'Save Changes'}</button>}</HHead>
      <div className="h-side" style={{ '--side': '280px' }}>
        <div className="card" style={{ padding: 12, alignSelf: 'start' }}>
          {NAV.map(([id, l, ic]) => <div key={id} role="button" onClick={() => setSec(id)} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '12px 12px', borderRadius: 10, cursor: 'pointer', background: sec === id ? 'var(--h-primary-light)' : 'transparent' }}><Icon name={ic} size={18} color={sec === id ? 'var(--h-primary-dark)' : 'var(--h-mut)'} /><span style={{ fontWeight: sec === id ? 700 : 500, color: sec === id ? 'var(--h-primary-dark)' : 'var(--h-ink)', fontSize: 14 }}>{l}</span></div>)}
        </div>
        <div className="card" style={{ padding: 30 }}>
          {sec === 'notifications' && <>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Notification Preferences</h2>
            {!ticks ? <ListState loading={stored.loading} error={stored.error} onRetry={stored.reload} /> : NOTIF.map(([k, t, d]) => <Switch key={k} label={t} note={d} on={!!ticks[k]} disabled={busy} onClick={() => setDraft({ ...ticks, [k]: !ticks[k] })} />)}
            <p className="h-emp-sub" style={{ margin: '12px 0 0' }}>These choices are stored in HRMS and shared by all HR accounts.</p>
            <Switch label="Browser Notifications" note="Show new notifications on this computer while Master CRM is open." on={!!pref('browserAlerts')} onClick={() => setPref('browserAlerts', !pref('browserAlerts'))} />
          </>}
          {sec === 'security' && <form onSubmit={change}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Security Settings</h2>
            <p className="h-sub" style={{ margin: '0 0 20px' }}>The password of your HRMS account {account}. Your Master CRM password is in My Profile, in the menu under your name.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 440 }}>
              {[['cur', 'Current Password', '••••••••', 'current-password'], ['nw', 'New Password', 'At least 6 characters', 'new-password'], ['cf', 'Confirm New Password', 'Re-enter new password', 'new-password']].map(([k, l, ph, ac]) => <div className="h-field" key={k}><label htmlFor={`pw-${k}`}>{l}</label><input id={`pw-${k}`} type="password" autoComplete={ac} placeholder={ph} value={pw[k]} onChange={(e) => setPw((s) => ({ ...s, [k]: e.target.value }))} /></div>)}
            </div>
            <button className="hbtn pri" style={{ marginTop: 22 }} disabled={busy}><Icon name="lock" size={14} color="#fff" /> {busy ? 'Updating…' : 'Update Password'}</button>
          </form>}
        </div>
      </div>
    </div>
  )
}
