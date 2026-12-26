// The staff directory: employees, departments, designations and company assets.
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { formDialog, infoDialog, confirmDialog } from '../../lib/dialog.jsx'
import { validateFields, optionsOf } from '../../lib/fields.jsx'
import { printPage, kv, openFile, downloadFile, esc } from '../../lib/files.js'
import { toast } from '../../lib/toast.jsx'
import { useApi } from '../../live/useLive.js'
import { ListState } from '../../components/ListPage.jsx'
import { dmy, inr, todayISO, uniq, words, num, monthName } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, StatCard, drawerForm, removeRecord, matches, nameOf, avColor, monthNow, Downloads } from './kit.jsx'

const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say']
const BLOOD = ['A+', 'A-', 'A1+', 'A1-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Intern']
const STATUS = ['Active', 'On Leave', 'Inactive', 'Terminated']
const strong = (v) => (String(v).length < 8 ? 'Use at least 8 characters' : '')
const username = (v) => (/^[a-z0-9_.-]{3,30}$/i.test(v) ? '' : '3 to 30 letters, numbers, dots, dashes or underscores')
const uan = (v) => (/^\d{12}$/.test(v) ? '' : 'UAN has 12 digits')
const YEARS = Array.from({ length: 60 }, (_, i) => String(new Date().getFullYear() + 5 - i)).filter((y) => y <= 2030)
const managerOptions = (list, own) => { const o = list.map((m) => [m.name, `${m.name}${m.title ? ` — ${m.title}` : ''}`]); return own && !o.some((x) => x[0] === own) ? [...o, [own, `${own} (current)`]] : o }
const DEGREES = ['High School', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'PhD / Doctorate', 'Other Professional Certificate']

// Employee fields. `ctx` holds the department, designation and manager lists.
const FIELDS = {
  firstName: { label: 'First Name', required: true, placeholder: 'Enter first name', check: (v) => (v.trim().length < 2 ? 'At least 2 letters' : '') },
  lastName: { label: 'Last Name', required: true, placeholder: 'Enter last name' },
  username: { label: 'Username', required: true, placeholder: 'Enter username', check: username },
  password: { label: 'Password', type: 'password', required: true, placeholder: 'At least 8 characters', check: strong, help: 'For signing in to ERM. Give it to the employee yourself.' },
  email: { label: 'Email', type: 'email', required: true, placeholder: 'Enter email address' },
  phone: { label: 'Phone', type: 'phone', required: true, placeholder: 'Enter phone number' },
  dob: { label: 'Date of Birth', type: 'date', check: (v) => (v > todayISO() ? 'This date is in the future' : '') },
  gender: { label: 'Gender', type: 'select', options: GENDERS, placeholder: 'Select gender' },
  bloodGroup: { label: 'Blood Group', type: 'select', options: BLOOD, placeholder: 'Select blood group' },
  street: { label: 'Street', placeholder: 'Enter street address' }, city: { label: 'City', placeholder: 'Enter city' }, state: { label: 'State', placeholder: 'Enter state' }, country: { label: 'Country', placeholder: 'Enter country' },
  employeeId: { label: 'Emp Id', required: true, placeholder: 'e.g. TSL-024', check: (v) => (/^[A-Z0-9][A-Z0-9-]{1,19}$/i.test(v.trim()) ? '' : 'Letters, numbers and dashes only') },
  departmentName: { label: 'Department', type: 'select', required: true, placeholder: 'Select department', options: (_, c) => c.departments },
  designationTitle: { label: 'Designation', type: 'select', required: true, placeholder: 'Select designation', options: (v, c) => { const own = c.designations.filter((d) => !d.dept || d.dept === v.departmentName).map((d) => d.title); return uniq(own.length ? own : c.designations.map((d) => d.title)) } },
  assignedTo: { label: 'Assigned to (Manager)', type: 'select', options: (_, c) => [['', 'Select Manager'], ...managerOptions(c.managers)], help: 'Optional. Leave blank for top-level roles.' },
  role: { label: 'Role in the company', type: 'select', options: [['employee', 'Employee'], ['manager', 'Manager']], help: 'Managers can be chosen as someone’s manager and get Manager Access in ERM.' },
  joiningDate: { label: 'Joining Date', type: 'date', required: true },
  salary: { label: 'Monthly Salary', type: 'amount', required: true, positive: true, placeholder: 'Enter salary' },
  employmentType: { label: 'Employee Type', type: 'select', options: TYPES, placeholder: 'Select type' },
  petrolEligible: { label: 'Eligible for petrol allowance', type: 'check', wide: true, help: 'Auto-bills daily at GPS km × ₹3.50 between check-in and check-out.' },
  university: { label: 'University / College', required: true, placeholder: 'Enter university name' }, fieldOfStudy: { label: 'Field of Study', required: true, placeholder: 'e.g. Computer Science' },
  degree: { label: 'Degree', type: 'select', required: true, options: DEGREES, placeholder: 'Select degree' }, graduationYear: { label: 'Graduation Year', type: 'select', required: true, placeholder: 'YYYY', options: YEARS },
  pf: { label: 'Monthly PF (₹)', type: 'amount', placeholder: '0' }, professionalTax: { label: 'Monthly Professional Tax (₹)', type: 'amount', placeholder: '0' },
  pfAccountNumber: { label: 'PF Account Number', placeholder: 'e.g. TN/MAS/0000000' }, uan: { label: 'UAN', placeholder: '12-digit UAN', check: uan },
  status: { label: 'Status', type: 'select', required: true, options: STATUS },
}
// '#Title' among the keys is a heading.
const pick = (keys, over = {}) => keys.map((k) => (k[0] === '#' ? { k, type: 'head', label: k.slice(1) } : { k, ...FIELDS[k], ...(over[k] || {}) }))
const ADDRESS = ['street', 'city', 'state', 'country'], EDUCATION = ['degree', 'university', 'fieldOfStudy', 'graduationYear'], MONEY = ['salary', 'pf', 'professionalTax']
// Flat form values ↔ the stored record.
function toRecord(v) {
  const r = { ...v }
  for (const [group, keys] of [['address', ADDRESS], ['education', EDUCATION]]) if (keys.some((k) => k in v)) { r[group] = Object.fromEntries(keys.map((k) => [k, v[k] || ''])); keys.forEach((k) => delete r[k]) }
  for (const k of MONEY) if (k in v) r[k] = num(v[k])
  return r
}
const toForm = (e) => ({ ...e, ...e.address, ...e.education })
const EDIT = ['#Personal Information', 'firstName', 'lastName', 'employeeId', 'email', 'phone', 'dob', 'gender', 'bloodGroup', 'employmentType', '#Address', ...ADDRESS, '#Employment Details', 'departmentName', 'designationTitle', 'status', 'joiningDate', 'salary', 'pf', 'professionalTax', 'pfAccountNumber', 'uan', '#Manager & Access', 'assignedTo', 'isManager', '#Allowances', 'petrolEligible']

