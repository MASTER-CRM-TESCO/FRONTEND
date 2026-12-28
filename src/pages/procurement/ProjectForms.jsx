// Proposals, handover forms and design records kept with a project.
import { useState } from 'react'
import { api } from '../../lib/api.js'
import { act } from '../../lib/act.js'
import { confirmDialog } from '../../lib/dialog.jsx'
import { useApi } from '../../live/useLive.js'
import { openFile, downloadFile, pickAndUpload, printPage, esc, kv, tableHtml } from '../../lib/files.js'
import { dmy, todayISO, num } from '../../lib/format.js'
import { getUser } from '../../lib/auth.js'
import { FormDrawer, Rows, Fields, Info, Card, Pill, money, amountInWords, COMPANY } from './kit.jsx'
import { company, right } from './orderPrint.js'

const NAME = { proposal: 'Proposal', handover: 'Handover Form', design: 'Design' }
const TITLE = { proposal: 'Proposals (Commercial Quotation)', handover: 'Sales → Project Handover Forms', design: 'Design records (2D / 3D)' }
const text = (label, more) => ({ label, text: '', ...more })
const DEFAULTS = {
  proposal: (p, bank) => ({
    clientName: p.client || '', location: p.projectLocation || p.siteAddress || '', structure: p.typeOfProject || '', referenceCode: p.proposalRefNo || '', date: todayISO(),
    subject: p.typeOfProject ? `Commercial Quotation for Supply & Installation of ${p.typeOfProject}` : '',
    intro: 'We thank you for the opportunity and are pleased to submit our quotation for the supply, fabrication, and erection of the structure detailed below. Our scope covers structural design, fabrication, supply, installation and commissioning as specified.',
    items: [{ description: p.typeOfProject || '', specification: '', unit: 'Sqft', qty: '', rate: '', amount: p.quotedPrice || '' }], gstPct: 18, areaBasis: '',
    scope: ['Structure', 'Membrane', 'Flashing', 'Configuration', 'Accessories', 'Painting', 'Installation'].map((l) => text(l)),
    paymentTerms: [
      { label: 'Payment Schedule', text: '50% against Purchase Order | 40% after erection of material at site | 10% after completion of work.' }, { label: 'Site Preparation', text: 'Foundation, leveling and access arrangements are in the client’s scope.' },
      { label: 'Scaffolding', text: 'To be arranged by the client.' }, { label: 'Final Billing', text: 'Based on actual site measurements. Additional work, if any, charged separately.' }, { label: 'Payment in Favor', text: 'Tesco Structures LLP.' },
    ],
    validity: 'This proposal is valid for 10 days from the date of issuance.\nAny extension may require a revised quotation due to material cost or market changes.',
    bank: { holder: 'Tesco Structures LLP', gstin: COMPANY.gst, ...bank }, signName: p.salespersonName || '', signTitle: 'Business Development Manager', signMobile: '',
  }),
  handover: (p) => ({
    projectName: p.name, structureSummary: p.typeOfProject || '', proposalRef: p.proposalRefNo || '', purchaseOrder: '', clientName: p.client || '', projectLocation: p.projectLocation || '', contactDetails: p.contactDetails || '',
    billingName: p.billingName || '', mobileNumber: p.mobileNumber || '', altMobile: p.altMobile || '', siteAddress: p.siteAddress || '', billingAddress: p.billingAddress || '', gstNumber: p.gstNumber || '', emailWhatsapp: p.emailWhatsapp || '', salespersonName: p.salespersonName || '',
    dateOfOrder: p.dateOfOrder || '', typeOfProject: p.typeOfProject || '', projectSize: p.projectSize || '', design3D: p.design3D ? 'Submitted to client' : 'Not submitted to client', design2D: p.design2D ? 'Submitted to client' : 'Not submitted to client',
    transportationScope: p.transportationScope || '', scaffoldingScope: p.scaffoldingScope || '', tentativeStartDate: p.startDate || '', tentativeCompletionDate: p.tentativeCompletionDate || '', leadTimePromised: p.leadTimePromised || '', potedPrice: 'Yes',
    items: [{ description: p.typeOfProject || '', qty: p.projectSize || '', rate: '', amount: p.quotedPrice || '' }], gstPct: 18,
    paymentSchedule: '50% against Purchase Order\n40% after erection / completion of structure at site\n10% after completion of project', alternateTerms: 'N/A', siteEngineerSign: '', salespersonSign: '', salespersonTitle: 'Business Development Manager',
    confirmationStatement: 'I confirm that all details communicated to the client and project team are accurate and agreed upon. I also acknowledge that the project will commence once the design is confirmed.',
  }),
  design: (p) => ({ title: p.typeOfProject ? `${p.typeOfProject} — Design` : 'Design', designType: '2D', date: todayISO(), designer: '', revision: '', status: 'In Progress', notes: '' }),
}
const f = (k, label, more) => ({ k, label, ...more })
const full = { full: true }, area = (rows) => ({ type: 'textarea', rows, full: true }), date = { type: 'date' }
const SUBMITTED = { type: 'select', options: ['Submitted to client', 'Not submitted to client'] }
const FIELDS = {
  proposal: [f('clientName', 'Client Name', { req: true }), f('referenceCode', 'Reference Code', { ph: 'e.g. TES/BBCL/03' }), f('date', 'Date', date), f('location', 'Location', full), f('structure', 'Structure', full), f('subject', 'Subject', full), f('intro', 'Intro paragraph', area(3))],
  handover: [
    f('projectName', 'Project Name', full), f('structureSummary', 'Structure Summary', full), f('proposalRef', 'Proposal Ref'), f('purchaseOrder', 'Purchase Order', { ph: 'e.g. PO 7069' }),
    { head: '1. Client & Project Details' }, f('clientName', 'Client Name'), f('contactDetails', 'Contact Details (Phone / Email)'), f('projectLocation', 'Project Location', full), f('billingName', 'Billing Name'), f('mobileNumber', 'Mobile Number'), f('altMobile', 'Alternate Mobile Number'), f('gstNumber', 'GST Number'),
    f('siteAddress', 'Site Address', area(2)), f('billingAddress', 'Billing Address', area(2)), f('emailWhatsapp', 'Email ID / WhatsApp Number', full), f('salespersonName', 'Salesperson Name'), f('dateOfOrder', 'Date of Order', date),
    { head: '2. Scope of Work' }, f('typeOfProject', 'Type of Project', full), f('projectSize', 'Project Size / Area'), f('design3D', '3D Design', SUBMITTED), f('design2D', '2D Design', SUBMITTED), f('transportationScope', 'Transportation – Client Scope'), f('scaffoldingScope', 'Scaffolding – Client Scope'),
    { head: '3. Timeline & Delivery Commitment' }, f('tentativeStartDate', 'Tentative Start Date', date), f('tentativeCompletionDate', 'Tentative Completion Date', date), f('leadTimePromised', 'Lead Time Promised', full),
    { head: '4. Pricing & Payment Terms' }, f('potedPrice', 'PO-ted Price', { type: 'select', options: ['Yes', 'No'] }),
  ],
  design: [f('title', 'Design Title', { req: true, full: true }), f('designType', 'Design Type', { type: 'select', options: ['2D', '3D', '2D + 3D', 'Other'] }), f('status', 'Status', { type: 'select', options: ['In Progress', 'Submitted to Client', 'Approved', 'Revision Required'] }), f('date', 'Date', date), f('designer', 'Designer / Prepared by'), f('revision', 'Revision', { ph: 'e.g. R0, R1' }), f('notes', 'Notes', area(3))],
}
const AFTER = {
  handover: [f('paymentSchedule', 'Payment Schedule (one point per line)', area(3)), f('alternateTerms', 'Alternate payment terms (if not applicable)', full), { head: '5. Site Engineer Visit Completed' }, f('siteEngineerSign', 'Site Engineer Sign (name)'), f('salespersonSign', 'Salesperson Sign (name)'), f('salespersonTitle', 'Salesperson Title'), f('confirmationStatement', 'Confirmation statement', area(3))],
  proposal: [f('validity', 'Proposal Validity (one point per line)', area(2)), f('signName', 'Signatory Name'), f('signTitle', 'Signatory Title'), f('signMobile', 'Signatory Mobile')],
}
const BANK = [f('name', 'Bank Name'), f('holder', 'Account Holder'), f('account', 'Account Number'), f('ifsc', 'IFSC Code'), f('branch', 'Branch'), f('gstin', 'GSTIN')]
// Quantity × rate fills the amount; it can still be typed for a lump sum.
const calc = (part) => (x, r) => { const q = num(part === 'qty' ? x : r.qty), rate = num(part === 'rate' ? x : r.rate); return q && rate ? { amount: Math.round(q * rate * 100) / 100 } : {} }
const itemCols = (kind) => [f('description', 'Description', full), ...(kind === 'proposal' ? [f('specification', 'Specification'), f('unit', 'Unit')] : []), f('qty', 'Qty', { fill: calc('qty') }), f('rate', 'Rate (₹)', { type: 'number', fill: calc('rate') }), f('amount', 'Amount (₹)', { type: 'number' })]
const ROW = [f('label', 'Label'), f('text', 'Text', full)]
const totals = (d) => { const total = (d.items || []).reduce((s, i) => s + num(i.amount), 0), gst = total * num(d.gstPct) / 100; return { total, gst, grand: total + gst } }

