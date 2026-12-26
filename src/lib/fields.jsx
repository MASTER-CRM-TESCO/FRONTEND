// Form fields shared by full-page forms and dialogs. A field is
//   { k, label, type, options, required, wide, accept, module, min, max, help, show, suffix }
// type 'head' is a heading between fields and holds no value.
// `options` is a list of values or [value, label] pairs, or a function (vals, ctx) => list.
import { useState, useRef, useEffect } from 'react'
import Icon from './icons.jsx'
import { Dropdown } from './ui.jsx'
import { uploadFile, openFile } from './files.js'
import { toast } from './toast.jsx'
import { num, inr } from './format.js'

export const optionsOf = (f, vals, ctx) => {
  const list = (typeof f.options === 'function' ? f.options(vals, ctx) : f.options) || []
  return list.map((o) => (Array.isArray(o) ? o : [o, o]))
}
const isBlank = (v) => v == null || v === false || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length)
export const isShown = (f, vals, ctx) => !f.show || f.show(vals, ctx)

const RULES = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Enter a valid email address',
  phone: (v) => (/^[\d\s()+\-/.,]+$/.test(v) && v.replace(/\D/g, '').length >= 10) || 'Enter a phone number with at least 10 digits',
  amount: (v) => (/^[₹\d,.\s]+$/.test(String(v)) && Number.isFinite(num(v))) || 'Enter a number',
}
// Returns { [field key]: message } for every field that is not right.
export function validateFields(fields, vals, ctx) {
  const bad = {}
  for (const f of fields) {
    if (!isShown(f, vals, ctx) || f.type === 'readonly' || f.type === 'head') continue
    const v = vals[f.k]
    if (isBlank(v)) { if (f.required === true || (typeof f.required === 'function' && f.required(vals, ctx))) bad[f.k] = `${f.label} is required`; continue }
    const ok = RULES[f.type]?.(String(v)) ?? true
    if (ok !== true) bad[f.k] = ok
    else if (f.type === 'amount' && f.positive && num(v) <= 0) bad[f.k] = 'Must be more than zero'
    else if ((f.type === 'date' || f.type === 'datetime') && f.min && v < (typeof f.min === 'function' ? f.min(vals) : f.min)) bad[f.k] = f.minMessage || 'This date is too early'
    else if (f.check) { const m = f.check(v, vals, ctx); if (m) bad[f.k] = m }
  }
  return bad
}

/* searchable choice, for long lists such as leads and projects */
export function Picker({ options, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const cur = options.find((o) => o[0] === value)
  const hits = options.filter((o) => o[1].toLowerCase().includes(q.toLowerCase())).slice(0, 100)
  return (
    <div className="dd" ref={ref} style={{ width: '100%' }}>
      <input value={open ? q : cur ? cur[1] : value || ''} placeholder={placeholder || 'Search and select…'}
        onFocus={() => { setQ(''); setOpen(true) }} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); if (e.key === 'Enter') { e.preventDefault(); if (hits[0]) { onChange(hits[0][0]); setOpen(false); e.target.blur() } } }} />
      {open && (
        <div className="dd-menu" style={{ width: '100%' }}>
          {hits.map((o) => <button type="button" key={o[0]} className={'dd-i' + (o[0] === value ? ' on' : '')} onClick={() => { onChange(o[0]); setOpen(false) }} style={{ whiteSpace: 'normal' }}>{o[1]}</button>)}
          {!hits.length && <div className="dd-i" style={{ color: 'var(--mut)', cursor: 'default' }}>No matches</div>}
        </div>
      )}
    </div>
  )
}

export function FileInput({ f, value, onChange, module: moduleId }) {
  const [busy, setBusy] = useState(false)
  const many = f.type === 'files'
  const list = many ? value || [] : value ? [value] : []
  async function pick(e) {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    if (f.accept === '.pdf' && files.some((x) => !/\.pdf$/i.test(x.name))) { toast('Choose a PDF file.', 'error'); return }
    setBusy(true)
    try {
      const refs = []
      for (const file of many ? files : files.slice(0, 1)) refs.push(await uploadFile(moduleId, file))
      onChange(many ? [...list, ...refs] : refs[0])
    } catch (err) { toast(err.message, 'error') } finally { setBusy(false) }
  }
  return (
    <>
      <label className="file-ctrl" style={{ textTransform: 'none' }}>
        <span className="file-btn">Choose File</span>
        <span className="file-nm">{busy ? 'Uploading…' : many ? (list.length ? `${list.length} file${list.length > 1 ? 's' : ''}` : 'No file chosen') : value?.name || 'No file chosen'}</span>
        <input type="file" accept={f.accept || ''} multiple={many} onChange={pick} disabled={busy} style={{ display: 'none' }} />
      </label>
      {list.map((r, i) => (
        <span key={r.id || i} className="file-cell" style={{ maxWidth: '100%' }}>
          <Icon name="doc" size={14} /><span className="file-cell-nm" onClick={() => openFile(r)}>{r.name}</span>
          <span title="Remove" onClick={() => onChange(many ? list.filter((x) => x !== r) : null)}><Icon name="x" size={13} /></span>
        </span>
      ))}
    </>
  )
}

