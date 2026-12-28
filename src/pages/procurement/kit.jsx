// Shared parts of the Procurement pages: the page frame, tables, drawers and form fields.
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import '../../styles/procurement.css'
import Icon from '../../lib/icons.jsx'
import { rolesIn } from '../../lib/department.js'
import { Picker, FileInput } from '../../lib/fields.jsx'
import { ListState } from '../../components/ListPage.jsx'
import { refreshLive } from '../../live/useLive.js'
import { toast } from '../../lib/toast.jsx'
import { viewOnly } from '../../lib/viewing.js'
import { num, inr } from '../../lib/format.js'

export const UNITS = ['MT', 'Kg', 'Nos', 'Sq.ft', 'Sq.m', 'Rft', 'Mtr', 'Ltr', 'Bag', 'Set', 'Lot']
export const TERMS = ['Advance', '7 Days', '15 Days', '30 Days', '45 Days', '60 Days']
export const VENDOR_STATUS = ['Ongoing', 'Inactive', 'Blocked']
export const METHODS = ['UPI', 'Cash', 'Cheque', 'Bank Transfer', 'Card', 'Other']
export const COMPANY = { name: 'TESCO STRUCTURES LLP', address: 'No.37, Ground Floor, 15th Street, Malligaipo Nagar, Ashok Nagar, Chennai - 600083', gst: '33AAXFT8541N1Z8' }

// Payments, client prices and new projects are for the Accounts Manager (and the MD).
export const isAdmin = () => rolesIn('procurement', ['Accounts Manager']).length > 0

export const money = (v) => inr(Math.round(num(v)))
export const qty = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export { amountInWords } from '../../lib/format.js'

export function Scope({ children }) { return <div className="proc-scope">{children}</div> }
export function Toolbar({ title, sub, chip, children }) {
  return <div className="toolbar"><div><h2>{title}{chip}</h2>{sub && <div className="p-sub">{sub}</div>}</div><div className="right">{children}</div></div>
}
const KIND = {
  'p-ok': ['Ongoing', 'Active', 'Approved', 'Received', 'Completed', 'Paid', 'Accepted', 'Submitted to Client'],
  'p-bad': ['Overdue', 'Rejected', 'Cancelled', 'Blocked', 'Unpaid', 'Revision', 'Revision Required'],
  'p-mute': ['Inactive', 'Closed', 'On Hold'],
}
export function Pill({ text, k }) { return <span className={`pill ${k || Object.keys(KIND).find((x) => KIND[x].includes(text)) || 'p-warn'}`}>{text}</span> }
export function Kpis({ items }) {
  return <div className="kpis">{items.map(([l, v, icon, bad]) => <div className="kpi" key={l}>{icon && <span className="kpi-ic"><Icon name={icon} size={16} /></span>}<div className="l">{l}</div><div className={'v' + (bad ? ' bad' : '')}>{v}</div></div>)}</div>
}
export function Search({ q, setQ, ph }) { return <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ph} aria-label={ph} /> }
// `edit` marks a list that changes a record: it cannot be used in an account that is only viewed.
export function Select({ value, onChange, options, label, edit }) {
  return <select disabled={edit && viewOnly()} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option> })}</select>
}
export const hit = (q, ...parts) => !q.trim() || parts.flat().filter(Boolean).join(' ').toLowerCase().includes(q.trim().toLowerCase())