function Editor({ kind, project, form, bank, onClose }) {
  const values = { ...DEFAULTS[kind](project, bank), ...(form?.data || {}) }
  return (
    <FormDrawer wide={kind !== 'design'} title={`${form ? 'Edit' : 'New'} ${NAME[kind]}`} hint={`For ${project.name}. Fields are filled from the project; edit anything, then save.`} fields={FIELDS[kind]} values={values} onClose={onClose} submitLabel={form ? 'Save changes' : 'Create form'} done={`${NAME[kind]} saved`}
      onSave={(v) => (form ? api.patch(`/procurement/forms/${form.id}`, { data: v }) : api.post(`/procurement/projects/${project.id}/forms`, { kind, data: v }))}>
      {(v, set) => {
        if (kind === 'design') return <p className="p-hint full">After saving, use “Upload design file” on the record to add the drawings.</p>
        const t = totals(v), lines = (k, title) => <Rows title={title} rows={v[k] || []} cols={ROW} blank={() => text('')} onChange={(x) => set(k, x)} min={0} add="+ Add" />
        return (
          <>
            <Rows title={kind === 'proposal' ? 'Cost Estimation' : 'Pricing lines'} rows={v.items} cols={itemCols(kind)} blank={() => ({ description: '', qty: '', rate: '', amount: '' })} onChange={(x) => set('items', x)} />
            <Fields fields={[f('gstPct', 'GST %', { type: 'number' })]} vals={v} set={set} />
            <div className="p-rows full p-sum"><div><span>Total</span><span>{money(t.total)}</span></div><div><span>GST</span><span>{money(t.gst)}</span></div><div className="t"><span>Grand Total</span><span>{money(t.grand)}</span></div></div>
            {kind === 'proposal' && <><Fields fields={[f('areaBasis', 'Area basis (note)', { full: true, ph: 'e.g. 88.5 ft × 8 ft = 708 Sqft' })]} vals={v} set={set} />{lines('scope', 'Scope & Specifications')}{lines('paymentTerms', 'Payment Terms')}</>}
            <Fields fields={AFTER[kind]} vals={v} set={set} />
            {kind === 'proposal' && <><div className="p-sec full">Bank details</div><Fields fields={BANK} vals={v.bank || {}} set={(k, x) => set('bank', { ...v.bank, [k]: x })} /></>}
          </>
        )
      }}
    </FormDrawer>
  )
}