/* payment terms: name, percentage and amount, kept in step with the quoted price */
function Milestones({ value, onChange, total }) {
  const rows = value || []
  const sum = rows.reduce((s, r) => s + num(r.percentage), 0)
  const set = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const cell = { display: 'grid', gridTemplateColumns: '1fr 90px 140px 36px', gap: 10, marginBottom: 10, alignItems: 'center' }
  return (
    <div>
      {rows.map((r, i) => (
        <div key={i} style={cell}>
          <input placeholder="Term" value={r.term || ''} onChange={(e) => set(i, { term: e.target.value })} />
          <input placeholder="%" inputMode="decimal" value={r.percentage ?? ''} onChange={(e) => { const p = e.target.value.replace(/[^\d.]/g, ''); set(i, { percentage: p, value: total ? Math.round(total * num(p)) / 100 : '' }) }} />
          <input placeholder="Amount (₹)" inputMode="decimal" value={r.value ?? ''} onChange={(e) => { const a = e.target.value.replace(/[^\d.]/g, ''); set(i, { value: a, percentage: total ? +((num(a) / total) * 100).toFixed(2) : r.percentage }) }} />
          <button type="button" className="act-ic danger" title="Remove" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Icon name="trash" size={15} /></button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <button type="button" className="btn" onClick={() => onChange([...rows, { term: '', percentage: '', value: '' }])}><Icon name="plus" size={14} /> Add Milestone</button>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: Math.abs(sum - 100) < 0.01 ? '#16a34a' : '#e11d48' }}>Total {+sum.toFixed(2)}%{total ? ` of ${inr(total)}` : ''}</span>
      </div>
    </div>
  )
}

export function Field({ f, vals, ctx, error, onChange, module: moduleId }) {
  if (!isShown(f, vals, ctx)) return null
  if (f.type === 'head') return <div className="dlg-sec">{f.label}</div>
  const v = vals[f.k]
  const set = (x) => onChange(f.k, x)
  const ph = f.placeholder || f.label
  let c
  switch (f.type) {
    case 'textarea': c = <textarea rows={3} placeholder={ph} value={v || ''} onChange={(e) => set(e.target.value)} />; break
    case 'select': {
      const opts = optionsOf(f, vals, ctx)
      const label = opts.find((o) => o[0] === v)?.[1] || v || f.placeholder || `Select ${f.label.toLowerCase()}`
      c = <Dropdown className="sel full" options={opts.map((o) => o[1])} value={label} onChange={(l) => set(opts.find((o) => o[1] === l)[0])} />
      break
    }
    case 'picker': c = <Picker options={optionsOf(f, vals, ctx)} value={v} onChange={set} placeholder={f.placeholder} />; break
    // a list to choose from that also takes a new value
    case 'combo': c = <><input list={`dl-${f.k}`} placeholder={f.placeholder || 'Choose or type a new one'} value={v || ''} onChange={(e) => set(e.target.value)} /><datalist id={`dl-${f.k}`}>{optionsOf(f, vals, ctx).map(([o]) => <option key={o} value={o} />)}</datalist></>; break
    case 'chips': c = <div className="chip-row">{optionsOf(f, vals, ctx).map(([o, l]) => <button type="button" key={o} className={'chip-opt' + (v === o ? ' on' : '')} onClick={() => set(v === o && !f.required ? '' : o)}>{l}</button>)}</div>; break
    case 'toggle': c = <div className="seg">{optionsOf(f, vals, ctx).map(([o, l]) => <button type="button" key={o} className={'seg-b' + (v === o ? ' on' : '')} onClick={() => set(o)}>{l}</button>)}</div>; break
    case 'readonly': c = <input disabled value={(f.value ? f.value(vals, ctx) : v) || ''} placeholder={f.placeholder} />; if (f.suffix) c = <span className="with-suffix">{c}<i>{f.suffix}</i></span>; break
    case 'file': case 'files': c = <FileInput f={f} value={v} onChange={set} module={moduleId} />; break
    case 'milestone': c = <Milestones value={v} onChange={set} total={num(vals[f.of])} />; break
    case 'sign': c = <input className="sign-input" placeholder="Sign here…" value={v || ''} onChange={(e) => set(e.target.value)} />; break
    case 'check': return (
      <div className={'field' + (f.wide ? ' wide' : '') + (error ? ' invalid' : '')}>
        <label className="chk" style={{ textTransform: 'none', letterSpacing: 0 }}><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} /> <span>{f.text || f.label}{f.required && <span className="req">*</span>}</span></label>
        {error ? <span className="req" style={{ marginLeft: 0 }}>{error}</span> : f.help && <small style={{ color: 'var(--mut)' }}>{f.help}</small>}
      </div>
    )
    default: {
      const type = { date: 'date', datetime: 'datetime-local', time: 'time', password: 'password', email: 'email', phone: 'tel', month: 'month' }[f.type] || 'text'
      const min = typeof f.min === 'function' ? f.min(vals) : f.min
      c = <input type={type} inputMode={f.type === 'amount' ? 'decimal' : undefined} placeholder={ph} min={min} value={v ?? ''} autoComplete={type === 'password' ? 'new-password' : 'off'} disabled={f.disabled?.(vals, ctx)} onChange={(e) => set(e.target.value)} />
      if (f.suffix) c = <span className="with-suffix">{c}<i>{f.suffix}</i></span>
      if (f.now) c = <span className="with-suffix">{c}<button type="button" className="btn sm" onClick={() => set(new Date().toTimeString().slice(0, 5))}>Current Time</button></span>
    }
  }
  return (
    <div className={'field' + (f.wide ? ' wide' : '') + (error ? ' invalid' : '')}>
      <label>{f.label}{(f.required === true || (typeof f.required === 'function' && f.required(vals, ctx))) && <span className="req">*</span>}</label>
      {c}
      {error && <span className="req" style={{ marginLeft: 0 }}>{error}</span>}
      {!error && f.help && <span style={{ fontSize: 12, color: 'var(--mut)' }}>{f.help}</span>}
    </div>
  )
}