function useLists() {
  const departments = useApi('/hrms/departments').data || [], designations = useApi('/hrms/designations').data || [], managers = useApi('/hrms/managers').data || []
  return { departments: departments.filter((d) => d.status !== 'Inactive').map((d) => d.name).sort(), designations, managers }
}

/* ===== EMPLOYEE DIRECTORY ===== */
const GONE = ['Terminated', 'Inactive']
const TABS = [['All Employees', () => true], ['Active', (r) => !GONE.includes(r.status)], ['Resigned', (r) => GONE.includes(r.status)]]
const Rows = ({ items }) => <div className="dlg-grid" style={{ gap: '4px 24px' }}>{items.map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}><span style={{ color: 'var(--mut)' }}>{k}</span><b style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v || '—'}</b></div>)}</div>
const H = ({ children }) => <h4 style={{ margin: '20px 0 6px', fontSize: 14, fontWeight: 800 }}>{children}</h4>

function Documents({ e }) {
  const path = `/hrms/employees/${encodeURIComponent(e.employeeId)}/documents`, res = useApi(path), docs = res.data || [], [busy, setBusy] = useState(false), [ask, setAsk] = useState('')
  const add = async (x) => {
    const file = x.target.files[0]; x.target.value = ''
    if (!file) return
    if (file.size > 5 * 1048576) return toast('File too large. The limit is 5 MB.', 'error')
    setBusy(true); await act(() => api.send(`${path}?${new URLSearchParams({ name: file.name, type: file.type || 'application/octet-stream' })}`, file), 'Document uploaded'); setBusy(false)
  }
  // The question is asked in place, because this list is itself inside a dialog.
  const remove = (d) => (ask === d.id ? act(() => api.del(d.path), 'Document removed') : setAsk(d.id))
  return (
    <div className="hrms-scope">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 20 }}><h4 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>Recent Documents</h4><label className="hbtn sm" style={{ cursor: 'pointer' }}><Icon name="upload" size={13} /> {busy ? 'Uploading…' : 'Upload'}<input type="file" aria-label="Upload document" onChange={add} disabled={busy} style={{ display: 'none' }} /></label></div>
      {!docs.length && <p style={{ color: 'var(--mut)', margin: '6px 0 0' }}>{res.error && !res.data ? res.error : res.loading ? 'Loading…' : 'No documents uploaded yet.'}</p>}
      {docs.map((d) => <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}><div style={{ flex: '1 1 180px', minWidth: 0 }}><button type="button" className="link" style={{ textAlign: 'left', overflowWrap: 'anywhere' }} onClick={() => openFile(d)}>{d.name}</button><div className="h-emp-sub">{(d.size / 1024).toFixed(1)} KB · {dmy(d.date)}</div></div><Acts><Btn onClick={() => downloadFile(d)}>Download</Btn><Btn red onClick={() => remove(d)}>{ask === d.id ? 'Remove for good?' : 'Remove'}</Btn></Acts></div>)}
    </div>
  )
}
const upcoming = (l) => (l.requestType === 'permission' ? `${dmy(l.date)}, ${l.startTime} to ${l.endTime}` : `${dmy(l.startDate)} to ${dmy(l.endDate)} (${l.daysCount} ${l.daysCount > 1 ? 'days' : 'day'})`)
const exportCV = (e) => { const part = (t, rows) => `<h2>${esc(t)}</h2>${kv(rows)}`; printPage(nameOf(e), `<p class="mut">${esc(e.designationTitle || '')}</p>${part('Contact', [['Email', e.email], ['Phone', e.phone], ['Location', placeOf(e)]])}${part('Employment', [['Employee ID', e.employeeId], ['Department', e.departmentName], ['Designation', e.designationTitle], ['Reporting to', e.assignedTo], ['Joining date', dmy(e.joiningDate, '')], ['Employment type', e.employmentType], ['Status', e.status]])}${part('Education', [['Degree', e.education?.degree], ['University', e.education?.university], ['Field of study', e.education?.fieldOfStudy], ['Graduation year', e.education?.graduationYear]])}`) }
const placeOf = (e) => [e.address?.city, e.address?.state, e.address?.country].filter(Boolean).join(', ')

