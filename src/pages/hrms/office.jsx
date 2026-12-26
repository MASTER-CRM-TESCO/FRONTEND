// Payroll, announcements, the complaint register and HR's own settings.
import { useState } from 'react'
import Icon from '../../lib/icons.jsx'
import { api, getToken } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { useUser } from '../../lib/auth.js'
import { formDialog, infoDialog, closeDialog, confirmDialog } from '../../lib/dialog.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { printPayslip, linesOf } from '../../lib/payslip.js'
import { openFile } from '../../lib/files.js'
import { pref, setPref } from '../../lib/prefs.js'
import { toast } from '../../lib/toast.jsx'
import { useApi } from '../../live/useLive.js'
import { ListState } from '../../components/ListPage.jsx'
import { dmy, inr, num, uniq, words, monthName } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, MonthSelect, drawerForm, removeRecord, matches, avColor, initials, monthNow } from './kit.jsx'

/* ===== PAYROLL MANAGEMENT ===== */
const EARN = [['basicSalary', 'Basic + DA'], ['hraAllowance', 'HRA'], ['performanceBonus', 'Performance bonus'], ['otherEarnings', 'Other earnings']]
const DEDUCT = [['providentFund', 'Provident Fund'], ['otherDeductions', 'Professional Tax'], ['incomeTax', 'Income Tax'], ['healthInsurance', 'Health insurance'], ['lopDeduction', 'Loss of pay']]

