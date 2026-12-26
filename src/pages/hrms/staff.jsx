// The staff directory: employees, departments, designations and company assets.
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { api } from '../../lib/api.js'
import { act, saved } from '../../lib/act.js'
import { formDialog, infoDialog, confirmDialog } from '../../lib/dialog.jsx'
import { validateFields, optionsOf } from '../../lib/fields.jsx'
import { exportCsv } from '../../lib/exportCsv.js'
import { toast } from '../../lib/toast.jsx'
import { useApi } from '../../live/useLive.js'
import { dmy, inr, todayISO, uniq, fmtRange, num, monthName } from '../../lib/format.js'
import { HHead, HTable, Pill, Emp, SearchBox, Acts, Btn, StatCard, drawerForm, removeRecord, matches, nameOf, avColor, monthNow } from './kit.jsx'

const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say']
const BLOOD = ['A+', 'A-', 'A1+', 'A1-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Intern']
const STATUS = ['Active', 'On Leave', 'Inactive', 'Terminated']
const strong = (v) => (String(v).length < 8 ? 'Use at least 8 characters' : '')
const username = (v) => (/^[a-z0-9_.-]{3,30}$/i.test(v) ? '' : '3 to 30 letters, numbers, dots, dashes or underscores')
const uan = (v) => (/^\d{12}$/.test(v) ? '' : 'UAN has 12 digits')
const year = (v) => (/^(19|20)\d{2}$/.test(v) ? '' : 'Enter a year such as 2022')

// Employee fields. `ctx` holds the department, designation and manager lists.
const FIELDS = {
  firstName: { label: 'First Name', required: true, placeholder: 'Enter first name', check: (v) => (v.trim().length < 2 ? 'At least 2 letters' : '') },
  lastName: { label: 'Last Name', required: true, placeholder: 'Enter last name' },
  username: { label: 'Username', required: true, placeholder: 'Enter username', check: username },
  password: { label: 'Password', type: 'password', required: true, placeholder: 'At least 8 characters', check: strong, help: 'For signing in to Master CRM. Someone who already has a login keeps their own password.' },
  email: { label: 'Email', type: 'email', required: true, placeholder: 'Enter email address' },
  phone: { label: 'Phone', type: 'phone', required: true, placeholder: 'Enter phone number' },
  dob: { label: 'Date of Birth', type: 'date', check: (v) => (v > todayISO() ? 'This date is in the future' : '') },
  gender: { label: 'Gender', type: 'select', options: GENDERS },
  bloodGroup: { label: 'Blood Group', type: 'select', options: BLOOD },
  street: { label: 'Street', placeholder: 'Enter street address' }, city: { label: 'City', placeholder: 'Enter city' }, state: { label: 'State', placeholder: 'Enter state' }, country: { label: 'Country', placeholder: 'Enter country' },
  employeeId: { label: 'Employee ID', required: true, placeholder: 'e.g. TES051', check: (v) => (/^[A-Z0-9][A-Z0-9-]{1,19}$/i.test(v.trim()) ? '' : 'Letters, numbers and dashes only') },
  departmentName: { label: 'Department', type: 'select', required: true, options: (_, c) => c.departments },
  designationTitle: { label: 'Designation', type: 'select', required: true, options: (v, c) => { const own = c.designations.filter((d) => !d.dept || d.dept === v.departmentName).map((d) => d.title); return uniq(own.length ? own : c.designations.map((d) => d.title)) } },
  assignedTo: { label: 'Manager', type: 'select', options: (_, c) => [['', 'No manager'], ...c.managers.map((m) => [m.name, `${m.name}${m.title ? ` - ${m.title}` : ''}`])] },
  role: { label: 'Role in the company', type: 'select', options: [['employee', 'Employee'], ['manager', 'Manager']], help: 'Managers can be chosen as someone’s manager and get Manager Access in ERM.' },
  joiningDate: { label: 'Joining Date', type: 'date', required: true },
  salary: { label: 'Monthly Salary', type: 'amount', required: true, positive: true, placeholder: 'Enter salary' },
  employmentType: { label: 'Employment Type', type: 'select', options: TYPES },
  workLocation: { label: 'Work Location', type: 'select', options: ['Head Office', 'Chennai', 'On Site'] },
  petrolEligible: { label: 'Automatic petrol allowance', type: 'check' },
  university: { label: 'University / College', required: true, placeholder: 'Enter university or college' }, fieldOfStudy: { label: 'Field of Study', required: true, placeholder: 'e.g. Computer Science' },
  degree: { label: 'Degree', required: true, placeholder: 'e.g. B.E' }, graduationYear: { label: 'Graduation Year', required: true, placeholder: 'e.g. 2022', check: year },
  pf: { label: 'Monthly PF (₹)', type: 'amount', placeholder: '0' }, professionalTax: { label: 'Monthly Professional Tax (₹)', type: 'amount', placeholder: '0' },
  pfAccountNumber: { label: 'PF Account Number', placeholder: 'e.g. TN/MAS/0000000' }, uan: { label: 'UAN', placeholder: '12-digit UAN', check: uan },
  status: { label: 'Status', type: 'select', required: true, options: STATUS },
}
const pick = (keys, over = {}) => keys.map((k) => ({ k, ...FIELDS[k], ...(over[k] || {}) }))
const ADDRESS = ['street', 'city', 'state', 'country'], EDUCATION = ['degree', 'university', 'fieldOfStudy', 'graduationYear'], MONEY = ['salary', 'pf', 'professionalTax']
// Flat form values ↔ the stored record.
function toRecord(v) {
  const r = { ...v }
  for (const [group, keys] of [['address', ADDRESS], ['education', EDUCATION]]) if (keys.some((k) => k in v)) { r[group] = Object.fromEntries(keys.map((k) => [k, v[k] || ''])); keys.forEach((k) => delete r[k]) }
  for (const k of MONEY) if (k in v) r[k] = num(v[k])
  return r
}
const toForm = (e) => ({ ...e, ...e.address, ...e.education })
const EDIT = ['firstName', 'lastName', 'email', 'phone', 'dob', 'gender', 'bloodGroup', 'employeeId', 'departmentName', 'designationTitle', 'assignedTo', 'role', 'status', 'employmentType', 'joiningDate', 'salary', 'pf', 'professionalTax', 'pfAccountNumber', 'uan', 'workLocation', ...ADDRESS, 'petrolEligible']