function EmployeeDetails({ e }) {
  const m = monthNow()
  const att = useApi(`/hrms/attendance/person?employeeId=${e.employeeId}&month=${m.month}&year=${m.year}`).data
  const assets = (useApi('/hrms/assets').data || []).filter((a) => a.employeeId === e.employeeId)
  const leaves = (useApi('/hrms/leave-requests').data || []).filter((l) => l.employeeId === e.employeeId && ['pending', 'approved'].includes(l.status) && (l.endDate || l.date) >= todayISO())
  const s = att?.summary
  return (
    <div>
      <Rows items={[['Employee ID', e.employeeId], ['Status', e.status], ['Email', e.email], ['Phone', e.phone], ['Location', placeOf(e)], ['Date of birth', dmy(e.dob, '')], ['Gender', e.gender], ['Blood group', e.bloodGroup], ['Address', Object.values(e.address || {}).filter(Boolean).join(', ')]]} />
      <H>Employment Details</H>
      <Rows items={[['Department', e.departmentName], ['Designation', e.designationTitle], ['Reporting to', e.assignedTo], ['Joining date', dmy(e.joiningDate, '')], ['Type', e.employmentType], ['Salary', inr(e.salary)], ['PF account no.', e.pfAccountNumber], ['UAN', e.uan], ['Education', [e.education?.degree, e.education?.university, e.education?.graduationYear].filter(Boolean).join(', ')], ['Petrol allowance', e.petrolEligible ? 'Automatic' : 'Claimed by hand']]} />
      <H>Attendance, {monthName(m.month, m.year)}</H>
      {s ? <Rows items={[['Present', s.present], ['Absent', s.absent], ['Late', s.late], ['Permission', s.permission], ['Half day', s.halfday], ['On leave', s.leave]]} /> : <p style={{ color: 'var(--mut)', margin: 0 }}>Loading…</p>}
      <H>Upcoming Leaves</H>
      {leaves.length ? <Rows items={leaves.map((l) => [`${l.requestType === 'permission' ? 'Permission' : l.leaveType}, ${upcoming(l)}`, words(l.status)])} /> : <p style={{ color: 'var(--mut)', margin: 0 }}>No upcoming leaves.</p>}
      <H>Assigned Assets</H>
      {assets.length ? <><p style={{ color: 'var(--mut)', margin: 0, fontSize: 12.5 }}>{assets.length} {assets.length === 1 ? 'item' : 'items'} issued by HR</p><Rows items={assets.map((a) => [a.name, `${a.serial || a.assetId || '—'} · ${a.status}`])} /></> : <p style={{ color: 'var(--mut)', margin: 0 }}>None</p>}
      <Documents e={e} />
    </div>
  )
}