// What the uploaded report would create. HR picks the lines and assigns names it did not match.
function Review({ data, period, staff }) {
  const [rows, setRows] = useState(data.rows.map((r) => ({ ...r, on: !!r.employeeId && r.netPay > 0 }))), [busy, setBusy] = useState(false)
  const set = (i, p) => setRows((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)))
  const chosen = rows.filter((r) => r.on)
  const commit = async () => {
    setBusy(true)
    const ok = await act(() => api.post('/hrms/payroll/commit', { ...period, type: data.type, rows: chosen.map((r) => ({ employeeId: r.employeeId, raw: r.raw })) }), (r) => `${r.data.generated} payslips saved for ${monthName(period.month, period.year)}`)
    setBusy(false)
    if (ok) closeDialog()
  }
  return (
    <div className="hrms-scope">
      <p style={{ margin: 0, color: 'var(--mut)', fontSize: 13.5 }}>{data.type === 'labour' ? 'Labour report: wages are days × rate, plus overtime.' : 'Employee report: amounts come from each person’s salary on record.'} Payslips that already exist for {monthName(period.month, period.year)} are replaced.</p>
      <div className="h-table-wrap" style={{ maxHeight: '52vh', overflow: 'auto', marginTop: 12 }}><table className="h-table">
        <thead><tr><th><input type="checkbox" aria-label="Select all" checked={rows.some((r) => r.employeeId) && rows.every((r) => r.on || !r.employeeId)} onChange={(e) => setRows((l) => l.map((r) => ({ ...r, on: e.target.checked && !!r.employeeId })))} /></th><th>In the report</th><th>Employee</th><th>Days</th><th>Net pay</th><th>Check</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.line}>
            <td><input type="checkbox" aria-label={`Select ${r.name}`} checked={r.on} disabled={!r.employeeId} onChange={(e) => set(i, { on: e.target.checked })} /></td>
            <td><b>{r.name}</b><div className="h-emp-sub">{r.designation}</div></td>
            <td><select className="h-select" style={{ height: 34, maxWidth: 200 }} aria-label={`Employee for ${r.name}`} value={r.employeeId} onChange={(e) => set(i, { employeeId: e.target.value, on: !!e.target.value, netPay: undefined, flags: [] })}><option value="">Not matched</option>{staff.map((s) => <option key={s.employeeId} value={s.employeeId}>{s.name} ({s.employeeId})</option>)}</select></td>
            <td>{r.paidDays}</td><td>{r.netPay == null ? (r.employeeId ? 'Worked out on saving' : '—') : inr(r.netPay)}</td><td>{r.flags.map((f) => <div key={f} style={{ color: '#b45309', fontSize: 12 }}>{f}</div>)}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}><button className="hbtn pri" disabled={busy || !chosen.length} onClick={commit}>{busy ? 'Saving…' : `Save ${chosen.length} payslips`}</button></div>
    </div>
  )
}
function Slip({ slip }) {
  const block = (t, kind, total) => <><h4 style={{ margin: '16px 0 4px', fontSize: 14, fontWeight: 800 }}>{t}</h4>{[...linesOf(kind, slip[kind]), ['Total', total]].map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 13.5, fontWeight: l === 'Total' ? 800 : 500 }}><span>{l}</span><span>{inr(v)}</span></div>)}</>
  return <div>{block('Earnings', 'earnings', slip.totalGross)}{block('Deductions', 'deductions', slip.totalDeductions)}<p style={{ fontSize: 17, fontWeight: 800, color: '#166534', textAlign: 'right' }}>Net pay {inr(slip.netPay)}</p></div>
}
export function HrmsPayroll() {
  const [m, setM] = useState(monthNow()), [q, setQ] = useState(''), [busy, setBusy] = useState('')
  const res = useApi(`/hrms/payroll?month=${m.month}&year=${m.year}`, (r) => r), rows = res.data?.data || [], reqs = res.data?.requests || []
  const label = monthName(m.month, m.year), done = (r) => r.payslip?.status === 'processed'
  const status = (r) => (done(r) ? 'Processed' : r.payslip ? 'Requested' : 'Not generated')
  const shown = rows.filter((r) => matches(q, r.name, r.employeeId, r.department)), made = rows.filter(done).length
  const one = (id, p) => act(() => api.post('/hrms/payroll/generate', { month: p.month, year: p.year, employeeIds: [id] }), 'Payslip generated')
  const run = async () => {
    if (!(await confirmDialog({ title: `Run payroll for ${label}?`, message: `This creates a payslip for each of the ${rows.filter((r) => r.working && !done(r)).length} employees who do not have one yet, from the salary on their record. They are notified.`, confirmLabel: 'Run Payroll' }))) return
    setBusy('run')
    const r = await act(() => api.post('/hrms/payroll/generate', m), (x) => `${x.data.generated} payslips generated`)
    setBusy('')
    if (r?.data.skipped.length) infoDialog({ title: 'Payroll finished', width: 520, body: <><p style={{ margin: 0 }}>{r.data.generated} payslips generated. Skipped:</p><ul>{r.data.skipped.map((s) => <li key={s}>{s}</li>)}</ul></> })
  }
  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = ''
    if (!file) return
    setBusy('upload')
    try {
      const r = await fetch(`${api.base}/hrms/payroll/parse?month=${m.month}&year=${m.year}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${getToken()}` }, body: file })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.message || 'Could not read the report.')
      infoDialog({ title: `Review report: ${file.name}`, width: 900, body: <Review data={j.data} period={m} staff={rows.filter((x) => x.working)} /> })
    } catch (x) { toast(x.message === 'Failed to fetch' ? 'Could not reach the server. Try again.' : x.message, 'error') } finally { setBusy('') }
  }
  const removeMonth = async () => {
    if (await confirmDialog({ title: `Delete the payslips of ${label}?`, message: `${made} payslips will be deleted. Employees who had requested theirs go back to the waiting list. This cannot be undone.`, confirmLabel: 'Delete', danger: true })) act(() => api.post('/hrms/payroll/delete', m), (r) => `${r.data.deleted} payslips deleted`)
  }
  const edit = (r) => {
    const s = r.payslip && done(r) ? r.payslip : r.estimate, vals = { ...s.earnings, ...s.deductions }
    formDialog({
      title: `${done(r) ? 'Edit' : 'Create'} payslip: ${r.name}`, submitLabel: 'Save Payslip', width: 640, message: `${label}. The employee can download the payslip as soon as it is saved.`,
      values: { ...Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, String(v)])), pfAccountNumber: r.pfAccountNumber, uan: r.uan },
      fields: [...[...EARN, ...DEDUCT].map(([k, l]) => ({ k, label: `${l} (₹)`, type: 'amount' })), { k: 'pfAccountNumber', label: 'PF A/c No.' }, { k: 'uan', label: 'UAN', check: (v) => (/^\d{12}$/.test(v) ? '' : 'UAN has 12 digits') }, { k: 'net', label: 'Net pay', type: 'readonly', value: (v) => inr(EARN.reduce((t, [k]) => t + num(v[k]), 0) - DEDUCT.reduce((t, [k]) => t + num(v[k]), 0)) }],
      onSubmit: async (v) => { const g = (l) => Object.fromEntries(l.map(([k]) => [k, num(v[k])])); await api.patch(`/hrms/payroll/${encodeURIComponent(r.employeeId)}`, { ...m, earnings: g(EARN), deductions: g(DEDUCT), pfAccountNumber: v.pfAccountNumber || '', uan: v.uan || '' }); saved('Payslip saved') },
    })
  }
  const preview = (r) => infoDialog({ title: `Payslip ${label}: ${r.name}`, width: 520, body: <Slip slip={r.payslip} />, foot: <button className="btn pri" onClick={() => printPayslip(r.payslip, r)}><Icon name="download" size={14} color="#fff" /> Download PDF</button> })
  return (
    <div className="hrms-scope">
      <HHead title="Payroll Management" sub="Manage Indian salaries, PF, TDS, and financial distribution.">
        <MonthSelect value={m} onChange={setM} aria-label="Pay period" />
        <button className="hbtn" onClick={() => exportCsv(`payroll-${m.year}-${m.month}`, ['Employee', 'Emp ID', 'Department', 'Monthly Salary', 'Gross', 'Deductions', 'Payable', 'Status'], shown.map((r) => { const s = done(r) ? r.payslip : r.estimate; return [r.name, r.employeeId, r.department, r.salary, s.totalGross, s.totalDeductions, s.netPay, status(r)] }))}><Icon name="download" size={14} /> Export</button>
        <label className="hbtn" style={{ cursor: 'pointer' }}><Icon name="upload" size={14} /> {busy === 'upload' ? 'Reading…' : 'Upload Report'}<input type="file" accept=".xlsx,.csv" onChange={upload} disabled={!!busy} style={{ display: 'none' }} /></label>
        {made > 0 && <button className="hbtn" style={{ color: '#dc2626' }} onClick={removeMonth}><Icon name="trash" size={14} /> Delete Month</button>}
        <button className="hbtn pri" onClick={run} disabled={!!busy || !rows.length}><Icon name="wallet" size={15} color="#fff" /> {busy === 'run' ? 'Running…' : 'Run Payroll'}</button>
      </HHead>
      {reqs.length > 0 && <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)' }}><div className="card-title">Pending Payslip Requests <span className="h-badge amber" style={{ marginLeft: 6 }}>{reqs.length}</span></div><div className="card-subtitle">Filed by employees in ERM.</div></div>
        <HTable bare size={5} rows={reqs} res={res} cols={['Employee', 'Emp ID', 'Requested for', 'Requested at', 'Action']} row={(r) => <tr key={r._id}><td><Emp name={r.employeeName} /></td><td>{r.employeeId}</td><td>{r.monthLabel}</td><td style={{ color: 'var(--h-mut)' }}>{dmy(r.requestedAt)}</td><td><button className="hbtn sm pri" onClick={() => one(r.employeeId, r)}>Generate</button></td></tr>} />
      </div>}
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search payroll records…" /></div>
      <HTable cols={['Employee', 'Pay Period', 'Monthly Salary', 'Payable Amount', 'Status', 'Action']} rows={shown} res={res} empty={rows.length ? 'No records match.' : 'No employees yet.'} row={(r) => (
        <tr key={r.employeeId}>
          <td><Emp name={r.name} sub={`${r.employeeId} · ${r.department || '—'}`} /></td><td>{label}</td><td style={{ fontWeight: 600 }}>{inr(r.salary)}</td>
          <td style={{ fontWeight: 700, color: done(r) ? '#166534' : 'var(--h-light)' }}>{inr(done(r) ? r.payslip.netPay : r.estimate.netPay)}{!done(r) && <div className="h-emp-sub">Estimate</div>}</td><td><Pill text={status(r)} /></td>
          <td><Acts>{done(r) ? <Btn onClick={() => preview(r)}>Payslip</Btn> : <Btn onClick={() => one(r.employeeId, m)}>Generate</Btn>}<Btn onClick={() => edit(r)}>Edit</Btn></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== ANNOUNCEMENTS ===== */
const CATS = ['General', 'Event', 'Benefits', 'Policy', 'Office', 'HR', 'Holiday']
export function HrmsAnnouncements() {
  const res = useApi('/hrms/announcements'), rows = res.data || [], [cat, setCat] = useState('All'), [q, setQ] = useState('')
  const shown = rows.filter((a) => (cat === 'All' || a.category === cat) && matches(q, a.title, a.description)).sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0))
  const form = (a) => drawerForm({
    title: a ? 'Edit Announcement' : 'New Announcement', submitLabel: a ? 'Update' : 'Post', values: a || { category: 'General', priority: 'Low', attachments: [] },
    fields: [{ k: 'title', label: 'Title', required: true, placeholder: 'Announcement title' }, { k: 'category', label: 'Category', type: 'select', required: true, options: CATS }, { k: 'priority', label: 'Priority', type: 'select', required: true, options: ['Low', 'Medium', 'High', 'Urgent'] }, { k: 'description', label: 'Message', type: 'textarea', required: true, placeholder: 'Write the announcement…' }, { k: 'attachments', label: 'Attachments', type: 'files' }, { k: 'isPinned', label: 'Keep at the top', type: 'check' }],
    onSubmit: async (v) => { const b = { title: v.title.trim(), category: v.category, priority: v.priority, description: v.description.trim(), attachments: v.attachments || [], isPinned: !!v.isPinned }; await (a ? api.patch(`/hrms/announcements/${a._id}`, b) : api.post('/hrms/announcements', b)); saved(a ? 'Announcement updated' : 'Announcement posted') },
  })
  const edge = (p) => (['High', 'Urgent'].includes(p) ? '#ef4444' : p === 'Medium' ? '#f59e0b' : '#43a047')
  return (
    <div className="hrms-scope">
      <HHead title="Company Announcements" sub="Stay updated with the latest news and updates across the organization."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> New Announcement</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search announcements…" /><div className="h-tabs">{['All', ...uniq(rows.map((a) => a.category))].map((c) => <button key={c} className={`h-tab ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div></div>
      {!shown.length && <div className="card"><ListState loading={res.loading} error={res.data ? '' : res.error} onRetry={res.reload} text={rows.length ? 'No announcements match.' : 'No announcements yet.'} /></div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {shown.map((a) => (
          <div key={a._id} className="card" style={{ borderLeft: `4px solid ${edge(a.priority)}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><Pill text={a.category} kind="blue" /><Pill text={a.priority} />{a.isPinned && <Pill text="Pinned" kind="violet" />}</div>
              <span className="h-emp-sub">{dmy(a.publishDate || a.createdAt)}</span>
            </div>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{a.title}</div>
            <p style={{ fontSize: 13.5, color: 'var(--h-mut)', lineHeight: 1.6, marginBottom: 12, whiteSpace: 'pre-wrap' }}>{a.description}</p>
            {(a.attachments || []).map((f) => <button key={f.id} className="link" style={{ textAlign: 'left', marginBottom: 6 }} onClick={() => openFile(f)}>{f.name}</button>)}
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
    title: r.subject, submitLabel: 'Save', width: 560, values: { status: r.status, priority: r.priority, hrResponse: r.hrResponse || '' },
    message: <><b>{r.employeeName}</b> ({r.employeeId}), {dmy(r.createdAt)}<br /><span style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)' }}>{r.description}</span></>,
    fields: [{ k: 'status', label: 'Status', type: 'select', required: true, options: CSTATUS.map((s) => [s, words(s)]) }, { k: 'priority', label: 'Priority', type: 'select', required: true, options: PRIORITY.map((s) => [s, words(s)]) }, { k: 'hrResponse', label: 'Reply to the employee', type: 'textarea', wide: true, check: (v) => (v.length > 1000 ? 'At most 1000 characters' : '') }],
    onSubmit: async (v) => { await api.patch(`/hrms/complaints/${r._id}`, v); saved('Complaint updated') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Employee Feedback & Complaints" sub="Review and manage issues raised by the team.">
        <button className="hbtn" onClick={() => exportCsv('complaints', ['Emp ID', 'Employee', 'Subject', 'Description', 'Priority', 'Date', 'Status', 'Reply'], shown.map((r) => [r.employeeId, r.employeeName, r.subject, r.description, words(r.priority), dmy(r.createdAt), words(r.status), r.hrResponse]))}><Icon name="download" size={14} /> Export</button>
      </HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search feedback…" /><select className="h-select" aria-label="Priority" value={pri} onChange={(e) => setPri(e.target.value)}><option value="">All Priorities</option>{PRIORITY.map((p) => <option key={p} value={p}>{words(p)}</option>)}</select></div>
      <HTable cols={['Emp ID', 'Employee', 'Subject', 'Priority', 'Date', 'Status', 'Action']} rows={shown} res={res} empty={rows.length ? 'No complaints match.' : 'No complaints have been raised.'} row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{r.employeeId}</td><td><Emp name={r.employeeName} /></td><td>{r.subject}</td><td><Pill text={words(r.priority)} /></td><td style={{ color: 'var(--h-mut)' }}>{dmy(r.createdAt)}</td><td><Pill text={words(r.status)} /></td>
          <td><Acts><Btn onClick={() => view(r)}>View</Btn><select className="h-select" style={{ height: 32 }} aria-label={`Status of ${r.subject}`} value={r.status} onChange={(e) => patch(r, { status: e.target.value }, `Marked ${words(e.target.value)}`)}>{CSTATUS.map((s) => <option key={s} value={s}>{words(s)}</option>)}</select></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== GLOBAL SETTINGS ===== */
const NOTIF = [['', 'Email Notifications', 'Not available: no email service is connected to Master CRM.'], ['browserAlerts', 'Browser Notifications', 'Show new notifications on this computer while Master CRM is open.'], ['', 'SMS Alerts', 'Not available: no SMS service is connected to Master CRM.']]
export function HrmsSettings() {
  useUser()
  const [sec, setSec] = useState('notifications'), [pw, setPw] = useState({ cur: '', nw: '', cf: '' }), [busy, setBusy] = useState(false)
  const change = async (e) => {
    e.preventDefault()
    if (!pw.cur) return toast('Enter your current password', 'error')
    if (pw.nw.length < 8) return toast('The new password needs at least 8 characters', 'error')
    if (pw.nw !== pw.cf) return toast('The new passwords do not match', 'error')
    setBusy(true)
    if (await act(() => api.post('/auth/change-password', { currentPassword: pw.cur, newPassword: pw.nw }), 'Password updated')) setPw({ cur: '', nw: '', cf: '' })
    setBusy(false)
  }
  const NAV = [['notifications', 'Notifications', 'bell'], ['security', 'Security & Privacy', 'shield']]
  return (
    <div className="hrms-scope">
      <HHead title="Global Settings" sub="Configure your personal preferences and system-wide configurations." />
      <div className="h-side" style={{ '--side': '280px' }}>
        <div className="card" style={{ padding: 12, alignSelf: 'start' }}>
          {NAV.map(([id, l, ic]) => <div key={id} role="button" onClick={() => setSec(id)} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '12px 12px', borderRadius: 10, cursor: 'pointer', background: sec === id ? 'var(--h-primary-light)' : 'transparent' }}><Icon name={ic} size={18} color={sec === id ? 'var(--h-primary-dark)' : 'var(--h-mut)'} /><span style={{ fontWeight: sec === id ? 700 : 500, color: sec === id ? 'var(--h-primary-dark)' : 'var(--h-ink)', fontSize: 14 }}>{l}</span></div>)}
        </div>
        <div className="card" style={{ padding: 30 }}>
          {sec === 'notifications' && <>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Notification Preferences</h2>
            {NOTIF.map(([k, t, d]) => {
              const on = !!k && !!pref(k)
              return (
                <div key={t} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px 0', borderBottom: '1px solid var(--h-line)' }}>
                  <div><div style={{ fontWeight: 700, fontSize: 14 }}>{t}</div><div className="h-emp-sub" style={{ marginTop: 3 }}>{d}</div></div>
                  <button type="button" role="switch" aria-checked={on} aria-label={t} disabled={!k} onClick={() => setPref(k, !on)} style={{ width: 44, height: 24, border: 0, borderRadius: 999, background: on ? 'var(--h-primary)' : '#cbd5e1', position: 'relative', cursor: k ? 'pointer' : 'not-allowed', opacity: k ? 1 : .5, flex: 'none' }}><span style={{ position: 'absolute', top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'all .2s' }} /></button>
                </div>
              )
            })}
          </>}
          {sec === 'security' && <form onSubmit={change}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Security Settings</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 440 }}>
              {[['cur', 'Current Password', '••••••••', 'current-password'], ['nw', 'New Password', 'At least 8 characters', 'new-password'], ['cf', 'Confirm New Password', 'Re-enter new password', 'new-password']].map(([k, l, ph, ac]) => <div className="h-field" key={k}><label htmlFor={`pw-${k}`}>{l}</label><input id={`pw-${k}`} type="password" autoComplete={ac} placeholder={ph} value={pw[k]} onChange={(e) => setPw((s) => ({ ...s, [k]: e.target.value }))} /></div>)}
            </div>
            <button className="hbtn pri" style={{ marginTop: 22 }} disabled={busy}><Icon name="lock" size={14} color="#fff" /> {busy ? 'Updating…' : 'Update Password'}</button>
          </form>}
        </div>
      </div>
    </div>
  )
}