const TITLE = { eye: 'View', pencil: 'Edit', trash: 'Delete', download: 'Print / PDF', wallet: 'Record payment', doc: 'Copy', truck: 'Create challan' }
// Row buttons: [[icon, handler, title]]. Falsy entries are left out.
export function Acts({ items }) {
  return <span className="iacts" onClick={(e) => e.stopPropagation()}>{items.filter((x) => x && (!viewOnly() || ['eye', 'download'].includes(x[0]))).map(([a, fn, title]) => <button key={a} type="button" title={title || TITLE[a]} aria-label={title || TITLE[a]} className={`iact ${a === 'trash' ? 'danger' : ''}`} onClick={fn}><Icon name={a} size={14} /></button>)}</span>
}
// heads: 'Name' or '#Name' for a number column. `list` is a useApi() result.
export function Table({ heads, list, empty, foot, rows, children }) {
  return (
    <div className="tbl">
      <table>
        <thead><tr>{heads.map((h, i) => <th key={i} className={h[0] === '#' ? 'num' : ''}>{h.replace(/^#/, '')}</th>)}</tr></thead>
        <tbody>{rows.length ? children : <tr><td colSpan={heads.length}><ListState loading={list.loading} error={!list.data && list.error} onRetry={list.reload} text={empty} /></td></tr>}</tbody>
        {rows.length > 0 && foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  )
}
export const Info = ({ rows }) => <div className="p-info">{rows.filter(([, v]) => v !== '' && v != null && v !== false).map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
export const Card = ({ title, right, children }) => <div className="p-card"><div className="p-card-h"><h4>{title}</h4>{right}</div>{children}</div>

export const Note = ({ children }) => <p className="p-hint" style={{ margin: 0 }}>{children}</p>

// ?open=… in the address keeps a record open after a refresh and lets notifications link to it.
export function useOpen(key = 'open') {
  const [params, setParams] = useSearchParams()
  const set = (v, more = {}) => setParams((p) => { const n = new URLSearchParams(p); Object.entries({ [key]: v, ...more }).forEach(([k, x]) => (x ? n.set(k, x) : n.delete(k))); return n })
  return [params.get(key), set, params]
}

/* ---- forms ----
   Field: { k, label, type, options, full, req, ph, list, max, help, show(vals) }
   type: text number date tel email textarea select picker projects check radio file files
         other (a list with "Other", which opens a box to type in), gst, show (read-only text) */
function Input({ f, vals, set }) {
  const v = vals[f.k], options = typeof f.options === 'function' ? f.options(vals) : f.options || []
  const on = (x) => set(f.k, x, f)
  if (f.type === 'textarea') return <textarea rows={f.rows || 3} value={v || ''} placeholder={f.ph} onChange={(e) => on(e.target.value)} />
  if (f.type === 'select') return <Select value={v ?? ''} onChange={on} label={f.label} options={options.some((o) => (Array.isArray(o) ? o[0] : o) === (v ?? '')) ? options : [[v ?? '', v || 'Select…'], ...options]} />
  if (f.type === 'other') {
    const known = options.filter((o) => o !== 'Other'), other = v === 'Other' || (!!v && !known.includes(v))
    return (
      <>
        <Select value={other ? 'Other' : v || ''} onChange={on} label={f.label} options={[['', f.ph || 'Select…'], ...known, 'Other']} />
        {other && <input value={v === 'Other' ? '' : v} placeholder={f.otherPh || `Enter ${f.label.toLowerCase()}`} aria-label={`${f.label} (other)`} onChange={(e) => on(e.target.value || 'Other')} />}
      </>
    )
  }
  if (f.type === 'gst') {
    const n = Number(v), custom = v === '' || v == null || ![0, 5, 18].includes(n)
    const pick = (x) => { if (x === 'igst') { on(18); f.setIgst(true) } else { on(x === 'custom' ? '' : Number(x)); if (x === '18') f.setIgst(false) } }
    return (
      <>
        <Select value={custom ? 'custom' : n === 18 && f.igst ? 'igst' : String(n)} onChange={pick} label={f.label} options={[['0', '0%'], ['5', '5%'], ['18', '18%'], ['custom', 'Custom'], ['igst', 'IGST - 18%']]} />
        {custom && <input type="number" min="0" step="any" value={v ?? ''} placeholder="Custom %" aria-label="Custom GST %" onChange={(e) => on(e.target.value)} />}
      </>
    )
  }
  if (f.type === 'radio') return <span className="p-check">{options.map((o) => <label key={o}><input type="radio" checked={v === o} onChange={() => on(o)} /> {o}</label>)}</span>
  if (f.type === 'show') return <input value={f.text(vals)} disabled readOnly />
  if (f.type === 'picker') return <Picker options={options} value={v} onChange={on} placeholder={f.ph} />
  if (f.type === 'file' || f.type === 'files') return <FileInput f={f} value={v} onChange={on} module="procurement" />
  if (f.type === 'check') return <span className="p-check"><input type="checkbox" checked={!!v} onChange={(e) => on(e.target.checked)} /> {f.text || f.label}</span>
  if (f.type === 'projects') return (
    <>
      <Picker options={options.filter((o) => !(v || []).includes(o[0]))} value="" onChange={(x) => on([...(v || []), x])} placeholder={f.ph || 'Add a project…'} />
      {(v || []).length > 0 && <span className="p-tags">{v.map((x) => <span key={x} className="p-tag">{x}<button type="button" title={`Remove ${x}`} onClick={() => on(v.filter((y) => y !== x))}><Icon name="x" size={12} /></button></span>)}</span>}
    </>
  )
  const id = f.list && `dl-${f.k}`
  return (
    <>
      <input type={f.type || 'text'} value={v ?? ''} placeholder={f.ph} list={id} maxLength={f.max} disabled={f.off} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} style={f.upper ? { textTransform: 'uppercase' } : undefined} onChange={(e) => on(e.target.value)} />
      {f.list && <datalist id={id}>{f.list.map((x) => <option key={x} value={x} />)}</datalist>}
    </>
  )
}
export function Fields({ fields, vals, set }) {
  return fields.filter((f) => !f.show || f.show(vals)).map((f) => {
    // A <label> would pass clicks on a list or a file name to the input inside it.
    const Tag = ['picker', 'file', 'files', 'projects', 'radio'].includes(f.type) ? 'div' : 'label'
    return f.head ? <div key={f.head} className="p-sec full">{f.head}</div>
      : <Tag key={f.k} className={`fld ${f.full ? 'full' : ''}`} data-k={f.k}><span>{f.label}{f.req ? ' *' : ''}</span><Input f={f} vals={vals} set={set} />{f.help && <small>{f.help}</small>}</Tag>
  })
}
export const missing = (fields, vals) => { const f = fields.find((x) => x.req && (!x.show || x.show(vals)) && (Array.isArray(vals[x.k]) ? !vals[x.k].length : !String(vals[x.k] ?? '').trim())); return f && `${f.label} is required.` }

// Rows of the same few fields: order items, challan lines, terms and so on.
export function Rows({ title, rows, cols, blank, onChange, add = '+ Add line', note, min = 1, empty }) {
  const put = (i, k, v, f) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v, ...(f?.fill?.(v, r) || {}) } : r)))
  return (
    <div className="p-rows full">
      <div className="p-rows-h"><span>{title}</span><button type="button" className="link" onClick={() => onChange([...rows, blank(rows)])}>{add}</button></div>
      {!rows.length && empty && <p className="p-note">{empty}</p>}
      {rows.map((r, i) => (
        <div className="p-row" key={i}>
          <div className="p-row-h"><span>#{i + 1}</span><span>{note?.(r)}</span>{rows.length > min && <button type="button" className="iact danger" title="Remove line" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Icon name="trash" size={13} /></button>}</div>
          <div className="p-row-g"><Fields fields={cols} vals={r} set={(k, v, f) => put(i, k, v, f)} /></div>
        </div>
      ))}
    </div>
  )
}

export function Drawer({ title, hint, onClose, wide, foot, children }) {
  return (
    <div className="p-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={'p-drawer' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        {hint && <p className="p-hint">{hint}</p>}
        {children}
        <div className="p-actions"><div />{foot || <button type="button" className="btn" onClick={onClose}>Close</button>}</div>
      </div>
    </div>
  )
}
// A drawer that saves. onSave(vals) may throw; its message is shown and the form stays open.
export function FormDrawer({ title, hint, fields = [], values, submitLabel = 'Save changes', done, onSave, onClose, wide, change, children }) {
  const [vals, setVals] = useState(values)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { setErr(''); setVals((s) => ({ ...s, [k]: v, ...(change?.(k, v, s) || {}) })) }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const m = missing(fields, vals)
    if (m) { setErr(m); return }
    setBusy(true); setErr('')
    try {
      const r = await onSave(vals)
      refreshLive(); if (r?.warning) toast(r.warning, 'error'); else toast(typeof done === 'function' ? done(r) : done || 'Saved'); onClose(r)
    } catch (x) { setErr(x.message || 'Could not save.'); setBusy(false) }
  }
  return (
    <div className="p-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form className={'p-drawer' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} onSubmit={submit} noValidate>
        <h3>{title}</h3>
        {hint && <p className="p-hint">{hint}</p>}
        <div className="p-grid"><Fields fields={fields} vals={vals} set={set} />{children?.(vals, set)}</div>
        {err && <div className="p-err" role="alert">{err}</div>}
        <div className="p-actions">
          <div />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={() => onClose()}>Cancel</button>
            <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
          </div>
        </div>
      </form>
    </div>
  )
}