export function HrmsEmployees() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const res = useApi('/hrms/employees'), rows = res.data || [], lists = useLists()
  const [tab, setTab] = useState(0), [q, setQ] = useState(''), [dept, setDept] = useState(''), [job, setJob] = useState('')
  const shown = rows.filter(TABS[tab][1]).filter((r) => (!dept || r.departmentName === dept) && (!job || r.designationTitle === job) && matches(q, nameOf(r), r.email, r.employeeId))

  const edit = (e) => formDialog({
    title: `Edit ${nameOf(e)}`, submitLabel: 'Save Changes', width: 760, module: 'hrms',
    fields: pick(EDIT, { employeeId: { label: 'Employee ID', placeholder: 'e.g. TES074', help: 'Must be unique. Changing it updates this employee’s ID across the system.' }, employmentType: { label: 'Employment Type' }, isManager: { label: 'Convert to Manager', type: 'check', wide: true, help: 'Grants ERM Web manager access and adds them to the Assigned to list everywhere.' }, petrolEligible: {}, departmentName: { options: () => uniq([...lists.departments, e.departmentName]) }, designationTitle: { options: (v) => uniq([...FIELDS.designationTitle.options(v, lists), e.designationTitle]) }, assignedTo: { help: '', options: () => [['', 'Select Manager'], ...managerOptions(lists.managers.filter((m) => m.employeeId !== e.employeeId), e.assignedTo)] }, salary: { positive: false } }),
    values: { ...toForm(e), isManager: e.role === 'manager' },
    onSubmit: async (v) => { saved('Employee updated', await api.patch(`/hrms/employees/${encodeURIComponent(e.employeeId)}`, toRecord({ ...Object.fromEntries(EDIT.filter((k) => k[0] !== '#' && k !== 'isManager').map((k) => [k, v[k] ?? (k === 'petrolEligible' ? false : '')])), role: v.isManager ? 'manager' : e.role === 'manager' ? 'employee' : e.role }))) },
  })
  const password = (e) => formDialog({
    title: `Reset password: ${nameOf(e)}`, submitLabel: 'Reset Password', width: 460, message: 'This changes the password they use for ERM, straight away. Give the new one to the employee yourself.',
    fields: [{ k: 'a', label: 'New password', type: 'password', required: true, wide: true, check: strong }, { k: 'b', label: 'Confirm new password', type: 'password', required: true, wide: true, check: (v, all) => (v === all.a ? '' : 'The passwords do not match') }],
    onSubmit: async (v) => { await api.post(`/hrms/employees/${encodeURIComponent(e.employeeId)}/password`, { newPassword: v.a }); toast('Password reset') },
  })
  const details = (e) => infoDialog({ title: nameOf(e), width: 720, body: <EmployeeDetails e={e} />, foot: <><button className="btn" onClick={() => password(e)}><Icon name="lock" size={14} /> Reset Password</button><button className="btn" onClick={() => exportCV(e)}><Icon name="download" size={14} /> Export CV</button><button className="btn pri" onClick={() => edit(e)}>Edit</button></> })
  const remove = (e) => removeRecord(`/hrms/employees/${encodeURIComponent(e.employeeId)}`, nameOf(e), `This deletes the employee from HRMS and ERM for good, with all attendance, leave, allowance, complaint and payslip records and their ERM login. To keep the records, set the status to Terminated instead.`)
  const openId = params.get('open')
  useEffect(() => { const e = openId && rows.find((r) => r.employeeId === openId); if (e) { details(e); setParams({}, { replace: true }) } }, [openId, rows])

  return (
    <div className="hrms-scope">
      <HHead title="Employee Directory" sub="Manage and view all registered team members.">
        <Downloads name="employees" title="Employee Directory" cols={['Employee ID', 'Name', 'Department', 'Role', 'Manager', 'Status', 'Email', 'Phone', 'Joining Date']} rows={shown.map((r) => [r.employeeId, nameOf(r), r.departmentName, r.designationTitle, r.assignedTo, r.status, r.email, r.phone, dmy(r.joiningDate, '')])} />
        <button className="hbtn pri" onClick={() => nav('/hrms/new-employee')}><Icon name="plus" size={15} color="#fff" /> Add Employee</button>
      </HHead>
      <div className="h-tabs">{TABS.map(([l, test], i) => <button key={l} className={`h-tab ${tab === i ? 'on' : ''}`} onClick={() => setTab(i)}>{l}<span className="h-tab-n">{rows.filter(test).length}</span></button>)}</div>
      <div className="h-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, email or ID…" />
        <select className="h-select" aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All Departments</option>{uniq(rows.map((r) => r.departmentName)).map((d) => <option key={d}>{d}</option>)}</select>
        <select className="h-select" aria-label="Designation" value={job} onChange={(e) => setJob(e.target.value)}><option value="">All Designations</option>{uniq(rows.map((r) => r.designationTitle)).map((d) => <option key={d}>{d}</option>)}</select>
        {(q || dept || job || tab > 0) && <button className="hbtn sm" onClick={() => { setQ(''); setDept(''); setJob(''); setTab(0) }}><Icon name="x" size={13} /> Clear Filters</button>}
      </div>
      <div className="h-sub" style={{ margin: '-4px 0 0' }}>Found <strong>{shown.length}</strong> employees</div>
      <HTable cols={['Employee', 'Dept & Role', 'Manager', 'Status', 'Email', 'Action']} rows={shown} res={res} size={8} empty={rows.length ? 'No employees match.' : 'No employees yet. Use Add Employee to start.'} row={(r) => (
        <tr key={r._id}>
          <td><Emp name={nameOf(r)} sub={r.employeeId} /></td>
          <td><div style={{ fontWeight: 600 }}>{r.departmentName || '—'}</div><div className="h-emp-sub">{r.designationTitle}</div></td>
          <td>{r.assignedTo || '—'}</td>
          <td><Pill text={r.status} /></td>
          <td style={{ color: 'var(--h-mut)' }}>{r.email}</td>
          <td><Acts><Btn onClick={() => details(r)}>Details</Btn><Btn onClick={() => edit(r)}>Edit</Btn><Btn red onClick={() => remove(r)}>Delete</Btn></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== NEW EMPLOYEE (stepper) ===== */
const STEPS = [
  ['User Information', 'id', ['firstName', 'lastName', 'username', 'password', 'email', 'phone', '#Personal Information', 'dob', 'gender', 'bloodGroup', '#Address Information', 'street', 'city', 'state'], 'Enter basic user details and credentials'],
  ['Employment Information', 'wallet', ['joiningDate', 'departmentName', 'employeeId', 'designationTitle', 'employmentType', 'salary', 'assignedTo', 'role', 'pf', 'professionalTax', 'pfAccountNumber', 'uan', 'petrolEligible'], 'Configure employment details'],
  ['Education Information', 'doc', ['degree', 'university', 'fieldOfStudy', 'graduationYear'], 'Enter your highest academic qualification'],
  ['Submit', 'check', [], 'Please review all information before finalizing the new employee record.'],
]
function StepField({ f, v, ctx, bad, set }) {
  const type = { date: 'date', email: 'email', password: 'password', phone: 'tel' }[f.type] || 'text'
  if (f.type === 'head') return <div className="h-field wide" style={{ fontWeight: 800, fontSize: 14, marginTop: 8 }}>{f.label}</div>
  if (f.type === 'check') return <div className="h-field wide"><label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" style={{ width: 18, height: 18 }} checked={!!v} onChange={(e) => set(e.target.checked)} /> {f.label}?</label><span className="h-emp-sub">If yes, we auto-bill daily GPS distance × ₹3.50/km from check-in to check-out.</span></div>
  return (
    <div className="h-field">
      <label htmlFor={f.k}>{f.required && <span className="req">*</span>}{f.label}</label>
      {f.type === 'select'
        ? <select id={f.k} value={v ?? ''} onChange={(e) => set(e.target.value)}>{!optionsOf(f, ctx.vals, ctx).some((o) => o[0] === '') && <option value="">{f.placeholder || 'Select'}</option>}{optionsOf(f, ctx.vals, ctx).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
        : <input id={f.k} type={type} inputMode={f.type === 'amount' ? 'decimal' : undefined} autoComplete={type === 'password' ? 'new-password' : 'off'} placeholder={f.placeholder} value={v ?? ''} onChange={(e) => set(e.target.value)} />}
      {bad ? <span className="h-bad">{bad}</span> : f.help && <span className="h-emp-sub">{f.help}</span>}
    </div>
  )
}
export function HrmsNewEmployee() {
  const nav = useNavigate(), lists = useLists()
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [bad, setBad] = useState({}), [done, setDone] = useState(null)
  const START = { role: 'employee', assignedTo: '' }, [v, setV] = useState(START)
  const ctx = { ...lists, vals: v }
  const errorsIn = (i) => validateFields(pick(STEPS[i][2]), v, ctx)
  // Going forward checks every step before the chosen one.
  const go = (to) => {
    for (let i = step; i < to; i++) { const b = errorsIn(i); if (Object.keys(b).length) { setStep(i); setBad(b); toast('Fill in the marked fields first.', 'error'); return false } }
    setBad({}); setStep(to); return true
  }
  const create = async () => {
    for (let i = 0; i < 3; i++) { const b = errorsIn(i); if (Object.keys(b).length) { setStep(i); setBad(b); toast('Fill in the marked fields first.', 'error'); return } }
    setBusy(true)
    const ok = await act(() => api.post('/hrms/employees', { ...toRecord(v), status: 'Active' }), 'Employee created')
    setBusy(false)
    if (ok) setDone(ok.data)
  }
  const reset = async () => { if (await confirmDialog({ title: 'Clear the form?', message: 'Everything typed in all steps will be removed.', confirmLabel: 'Reset', danger: true })) { setV(START); setBad({}); setStep(0) } }
  if (done) return (
    <div className="hrms-scope">
      <HHead title="Add New Employee" sub="Register a new team member in the HRMS directory." />
      <div className="h-form-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <span style={{ width: 64, height: 64, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--h-primary-light)' }}><Icon name="check" size={30} color="var(--h-primary)" /></span>
        <h2 style={{ fontSize: 21, fontWeight: 800, margin: '16px 0 6px' }}>Employee Added Successfully!</h2>
        <p className="h-sub">{nameOf(done)} has been added to the system. Their employee ID is <b>{done.employeeId}</b>.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}><button className="hbtn pri" onClick={() => nav('/hrms/employees')}>Go to Employee List</button><button className="hbtn" onClick={() => { setV(START); setBad({}); setStep(0); setDone(null) }}>Add Another Employee</button></div>
      </div>
    </div>
  )
  const cancel = async () => { if (!v.firstName || await confirmDialog({ title: 'Discard this employee?', message: 'What you have typed will be lost.', confirmLabel: 'Discard', danger: true })) nav('/hrms/employees') }
  return (
    <div className="hrms-scope">
      <HHead title="Add New Employee" sub="Register a new team member in the HRMS directory." />
      <div className="h-side" style={{ '--side': '240px' }}>
        <div className="h-form-card" style={{ padding: 16 }}>
          {STEPS.map(([l, ic], i) => (
            <div key={l} role="button" onClick={() => (i > step ? go(i) : setStep(i))} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 10px', borderRadius: 10, cursor: 'pointer', background: step === i ? 'var(--h-primary-light)' : 'transparent' }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: i <= step ? 'var(--h-primary)' : '#e2e8f0', flex: 'none' }}><Icon name={i < step ? 'check' : ic} size={15} color={i <= step ? '#fff' : '#64748b'} /></span>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: step === i ? 'var(--h-primary-dark)' : 'var(--h-ink)' }}>{l}</span>
            </div>
          ))}
        </div>
        <form className="h-form-card" noValidate onSubmit={(e) => { e.preventDefault(); if (step < 3) go(step + 1); else create() }}>
          <div className="h-form-sec">{step === 3 ? 'Ready to Submit?' : STEPS[step][0]}</div>
          <p className="h-sub" style={{ margin: '-6px 0 14px' }}>{STEPS[step][3]}</p>
          {Object.values(bad).some(Boolean) && <p className="h-bad" style={{ margin: '0 0 12px' }}>Please correct the errors below to proceed.</p>}
          {step < 3 && <div className="h-grid">{pick(STEPS[step][2]).map((f) => <StepField key={f.k} f={f} v={v[f.k]} ctx={ctx} bad={bad[f.k]} set={(x) => { setV((s) => ({ ...s, [f.k]: x })); setBad((b) => ({ ...b, [f.k]: undefined })) }} />)}</div>}
          {step === 3 && <>
            <p className="h-sub" style={{ margin: '0 0 12px' }}>Saving also creates their ERM login.</p>
            {STEPS.slice(0, 3).map(([l, , keys]) => <div key={l}><H>{l}</H><Rows items={pick(keys.filter((k) => k !== 'password' && k[0] !== '#')).map((f) => [f.label, f.type === 'check' ? (v[f.k] ? 'Yes' : 'No') : f.type === 'date' ? dmy(v[f.k], '') : f.type === 'amount' ? inr(v[f.k], '') : v[f.k]])} /></div>)}
          </>}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
            <span style={{ display: 'flex', gap: 8 }}><button type="button" className="hbtn" onClick={() => (step ? setStep(step - 1) : cancel())}>{step ? 'Previous' : 'Cancel'}</button><button type="button" className="hbtn" onClick={reset}>Reset</button></span>
            {step < 3
              ? <button key="next" type="submit" className="hbtn pri">Next <Icon name="chev" size={14} color="#fff" /></button>
              : <button key="create" type="submit" className="hbtn pri" disabled={busy}>{busy ? 'Saving…' : <><Icon name="check" size={14} color="#fff" /> Save Employee</>}</button>}
          </div>
        </form>
      </div>
    </div>
  )
}

/* ===== DEPARTMENT DIRECTORY ===== */
export function HrmsDepartment() {
  const res = useApi('/hrms/departments'), managers = useApi('/hrms/managers').data || [], [q, setQ] = useState('')
  const rows = (res.data || []).filter((r) => matches(q, r.name, r.manager))
  const form = (r) => drawerForm({
    title: r ? 'Edit Department' : 'Create New Department', values: r || { status: 'Active', manager: '' }, submitLabel: r ? 'Save Changes' : 'Create Department',
    fields: [{ k: 'name', label: 'Department Name', required: true, placeholder: 'e.g. Marketing' }, { k: 'manager', label: 'Department Manager', type: 'select', options: [['', '— Select a manager —'], ...managerOptions(managers, r?.manager)] }, { k: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }],
    onSubmit: async (v) => { const b = { name: v.name.trim(), manager: v.manager || '', status: v.status }; saved(r ? 'Department updated' : 'Department added', await (r ? api.patch(`/hrms/departments/${r._id}`, b) : api.post('/hrms/departments', b))) },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Department Directory" sub="Manage and view all organizational departments."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Add Dept</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search departments…" /></div>
      <HTable cols={['Department', 'Dept. Manager', 'Headcount', 'Status', 'Action']} rows={rows} res={res} empty={q ? 'No departments match.' : 'No departments yet.'} row={(r) => (
        <tr key={r._id}>
          <td><div className="h-emp"><span className="h-av" style={{ background: avColor(r.name), borderRadius: 11 }}><Icon name="org" size={16} color="#fff" /></span><div><div className="h-emp-nm">{r.name}</div><div className="h-emp-sub">Team TES-TEAM-{String((res.data || []).indexOf(r) + 1).padStart(2, '0')}</div></div></div></td>
          <td>{r.manager || '—'}</td>
          <td><Pill text={`${r.count} Staff`} kind="blue" /></td>
          <td><Pill text={r.status} /></td>
          <td><Acts><Btn onClick={() => form(r)}>Edit</Btn><Btn red onClick={() => (r.count ? toast(`${r.count} ${r.count === 1 ? 'employee is' : 'employees are'} in ${r.name}. Move them first.`, 'error') : removeRecord(`/hrms/departments/${r._id}`, r.name))}>Delete</Btn></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== JOB DESIGNATIONS ===== */
export function HrmsDesignation() {
  const res = useApi('/hrms/designations'), depts = (useApi('/hrms/departments').data || []).map((d) => d.name), [q, setQ] = useState('')
  const rows = (res.data || []).filter((r) => matches(q, r.title, r.dept))
  const form = (r) => drawerForm({
    title: r ? 'Edit Designation' : 'Add New Designation', values: r || { dept: '' }, submitLabel: r ? 'Save Changes' : 'Add Designation',
    fields: [{ k: 'title', label: 'Job Title', required: true, placeholder: 'e.g. Senior Frontend Developer' }, { k: 'dept', label: 'Department', type: 'select', options: [['', '— Select department —'], ...uniq([...depts, r?.dept])] }],
    onSubmit: async (v) => { const b = { title: v.title.trim(), dept: v.dept || '' }; await (r ? api.patch(`/hrms/designations/${r._id}`, b) : api.post('/hrms/designations', b)); saved(r ? 'Designation updated' : 'Designation added') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Job Designations" sub="Manage roles and job titles across departments."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Add Role</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search designations…" /></div>
      <HTable cols={['Job Title', 'Department', 'Employees', 'Action']} rows={rows} res={res} empty={q ? 'No designations match.' : 'No designations yet.'} row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{r.title}</td><td>{r.dept || '—'}</td><td><Pill text={`${r.count} Staff`} kind="blue" /></td>
          <td><Acts><Btn onClick={() => form(r)}>Edit</Btn><Btn red onClick={() => removeRecord(`/hrms/designations/${r._id}`, r.title)}>Delete</Btn></Acts></td>
        </tr>
      )} />
    </div>
  )
}

/* ===== COMPANY ASSETS ===== */
const ASSET_TYPES = ['Laptop', 'Monitor', 'Mouse', 'Keyboard', 'ID Card', 'PC', 'Mobile with SIM', 'SIM Card', 'Other']
const ASSET_ICON = { Laptop: ['build', '#4299e1', '#ebf4fd'], PC: ['build', '#4299e1', '#ebf4fd'], 'ID Card': ['id', '#4caa17', '#f1f9ee'], Monitor: ['grid', '#6366f1', '#eef2ff'], 'Mobile with SIM': ['receipt', '#c2410c', '#fff7ed'], 'SIM Card': ['receipt', '#c2410c', '#fff7ed'] }
export function HrmsAssets() {
  const res = useApi('/hrms/assets'), all = res.data || [], people = (useApi('/hrms/employees').data || []).filter((e) => !GONE.includes(e.status))
  const [params, setParams] = useSearchParams(), [q, setQ] = useState(params.get('open') || '')
  const [kind, setKind] = useState(''), rows = all.filter((r) => (!kind || r.type === kind) && matches(q, r.name, r.assetId, r.serial, r.emp, r.employeeId, r.type))
  const n = (s) => all.filter((r) => r.status === s).length, kinds = ASSET_TYPES.map((t) => [t, all.filter((r) => r.type === t).length]).filter(([t, c]) => c || t !== 'Other')
  const holders = [['', 'Nobody, keep in stock'], ...people.map((e) => [e.employeeId, `${e.employeeId} — ${nameOf(e)}`])]
  const onChange = (k, v, s) => (k === 'employeeId' ? { status: v ? 'Assigned' : s.status === 'Assigned' ? 'Available' : s.status } : k === 'status' && v === 'Available' ? { employeeId: '' } : {})
  const holder = { k: 'employeeId', label: 'Employee', type: 'picker', wide: true, options: holders, placeholder: 'Select Employee ID', help: 'The person who gets the equipment.' }
  const rest = [
    { k: 'issuedDate', label: 'Issue Date', type: 'date', required: (v) => !!v.employeeId, show: (v) => !!v.employeeId }, { k: 'condition', label: 'Condition', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'] },
    { k: 'status', label: 'Status', type: 'select', required: true, options: ['Assigned', 'Available', 'Under Repair', 'Retired', 'Lost'], check: (v, s) => (v === 'Assigned' && !s.employeeId ? 'Choose the employee who has it' : '') }, { k: 'notes', label: 'Notes', type: 'textarea' },
  ]
  const shared = (v) => Object.fromEntries(['employeeId', 'issuedDate', 'condition', 'status', 'notes'].map((k) => [k, v[k] ?? '']))
  const edit = (r) => drawerForm({
    title: 'Edit Asset', submitLabel: 'Save Changes', message: 'Update equipment details', values: r, onChange,
    fields: [{ k: '#1', type: 'head', label: '1. Employee Lookup' }, holder, { k: '#2', type: 'head', label: '2. Asset Details' }, { k: 'type', label: 'Asset Type', type: 'select', required: true, options: ASSET_TYPES }, { k: 'name', label: 'Asset Name / Model', required: true, placeholder: 'e.g. MacBook Pro M2 14"' }, { k: 'serial', label: 'Serial / Asset No.', required: true, placeholder: 'e.g. MBP-2024-001' }, ...rest],
    onSubmit: async (v) => { await api.patch(`/hrms/assets/${r._id}`, { ...shared(v), name: v.name, type: v.type, serial: v.serial }); saved('Asset updated') },
  })
  // Several kinds of equipment can be handed over at once; each becomes its own asset.
  const add = () => {
    const done = new Set(), ticked = (v) => ASSET_TYPES.filter((t) => v[`on:${t}`])
    drawerForm({
      title: 'Add New Asset', submitLabel: 'Add Asset', message: 'Assign equipment to an employee', values: { condition: 'New', status: 'Available', employeeId: '', issuedDate: todayISO() }, onChange,
      fields: [
        { k: '#1', type: 'head', label: '1. Employee Lookup' }, holder, { k: '#2', type: 'head', label: '2. Asset Type (tick all that apply)' },
        ...ASSET_TYPES.map((t) => ({ k: `on:${t}`, label: t, type: 'check' })),
        ...ASSET_TYPES.flatMap((t) => { const show = (v) => !!v[`on:${t}`], card = t === 'ID Card'; return [{ k: `#${t}`, type: 'head', label: `${t} details`, show }, { k: `name:${t}`, label: 'Asset Name / Model', required: !card, show, placeholder: card ? 'ID Card' : 'e.g. MacBook Pro M2 14"' }, { k: `serial:${t}`, label: 'Serial / Asset No.', required: true, show, placeholder: card ? 'e.g. ID-003' : 'e.g. MBP-2024-001' }] }),
        { k: '#3', type: 'head', label: '3. Issue Details' }, ...rest,
      ],
      onSubmit: async (v) => {
        const types = ticked(v)
        if (!types.length) throw new Error('Tick at least one asset type.')
        // What has been saved is not sent again when one fails and HR retries.
        for (const t of types.filter((x) => !done.has(x))) { try { await api.post('/hrms/assets', { ...shared(v), type: t, name: v[`name:${t}`]?.trim() || t, serial: v[`serial:${t}`] }); done.add(t) } catch (e) { throw new Error(`${done.size ? `Saved: ${[...done].join(', ')}. ` : ''}${t} was not saved: ${e.message}`) } }
        saved(types.length > 1 ? `${types.length} assets added` : 'Asset added')
      },
    })
  }
  return (
    <div className="hrms-scope">
      <HHead title="Company Assets" sub="Track IT equipment and ID cards assigned to employees.">
        <Downloads name="company-assets" title="Company Assets" cols={['Emp ID', 'Employee', 'Asset', 'Asset ID', 'Type', 'Serial No.', 'Issued Date', 'Condition', 'Status']} rows={rows.map((r) => [r.employeeId, r.emp, r.name, r.assetId, r.type, r.serial, dmy(r.issuedDate, ''), r.condition, r.status])} />
        <button className="hbtn pri" onClick={add}><Icon name="plus" size={15} color="#fff" /> Add Asset</button>
      </HHead>
      <div className="stats-row">
        <StatCard label="Total Assets" value={all.length} color="#1d4ed8" bg="#eff6ff" icon="cube" /><StatCard label="Employees with Assets" value={uniq(all.map((r) => r.employeeId)).length} color="#7c3aed" bg="#f5f3ff" icon="users" /><StatCard label="Assigned" value={n('Assigned')} color="#15803d" bg="#f0fdf4" icon="checkcircle" /><StatCard label="Available" value={n('Available')} color="#d97706" bg="#fffbeb" icon="box" />
      </div>
      <div className="h-tabs">{kinds.map(([t, c]) => <button key={t} className={`h-tab ${kind === t ? 'on' : ''}`} onClick={() => setKind(kind === t ? '' : t)}>{t}s<span className="h-tab-n">{c}</span></button>)}</div>
      <div className="h-toolbar"><SearchBox value={q} onChange={(x) => { setQ(x); if (params.get('open')) setParams({}, { replace: true }) }} placeholder="Search by name, asset ID, employee ID, serial no…" /><select className="h-select" aria-label="Asset type" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All Types</option>{ASSET_TYPES.map((t) => <option key={t}>{t}</option>)}</select><span className="h-sub" style={{ margin: 0 }}>{rows.length} {rows.length === 1 ? 'asset' : 'assets'}</span></div>
      <HTable cols={['Emp ID', 'Employee', 'Asset', 'Type', 'Serial No.', 'Issued Date', 'Condition', 'Status', 'Actions']} rows={rows} res={res} empty={q || kind ? 'No assets found. Try adjusting your search.' : 'No assets yet. Use Add Asset to start.'} row={(r) => {
        const ic = ASSET_ICON[r.type] || ['cube', '#64748b', '#f1f5f9']
        return (
          <tr key={r._id}>
            <td style={{ fontWeight: 700 }}>{r.employeeId || '—'}</td><td>{r.emp ? <Emp name={r.emp} /> : <span className="h-emp-sub">Unassigned</span>}</td>
            <td><div className="h-emp"><span className="h-av" style={{ background: ic[2], borderRadius: 10 }}><Icon name={ic[0]} size={16} color={ic[1]} /></span><div><div className="h-emp-nm">{r.name}</div><div className="h-emp-sub">{r.assetId}</div></div></div></td>
            <td>{r.type || '—'}</td><td style={{ color: 'var(--h-mut)' }}>{r.serial || '—'}</td>
            <td>{dmy(r.issuedDate, '—')}</td><td>{r.condition || '—'}</td>
            <td><Pill text={r.status} /></td>
            <td><Acts><Btn onClick={() => edit(r)}>Edit</Btn><Btn red onClick={() => removeRecord(`/hrms/assets/${r._id}`, r.name)}>Delete</Btn></Acts></td>
          </tr>
        )
      }} />
    </div>
  )
}

/* ===== MANAGER DIRECTORY ===== */
export function HrmsManagers() {
  const res = useApi('/hrms/manager-directory'), [q, setQ] = useState(''), rows = (res.data || []).filter((m) => matches(q, m.name, m.title, m.email))
  const add = () => formDialog({
    title: 'Add Manager', submitLabel: 'Add Manager', width: 460,
    fields: [{ k: 'name', label: 'Name', required: true, wide: true, placeholder: 'e.g. Suresh Kumar' }, { k: 'title', label: 'Title', wide: true, placeholder: 'e.g. Sales Head / Project Manager' }, { k: 'email', label: 'Email (optional)', type: 'email', wide: true, placeholder: 'If set, ERM Web manager access is granted automatically', help: 'When the email matches an existing employee, their role flips to Manager and they unlock the ERM Web manager screens.' }],
    onSubmit: async (v) => { const r = await api.post('/hrms/manager-directory', v); saved(`${v.name.trim()} added${r.data.promoted ? ' and given manager access in ERM' : ''}`) },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Manager Directory" sub="People who appear in the Assigned to list and get ERM Web manager access."><button className="hbtn pri" onClick={add}><Icon name="plus" size={15} color="#fff" /> Add Manager</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search managers…" /><span className="h-sub" style={{ margin: 0 }}>{rows.length} manager{rows.length === 1 ? '' : 's'}</span></div>
      <HTable cols={['Name', 'Title', 'Email', 'Action']} rows={rows} res={res} empty={q ? `No managers match “${q}”.` : 'No managers yet. Use Add Manager to create one.'} row={(m) => (
        <tr key={m._id}><td><Emp name={m.name} /></td><td>{m.title || '—'}</td><td style={{ color: 'var(--h-mut)' }}>{m.email || '—'}</td><td><Btn red onClick={() => removeRecord(`/hrms/manager-directory/${m._id}`, m.name, `${m.name} leaves the manager list. If they are an employee, they lose manager access in ERM, and everyone who reports to them is left without a manager.`)}>Remove</Btn></td></tr>
      )} />
    </div>
  )
}

/* ===== ROLE MANAGEMENT ===== */
const AREAS = [['dashboard', 'Dashboard & Analytics', 'grid'], ['employees', 'Employee Directory', 'people'], ['payroll', 'Payroll & Finance', 'wallet'], ['attendance', 'Attendance & Leave', 'cal'], ['settings', 'System Settings', 'gear'], ['live_tracking', 'Live Tracking', 'pin']]
const RIGHTS = ['view', 'create', 'edit', 'delete']
export function HrmsAccess() {
  const res = useApi('/hrms/access-roles'), roles = res.data || [], [id, setId] = useState(''), [draft, setDraft] = useState(null), [busy, setBusy] = useState(false)
  const role = roles.find((r) => r._id === id) || roles[0], ticks = draft || role?.permissions
  const choose = (r) => { setId(r._id); setDraft(null) }
  const flip = (a, x) => setDraft({ ...ticks, [a]: { ...ticks[a], [x]: !ticks[a][x] } })
  const save = async () => { setBusy(true); if (await act(() => api.put(`/hrms/access-roles/${role._id}/permissions`, { permissions: ticks }), `${role.name} permissions saved`)) setDraft(null); setBusy(false) }
  const create = () => formDialog({
    title: 'Create New Role', submitLabel: 'Create Role', width: 480, message: 'Define the identity and primary function of this new access level.',
    fields: [{ k: 'name', label: 'Role Name', required: true, wide: true, placeholder: 'e.g. Finance Admin' }, { k: 'description', label: 'Description', type: 'textarea', wide: true, placeholder: 'What can users with this role do?' }],
    onSubmit: async (v) => { const r = await api.post('/hrms/access-roles', v); choose(r.data); saved(`Role “${r.data.name}” created`) },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Role Management" sub="Configure access levels for each organizational role."><button className="hbtn pri" onClick={create}><Icon name="plus" size={15} color="#fff" /> Create New Role</button></HHead>
      {!role ? <div className="card"><ListState loading={res.loading} error={res.data ? '' : res.error} onRetry={res.reload} text="No roles yet." /></div> : <div className="h-side" style={{ '--side': '260px' }}>
        <div className="card" style={{ padding: 12, alignSelf: 'start' }}>
          <div style={{ fontWeight: 800, fontSize: 14, padding: '4px 8px 10px' }}>Roles</div>
          {roles.map((r) => <div key={r._id} role="button" onClick={() => choose(r)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, cursor: 'pointer', background: r === role ? 'var(--h-primary-light)' : 'transparent' }}>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: r.color + '20', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="shield" size={16} color={r.color} /></span>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</div><div className="h-emp-sub">{r.members} Users</div></div>
            {!['hr', 'manager'].includes(r.name.toLowerCase()) && <button type="button" className="h-ic" title="Delete role" aria-label={`Delete ${r.name}`} style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); removeRecord(`/hrms/access-roles/${r._id}`, r.name) }}><Icon name="trash" size={14} color="#dc2626" /></button>}
          </div>)}
        </div>
        <div className="h-table-card">
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--h-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div><div className="card-title">{role.name} Permissions</div><div className="card-subtitle">{role.description || `Access level for ${role.name.toLowerCase()} users.`}</div></div>
            <Acts><button className="hbtn sm" disabled={!draft || busy} onClick={() => setDraft(null)}>Discard</button><button className="hbtn sm pri" disabled={!draft || busy} onClick={save}>{busy ? 'Saving…' : 'Save Changes'}</button></Acts>
          </div>
          <div className="h-table-wrap"><table className="h-table"><thead><tr>{['Module / Feature', 'View', 'Create', 'Edit', 'Delete'].map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{AREAS.map(([a, l, ic]) => <tr key={a}><td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontWeight: 600 }}><Icon name={ic} size={16} color="var(--h-mut)" /> {l}</span></td>{RIGHTS.map((x) => <td key={x}><input type="checkbox" style={{ width: 18, height: 18 }} aria-label={`${l}: ${x}`} checked={!!ticks[a][x]} onChange={() => flip(a, x)} /></td>)}</tr>)}</tbody></table></div>
          <p className="h-emp-sub" style={{ padding: '12px 18px', margin: 0 }}>These are the role settings kept in HRMS. The HRMS sign-in itself is open to the HR accounts only.</p>
        </div>
      </div>}
    </div>
  )
}