const show = (field, v) => (field.type === 'date' ? dmy(v) : v)
const points = (s) => `<ul>${String(s || '').split('\n').filter((x) => x.trim()).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
const labelled = (rows) => `<ul>${(rows || []).filter((r) => r.text).map((r) => `<li><b>${esc(r.label)}:</b> ${esc(r.text)}</li>`).join('')}</ul>`
function print(form) {
  const d = form.data, kind = form.kind, t = totals(d), proposal = kind === 'proposal'
  const money2 = `${tableHtml(proposal ? ['#', 'Description', 'Specification', 'Unit', 'Qty', 'Rate', 'Amount'] : ['#', 'Description', 'Qty', 'Rate', 'Amount'], (d.items || []).map((i, n) => [n + 1, i.description, ...(proposal ? [i.specification || '-', i.unit || '-'] : []), i.qty || '-', i.rate ? money(i.rate) : '-', money(i.amount)]))}${right([['Total', money(t.total)], [`GST @ ${num(d.gstPct)}%`, money(t.gst)], ['Grand Total', money(t.grand)]])}<p><b>Amount in words:</b> ${esc(amountInWords(Math.round(t.grand)))}</p>`
  if (proposal) {
    return printPage(`Proposal ${d.referenceCode || form.id}`, `${company}${kv([['Client', d.clientName], ['Reference', d.referenceCode], ['Location', d.location], ['Date', dmy(d.date)], ['Structure', d.structure]])}<h2>${esc(d.subject || 'Commercial Quotation')}</h2><p>Dear Sir/Madam,</p><p>${esc(d.intro)}</p><h2>Cost Estimation</h2>${money2}${d.areaBasis ? `<p>Area basis: ${esc(d.areaBasis)}</p>` : ''}
      ${(d.scope || []).some((r) => r.text) ? `<h2>Scope &amp; Specifications</h2>${labelled(d.scope)}` : ''}<h2>Payment Terms</h2>${labelled(d.paymentTerms)}<h2>Proposal Validity</h2>${points(d.validity)}<h2>Bank Details</h2>${kv(BANK.map((b) => [b.label, (d.bank || {})[b.k]]))}<p style="margin-top:36px">For TESCO STRUCTURES LLP<br><br><br><b>${esc(d.signName)}</b><br>${esc(d.signTitle)}<br>${esc(d.signMobile)}</p>`)
  }
  const parts = []
  for (const x of FIELDS.handover) { if (x.head || !parts.length) parts.push([x.head || 'Project', []]); if (!x.head) parts.at(-1)[1].push([x.label, show(x, d[x.k])]) }
  return printPage(`Handover Form ${form.id}`, `${company}${parts.map(([h, rows]) => `<h2>${esc(h)}</h2>${kv(rows)}`).join('')}${money2}<h2>Payment Schedule</h2>${points(d.paymentSchedule)}<p>Alternate terms: ${esc(d.alternateTerms || '-')}</p><h2>5. Site Engineer Visit Completed</h2><p>${esc(d.confirmationStatement)}</p>${kv([['Site Engineer', d.siteEngineerSign], ['Salesperson', d.salespersonSign], ['Title', d.salespersonTitle]])}`)
}

const TAG = { completed: 'Completed form', design: 'Design file', support: 'Supporting' }
function Record({ form, onEdit }) {
  const design = form.kind === 'design', files = form.files || [], save = (list, msg) => act(() => api.patch(`/procurement/forms/${form.id}`, { files: list }), msg)
  const upload = async (category) => { const r = await pickAndUpload('procurement', { accept: '.pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.dwg,.dxf,.zip' }); if (r) save([...files, { ...r, category, by: getUser()?.name }], 'File uploaded') }
  const remove = async () => { if (await confirmDialog({ title: `Delete ${form.id}?`, message: 'The form and its uploaded files are removed from this project.', confirmLabel: 'Delete', danger: true })) act(() => api.del(`/procurement/forms/${form.id}`), 'Form deleted') }
  return (
    <div className="p-row">
      <div className="p-row-h" style={{ flexWrap: 'wrap' }}><span style={{ color: 'var(--p-fg)' }}>{form.title || form.ref || form.id}<div className="sub">{[form.id, form.ref, design && form.data?.designType, dmy(form.date, '')].filter(Boolean).join(' · ')} {design && <Pill text={form.data?.status} />}</div></span>
        <span>{!design && <button className="link" onClick={() => print(form)}>Print / PDF</button>}<button data-edit className="link" onClick={onEdit}>Edit</button><button data-edit className="link" onClick={() => upload(design ? 'design' : 'completed')}>{design ? 'Upload design file' : 'Upload completed form'}</button><button data-edit className="link" onClick={() => upload('support')}>+ Supporting document</button><button data-edit className="link" onClick={remove}>Delete</button></span></div>
      {files.length > 0 && <Info rows={files.map((x) => [`${TAG[x.category] || 'File'} · ${x.name}`, <span key={x.id}><button className="link" onClick={() => openFile(x)}>View</button><button className="link" onClick={() => downloadFile(x)}>Download</button><button data-edit className="link" onClick={() => save(files.filter((y) => y.id !== x.id), 'File removed')}>Remove</button></span>])} />}
    </div>
  )
}

export default function ProjectForms({ project, forms, kinds }) {
  const bank = useApi(kinds.includes('proposal') ? '/procurement/forms-bank' : null).data
  const [edit, setEdit] = useState(null)
  return (
    <>
      {edit && <Editor {...edit} project={project} bank={bank} onClose={() => setEdit(null)} />}
      {kinds.map((kind) => {
        const list = forms.filter((x) => x.kind === kind)
        return <Card key={kind} title={TITLE[kind]} right={<button data-edit className="btn primary sm" onClick={() => setEdit({ kind })}>+ New {NAME[kind]}</button>}>{list.length ? <div style={{ display: 'grid', gap: 10 }}>{list.map((x) => <Record key={x.id} form={x} onEdit={() => setEdit({ kind, form: x })} />)}</div> : <p className="p-note">None yet. A new one is filled in from this project.</p>}</Card>
      })}
    </>
  )
}
