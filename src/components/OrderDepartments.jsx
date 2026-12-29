// Where a confirmed order stands in Execution, Procurement and Design, with the site's progress,
// the approved designs and the conversation with Execution.
import { api } from '../lib/api.js'
import { act, saved } from '../lib/act.js'
import { formDialog } from '../lib/dialog.jsx'
import { dmy, dmyt } from '../lib/format.js'
import { Bar, Tag } from '../lib/ui.jsx'
import { connected } from '../lib/department.js'
import { viewOnly } from '../lib/viewing.js'
import { useApi } from '../live/useLive.js'
import { HandoverSignIn } from './PortalLogin.jsx'
import { Block, Comment, FileLine, Log } from '../lists/execution.jsx'
import { D_STATUS } from '../lists/design.jsx'

const path = (o, x) => `/sales/orders/${encodeURIComponent(o.id)}/${x}`
export const wantsDesign = (o) => !!(o.design2d || o.design3d)
export const sendHandover = (o) => act(() => api.post(path(o, 'handover'), {}), 'Handover sent')
export const sendToDesign = (o) => formDialog({
  title: 'Send to Design', submitLabel: 'Send to Design', message: `${o.id} · ${o.client}. The Design Head gets the order's project details and files, without prices.`,
  values: { design: o.design2d && o.design3d ? 'Both' : o.design3d ? '3D Design' : o.design2d ? '2D Design' : '', dueDate: o.designDue || '', note: o.designNote || '' },
  fields: [{ k: 'design', label: 'Design needed', type: 'select', required: true, placeholder: 'Select…', options: ['2D Design', '3D Design', 'Both'] }, { k: 'dueDate', label: 'Design needed by', type: 'date' },
    { k: 'note', label: 'Instructions for the Design team', type: 'textarea', wide: true }],
  onSubmit: async (v) => saved('Sent to the Design Head', await api.post(path(o, 'design'), { design: v.design, dueDate: v.dueDate || '', note: v.note || '' })),
})

const REVIEW = { Submitted: 'amber', 'Under Review': 'blue', 'Changes Requested': 'red', Accepted: 'green', Rejected: 'red', Pending: 'amber' }
const title = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '')
const Row = ({ k, children }) => <div className="drawer-row"><span className="dr-k">{k}</span><span className="dr-v" style={{ overflowWrap: 'anywhere' }}>{children}</span></div>

function Review({ name, d, action }) {
  return (
    <Block title={name}>
      <Row k="Status">{d.status ? <Tag text={title(d.status)} kind={REVIEW[title(d.status)]} /> : 'Not sent yet'}</Row>
      {d.ref && <Row k="Handover">{d.ref}</Row>}
      {d.by && <Row k="Reviewed by">{d.by}{d.at ? `, ${dmyt(d.at)}` : ''}</Row>}
      {d.reason && <Row k="Reason">{d.reason}</Row>}
      {action}
    </Block>
  )
}

export default function OrderDepartments({ o }) {
  const { data: d, loading, error } = useApi(path(o, 'departments'))
  if (!d) return <p className="mut" style={{ marginTop: 14 }}>{loading ? 'Loading…' : error}</p>
  const g = d.design, days = [...new Set(d.updates.map((u) => u.date))]
  const again = d.unsent.handover && <button data-edit type="button" className="btn sm pri" style={{ marginTop: 10 }} onClick={() => sendHandover(o)}>Send handover</button>
  return (
    <>
      {d.signIn && !viewOnly() && <div style={{ marginTop: 14 }}><HandoverSignIn /></div>}
      <Review name="Execution" d={d.execution} action={again} />
      <Review name="Procurement" d={d.procurement} />
      <Block title="Design">
        <Row k="Status">{g.ref || g.status ? <Tag text={g.status === 'Removed' ? 'Deleted by Design' : g.status} kind={D_STATUS.find(([s]) => s === g.status)?.[1] || 'gray'} /> : g.wanted ? 'Not sent yet' : 'No 2D or 3D design in the scope'}</Row>
        {g.ref && <Row k="Design request">{g.ref}</Row>}
        {g.ref && <Row k="Designer">{g.designer || 'Not assigned yet'}</Row>}
        {g.by && <Row k="Approved by">{g.by}</Row>}
        {g.reason && <Row k="Reason">{g.reason}</Row>}
        {g.files.map((f) => <FileLine key={f.id} f={f} />)}
        {!g.ref && <button data-edit type="button" className={`btn sm ${g.wanted ? 'pri' : ''}`} style={{ marginTop: 10 }} onClick={() => sendToDesign(o)}>Send to Design</button>}
      </Block>
      {d.site && (
        <Block title="Site progress">
          {d.site.status && <Row k="Project status">{d.site.status}</Row>}
          {d.site.percent != null && <Row k="Progress"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 120 }}><Bar pct={d.site.percent} /> {d.site.percent}%</span></Row>}
          {d.site.total > 0 && <Row k="Tasks done">{d.site.done} of {d.site.total}</Row>}
          {d.site.date && <Row k="Last update">{dmy(d.site.date)}</Row>}
        </Block>
      )}
      {d.tasks.length > 0 && <Block title="Execution tasks">{d.tasks.map((t, i) => <Row key={i} k={<>{t.title}<br /><span className="cell-sub">{[t.who, t.due && `due ${dmy(t.due)}`].filter(Boolean).join(' · ')}</span></>}><Tag text={t.status} kind={t.status === 'Done' ? 'green' : 'amber'} /></Row>)}</Block>}
      {days.map((day) => <Block key={day} title={`Site update ${dmy(day)}`}>{d.updates.filter((u) => u.date === day).map((u, i) => <Row key={i} k={u.by || 'Execution'}>{[u.text || 'No written details', u.percent != null && `${u.percent}%`, u.next && `Next: ${u.next}`].filter(Boolean).join(' · ')}</Row>)}</Block>)}
      {d.activity.length > 0 && <Block title="Handover history"><Log items={[...d.activity].reverse().map((a) => ({ title: a.title, by: [a.by, a.from].filter(Boolean).join(', '), at: a.at }))} /></Block>}
      {d.canComment && <Block title="Comment to Execution"><Comment path={path(o, 'comments')} label="Write to the Execution team…" /></Block>}
      {connected('handover') && !d.signIn && !d.canComment && d.execution.ref && <p className="mut" style={{ marginTop: 14 }}>Tasks, daily updates and comments open for the Sales Head who sent this handover.</p>}
    </>
  )
}