function useLists() {
  const departments = useApi('/hrms/departments').data || [], designations = useApi('/hrms/designations').data || [], managers = useApi('/hrms/managers').data || []
  return { departments: departments.filter((d) => d.status !== 'Inactive').map((d) => d.name).sort(), designations, managers }
}

/* ===== EMPLOYEE DIRECTORY ===== */
const GONE = ['Terminated', 'Inactive']
const TABS = [['All Employees', () => true], ['Active', (r) => !GONE.includes(r.status)], ['Resigned', (r) => GONE.includes(r.status)]]
const Rows = ({ items }) => <div className="dlg-grid" style={{ gap: '4px 24px' }}>{items.map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}><span style={{ color: 'var(--mut)' }}>{k}</span><b style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v || '—'}</b></div>)}</div>
const H = ({ children }) => <h4 style={{ margin: '20px 0 6px', fontSize: 14, fontWeight: 800 }}>{children}</h4>

function EmployeeDetails({ e }) {
  const m = monthNow()
  const att = useApi(`/hrms/attendance/person?employeeId=${e.employeeId}&month=${m.month}&year=${m.year}`).data
  const assets = (useApi('/hrms/assets').data || []).filter((a) => a.employeeId === e.employeeId)
  const leaves = (useApi('/hrms/leave-requests').data || []).filter((l) => l.employeeId === e.employeeId && ['pending', 'approved'].includes(l.status) && (l.endDate || l.date) >= todayISO())
  const s = att?.summary
  return (
    <div>
      <Rows items={[['Employee ID', e.employeeId], ['Status', e.status], ['Email', e.email], ['Phone', e.phone], ['Date of birth', dmy(e.dob, '')], ['Gender', e.gender], ['Blood group', e.bloodGroup], ['Address', Object.values(e.address || {}).filter(Boolean).join(', ')]]} />
      <H>Employment Details</H>
      <Rows items={[['Department', e.departmentName], ['Designation', e.designationTitle], ['Reporting to', e.assignedTo], ['Joining date', dmy(e.joiningDate, '')], ['Type', e.employmentType], ['Salary', inr(e.salary)], ['PF account no.', e.pfAccountNumber], ['UAN', e.uan], ['Education', [e.education?.degree, e.education?.university, e.education?.graduationYear].filter(Boolean).join(', ')], ['Petrol allowance', e.petrolEligible ? 'Automatic' : 'Claimed by hand']]} />
      <H>Attendance, {monthName(m.month, m.year)}</H>
      {s ? <Rows items={[['Present', s.present], ['Absent', s.absent], ['Late', s.late], ['Permission', s.permission], ['Half day', s.halfday], ['On leave', s.leave]]} /> : <p style={{ color: 'var(--mut)', margin: 0 }}>Loading…</p>}
      <H>Upcoming Leaves</H>
      {leaves.length ? <Rows items={leaves.map((l) => [`${l.requestType === 'permission' ? 'Permission' : l.leaveType}, ${fmtRange(l)}`, l.status])} /> : <p style={{ color: 'var(--mut)', margin: 0 }}>None</p>}
      <H>Assigned Assets</H>
      {assets.length ? <Rows items={assets.map((a) => [a.name, a.serial])} /> : <p style={{ color: 'var(--mut)', margin: 0 }}>None</p>}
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
    fields: pick(EDIT, { departmentName: { options: () => uniq([...lists.departments, e.departmentName]) }, designationTitle: { options: (v) => uniq([...FIELDS.designationTitle.options(v, lists), e.designationTitle]) }, assignedTo: { options: () => { const o = FIELDS.assignedTo.options(null, { managers: lists.managers.filter((m) => m.employeeId !== e.employeeId) }); return !e.assignedTo || o.some((x) => x[0] === e.assignedTo) ? o : [...o, [e.assignedTo, e.assignedTo]] } }, salary: { positive: false } }),
    values: toForm(e),
    onSubmit: async (v) => { await api.patch(`/hrms/employees/${encodeURIComponent(e.employeeId)}`, toRecord(Object.fromEntries(EDIT.map((k) => [k, v[k] ?? (k === 'petrolEligible' ? false : '')])))); saved('Employee updated') },
  })
  const password = (e) => formDialog({
    title: `Reset password: ${nameOf(e)}`, submitLabel: 'Reset Password', width: 460, message: 'Give the new password to the employee yourself. It replaces the old one straight away.',
    fields: [{ k: 'a', label: 'New password', type: 'password', required: true, wide: true, check: strong }, { k: 'b', label: 'Confirm new password', type: 'password', required: true, wide: true, check: (v, all) => (v === all.a ? '' : 'The passwords do not match') }],
    onSubmit: async (v) => { await api.post(`/hrms/employees/${encodeURIComponent(e.employeeId)}/password`, { newPassword: v.a }); toast('Password reset') },
  })
  const details = (e) => infoDialog({ title: nameOf(e), width: 720, body: <EmployeeDetails e={e} />, foot: <><button className="btn" onClick={() => password(e)}><Icon name="lock" size={14} /> Reset Password</button><button className="btn" onClick={() => exportCsv(`employee-${e.employeeId}`, ['Field', 'Value'], [['Name', nameOf(e)], ['Employee ID', e.employeeId], ['Email', e.email], ['Phone', e.phone], ['Department', e.departmentName], ['Designation', e.designationTitle], ['Reporting to', e.assignedTo], ['Joining date', dmy(e.joiningDate, '')], ['Employment type', e.employmentType], ['Salary', e.salary], ['Status', e.status]])}><Icon name="download" size={14} /> Export</button><button className="btn pri" onClick={() => edit(e)}>Edit</button></> })
  const remove = (e) => removeRecord(`/hrms/employees/${encodeURIComponent(e.employeeId)}`, nameOf(e), `This deletes the employee record with all attendance, leave, allowance, complaint and payslip records, and closes their ERM login. To keep the records, set the status to Terminated instead.`)
  const openId = params.get('open')
  useEffect(() => { const e = openId && rows.find((r) => r.employeeId === openId); if (e) { details(e); setParams({}, { replace: true }) } }, [openId, rows])

  return (
    <div className="hrms-scope">
      <HHead title="Employee Directory" sub="Manage and view all registered team members.">
        <button className="hbtn" onClick={() => exportCsv('employees', ['Name', 'Emp ID', 'Department', 'Role', 'Manager', 'Status', 'Email', 'Phone', 'Joining Date'], shown.map((r) => [nameOf(r), r.employeeId, r.departmentName, r.designationTitle, r.assignedTo, r.status, r.email, r.phone, dmy(r.joiningDate, '')]))}><Icon name="download" size={14} /> Export</button>
        <button className="hbtn pri" onClick={() => nav('/hrms/new-employee')}><Icon name="plus" size={15} color="#fff" /> Add Employee</button>
      </HHead>
      <div className="h-tabs">{TABS.map(([l, test], i) => <button key={l} className={`h-tab ${tab === i ? 'on' : ''}`} onClick={() => setTab(i)}>{l}<span className="h-tab-n">{rows.filter(test).length}</span></button>)}</div>
      <div className="h-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, email or ID…" />
        <select className="h-select" aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{uniq(rows.map((r) => r.departmentName)).map((d) => <option key={d}>{d}</option>)}</select>
        <select className="h-select" aria-label="Designation" value={job} onChange={(e) => setJob(e.target.value)}><option value="">All designations</option>{uniq(rows.map((r) => r.designationTitle)).map((d) => <option key={d}>{d}</option>)}</select>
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
  ['User Information', 'id', ['firstName', 'lastName', 'username', 'password', 'email', 'phone', 'dob', 'gender', 'bloodGroup', 'street', 'city', 'state']],
  ['Employment Information', 'wallet', ['employeeId', 'departmentName', 'designationTitle', 'assignedTo', 'joiningDate', 'salary', 'employmentType', 'workLocation', 'role', 'pf', 'professionalTax', 'petrolEligible']],
  ['Education Information', 'doc', ['university', 'fieldOfStudy', 'degree', 'graduationYear', 'pfAccountNumber', 'uan']],
  ['Submit', 'check', []],
]
function StepField({ f, v, ctx, bad, set }) {
  const type = { date: 'date', email: 'email', password: 'password', phone: 'tel' }[f.type] || 'text'
  if (f.type === 'check') return <div className="h-field wide"><label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" style={{ width: 18, height: 18 }} checked={!!v} onChange={(e) => set(e.target.checked)} /> Petrol eligible: claim petrol automatically from the distance travelled</label></div>
  return (
    <div className="h-field">
      <label htmlFor={f.k}>{f.required && <span className="req">*</span>}{f.label}</label>
      {f.type === 'select'
        ? <select id={f.k} value={v ?? ''} onChange={(e) => set(e.target.value)}>{!optionsOf(f, ctx.vals, ctx).some((o) => o[0] === '') && <option value="">Select</option>}{optionsOf(f, ctx.vals, ctx).map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
        : <input id={f.k} type={type} inputMode={f.type === 'amount' ? 'decimal' : undefined} autoComplete={type === 'password' ? 'new-password' : 'off'} placeholder={f.placeholder} value={v ?? ''} onChange={(e) => set(e.target.value)} />}
      {bad ? <span className="h-bad">{bad}</span> : f.help && <span className="h-emp-sub">{f.help}</span>}
    </div>
  )
}
export function HrmsNewEmployee() {
  const nav = useNavigate(), lists = useLists()
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [bad, setBad] = useState({})
  const [v, setV] = useState({ employmentType: 'Full-time', role: 'employee', workLocation: 'Head Office', assignedTo: '' })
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
    if (ok) nav('/hrms/employees')
  }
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
          <div className="h-form-sec">{STEPS[step][0]}</div>
          {step < 3 && <div className="h-grid">{pick(STEPS[step][2]).map((f) => <StepField key={f.k} f={f} v={v[f.k]} ctx={ctx} bad={bad[f.k]} set={(x) => { setV((s) => ({ ...s, [f.k]: x })); setBad((b) => ({ ...b, [f.k]: undefined })) }} />)}</div>}
          {step === 3 && <>
            <p className="h-sub" style={{ margin: '0 0 12px' }}>Check the details, then create the employee record. This also creates their login.</p>
            {STEPS.slice(0, 3).map(([l, , keys]) => <div key={l}><H>{l}</H><Rows items={pick(keys.filter((k) => k !== 'password')).map((f) => [f.label, f.type === 'check' ? (v[f.k] ? 'Yes' : 'No') : f.type === 'date' ? dmy(v[f.k], '') : f.type === 'amount' ? inr(v[f.k], '') : v[f.k]])} /></div>)}
          </>}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
            <button type="button" className="hbtn" onClick={() => (step ? setStep(step - 1) : cancel())}>{step ? 'Back' : 'Cancel'}</button>
            {step < 3
              ? <button key="next" type="submit" className="hbtn pri">Next <Icon name="chev" size={14} color="#fff" /></button>
              : <button key="create" type="submit" className="hbtn pri" disabled={busy}>{busy ? 'Creating…' : <><Icon name="check" size={14} color="#fff" /> Create Employee</>}</button>}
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
    title: r ? 'Edit Department' : 'Add Department', values: r || { status: 'Active', manager: '' }, submitLabel: r ? 'Update' : 'Save',
    fields: [{ k: 'name', label: 'Department Name', required: true, placeholder: 'e.g. Procurement' }, { k: 'manager', label: 'Department Manager', type: 'select', options: [['', 'No manager'], ...managers.map((m) => [m.name, m.name])] }, { k: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }],
    onSubmit: async (v) => { const b = { name: v.name.trim(), manager: v.manager || '', status: v.status }; await (r ? api.patch(`/hrms/departments/${r._id}`, b) : api.post('/hrms/departments', b)); saved(r ? 'Department updated' : 'Department added') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Department Directory" sub="Manage and view all organizational departments."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Add Dept</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search departments…" /></div>
      <HTable cols={['Department', 'Dept. Manager', 'Headcount', 'Status', 'Action']} rows={rows} res={res} empty={q ? 'No departments match.' : 'No departments yet.'} row={(r) => (
        <tr key={r._id}>
          <td><div className="h-emp"><span className="h-av" style={{ background: avColor(r.name), borderRadius: 11 }}><Icon name="org" size={16} color="#fff" /></span><span className="h-emp-nm">{r.name}</span></div></td>
          <td>{r.manager || '—'}</td>
          <td><Pill text={`${r.count} ${r.count === 1 ? 'employee' : 'employees'}`} kind="blue" /></td>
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
    title: r ? 'Edit Designation' : 'Add Designation', values: r || { dept: '' }, submitLabel: r ? 'Update' : 'Save',
    fields: [{ k: 'title', label: 'Job Title', required: true, placeholder: 'e.g. Project Engineer' }, { k: 'dept', label: 'Department', type: 'select', options: [['', 'Any department'], ...uniq([...depts, r?.dept])] }],
    onSubmit: async (v) => { const b = { title: v.title.trim(), dept: v.dept || '' }; await (r ? api.patch(`/hrms/designations/${r._id}`, b) : api.post('/hrms/designations', b)); saved(r ? 'Designation updated' : 'Designation added') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Job Designations" sub="Manage roles and job titles across departments."><button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Add Designation</button></HHead>
      <div className="h-toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search designations…" /></div>
      <HTable cols={['Job Title', 'Department', 'Employees', 'Action']} rows={rows} res={res} empty={q ? 'No designations match.' : 'No designations yet.'} row={(r) => (
        <tr key={r._id}>
          <td style={{ fontWeight: 700 }}>{r.title}</td><td>{r.dept || '—'}</td><td><Pill text={r.count} kind="blue" /></td>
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
  const rows = all.filter((r) => matches(q, r.name, r.assetId, r.serial, r.emp, r.employeeId, r.type))
  const n = (s) => all.filter((r) => r.status === s).length
  const form = (r) => drawerForm({
    title: r ? 'Edit Asset' : 'Add Asset', submitLabel: r ? 'Update' : 'Save', values: r || { type: 'Laptop', condition: 'New', status: 'Available', employeeId: '' },
    onChange: (k, v, s) => (k === 'employeeId' ? { status: v ? 'Assigned' : s.status === 'Assigned' ? 'Available' : s.status } : k === 'status' && v !== 'Assigned' && v === 'Available' ? { employeeId: '' } : {}),
    fields: [
      { k: 'name', label: 'Asset Name', required: true, placeholder: 'e.g. MacBook Pro 14"' }, { k: 'type', label: 'Type', type: 'select', required: true, options: ASSET_TYPES }, { k: 'serial', label: 'Serial No', required: true, placeholder: 'e.g. MBP-2024-001' },
      { k: 'employeeId', label: 'Assigned To', type: 'picker', options: [['', 'Nobody'], ...people.map((e) => [e.employeeId, `${nameOf(e)} (${e.employeeId})`])], placeholder: 'Search an employee' },
      { k: 'issuedDate', label: 'Issued Date', type: 'date', show: (v) => !!v.employeeId }, { k: 'condition', label: 'Condition', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'] },
      { k: 'status', label: 'Status', type: 'select', required: true, options: ['Available', 'Assigned', 'Under Repair', 'Retired', 'Lost'], check: (v, s) => (v === 'Assigned' && !s.employeeId ? 'Choose the employee who has it' : '') }, { k: 'notes', label: 'Notes', type: 'textarea' },
    ],
    onSubmit: async (v) => { const b = Object.fromEntries(['name', 'type', 'serial', 'employeeId', 'issuedDate', 'condition', 'status', 'notes'].map((k) => [k, v[k] ?? ''])); await (r ? api.patch(`/hrms/assets/${encodeURIComponent(r.assetId || r._id)}`, b) : api.post('/hrms/assets', b)); saved(r ? 'Asset updated' : 'Asset added') },
  })
  return (
    <div className="hrms-scope">
      <HHead title="Company Assets" sub="Track IT equipment and ID cards assigned to employees.">
        <button className="hbtn" onClick={() => exportCsv('company-assets', ['Asset', 'Asset ID', 'Type', 'Serial No', 'Assigned To', 'Employee ID', 'Issued', 'Condition', 'Status'], rows.map((r) => [r.name, r.assetId, r.type, r.serial, r.emp, r.employeeId, dmy(r.issuedDate, ''), r.condition, r.status]))}><Icon name="download" size={14} /> Export</button>
        <button className="hbtn pri" onClick={() => form()}><Icon name="plus" size={15} color="#fff" /> Add Asset</button>
      </HHead>
      <div className="stats-row n3">
        <StatCard label="Total Assets" value={all.length} color="#1d4ed8" bg="#eff6ff" icon="cube" /><StatCard label="Assigned" value={n('Assigned')} color="#15803d" bg="#f0fdf4" icon="checkcircle" /><StatCard label="Available" value={n('Available')} color="#d97706" bg="#fffbeb" icon="box" />
      </div>
      <div className="h-toolbar"><SearchBox value={q} onChange={(x) => { setQ(x); if (params.get('open')) setParams({}, { replace: true }) }} placeholder="Search by name, asset ID, employee ID, serial no…" /></div>
      <HTable cols={['Asset', 'Type', 'Serial No', 'Assigned To', 'Status', 'Action']} rows={rows} res={res} empty={q ? 'No assets match.' : 'No assets yet.'} row={(r) => {
        const ic = ASSET_ICON[r.type] || ['cube', '#64748b', '#f1f5f9']
        return (
          <tr key={r._id}>
            <td><div className="h-emp"><span className="h-av" style={{ background: ic[2], borderRadius: 10 }}><Icon name={ic[0]} size={16} color={ic[1]} /></span><div><div className="h-emp-nm">{r.name}</div><div className="h-emp-sub">{r.assetId}</div></div></div></td>
            <td>{r.type || '—'}</td><td style={{ color: 'var(--h-mut)' }}>{r.serial || '—'}</td>
            <td>{r.emp ? <>{r.emp}<div className="h-emp-sub">{r.employeeId}</div></> : <span className="h-emp-sub">Unassigned</span>}</td>
            <td><Pill text={r.status} /></td>
            <td><Acts><Btn onClick={() => form(r)}>Edit</Btn><Btn red onClick={() => removeRecord(`/hrms/assets/${encodeURIComponent(r.assetId || r._id)}`, r.name)}>Delete</Btn></Acts></td>
          </tr>
        )
      }} />
    </div>
  )
}
