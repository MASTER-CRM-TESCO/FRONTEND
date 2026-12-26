// Dialogs any page can open. <DialogHost/> is mounted once in Layout.
//   await confirmDialog({ title, message, confirmLabel, danger })   → true / false
//   formDialog({ title, fields, values, submitLabel, onSubmit })     onSubmit(vals) may throw
//     drawer: true shows the form in a panel from the right
//   infoDialog({ title, body, foot })                                body and foot are JSX
import { useState, useEffect } from 'react'
import Icon from './icons.jsx'
import { Field, validateFields } from './fields.jsx'

let show = () => {}
export const closeDialog = () => show(null)
export const confirmDialog = (opts) => new Promise((resolve) => show({ kind: 'confirm', ...opts, resolve }))
export const formDialog = (opts) => show({ kind: 'form', key: Date.now(), ...opts })
export const infoDialog = (opts) => show({ kind: 'info', ...opts })

function Shell({ title, onClose, children, width, drawer }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  })
  return (
    <div style={{ position: 'relative', zIndex: 1200 }}>
      <div className="dlg-back" onClick={onClose} />
      <div className={'dlg' + (drawer ? ' side' : '')} role="dialog" aria-label={title} style={width ? { width } : undefined}>
        <div className="dlg-head"><h3>{title}</h3><button className="icon-btn" title="Close" onClick={onClose}><Icon name="x" size={18} /></button></div>
        {children}
      </div>
    </div>
  )
}

function FormBody({ d, close }) {
  const [vals, setVals] = useState(d.values || {})
  const [bad, setBad] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { setVals((s) => ({ ...s, [k]: v, ...(d.onChange?.(k, v, s) || {}) })); setBad((b) => ({ ...b, [k]: undefined })) }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const b = validateFields(d.fields, vals)
    setBad(b); setErr('')
    if (Object.keys(b).length) return
    setBusy(true)
    try { await d.onSubmit(vals); close() } catch (x) { setErr(x.message || 'Could not save.'); setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate>
      {d.message && <p style={{ margin: '0 0 16px', color: 'var(--mut)', fontSize: 13.5 }}>{d.message}</p>}
      <div className="dlg-grid">{d.fields.map((f) => <Field key={f.k} f={f} vals={vals} error={bad[f.k]} onChange={set} module={d.module} />)}</div>
      {err && <p role="alert" style={{ color: '#e11d48', fontSize: 13, fontWeight: 600, marginTop: 14 }}>{err}</p>}
      <div className="dlg-foot">
        <button type="button" className="btn" onClick={close}>Cancel</button>
        <button type="submit" className={'btn ' + (d.danger ? 'danger-btn' : 'pri')} disabled={busy}>{busy ? 'Saving…' : d.submitLabel || 'Save'}</button>
      </div>
    </form>
  )
}

export function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { show = setD; return () => { show = () => {} } }, [])
  if (!d) return null
  const close = (v) => { d.resolve?.(v === true); setD((cur) => (cur === d ? null : cur)) }
  if (d.kind === 'form') return <Shell title={d.title} width={d.width} drawer={d.drawer} onClose={() => close()}><FormBody key={d.key} d={d} close={() => close()} /></Shell>
  if (d.kind === 'info') return <Shell title={d.title} width={d.width} onClose={() => close()}>{d.body}<div className="dlg-foot">{d.foot}<button className="btn" onClick={() => close()}>Close</button></div></Shell>
  return (
    <Shell title={d.title} width={460} onClose={() => close(false)}>
      <p style={{ margin: 0, color: 'var(--mut)', fontSize: 14, lineHeight: 1.6 }}>{d.message}</p>
      <div className="dlg-foot">
        <button className="btn" onClick={() => close(false)}>Cancel</button>
        <button className={'btn ' + (d.danger ? 'danger-btn' : 'pri')} autoFocus onClick={() => close(true)}>{d.confirmLabel || 'Confirm'}</button>
      </div>
    </Shell>
  )
}
