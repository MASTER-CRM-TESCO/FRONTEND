// A full-page form, described by a definition from src/forms/:
//   title, sub, steps + stepGroups | groups       layout; fields are described in lib/fields.jsx
//   module, path, back                            where it saves and where it returns to
//   sources { name: apiPath }                     lists the fields choose from → ctx.name
//   init(ctx) → vals, fromRec(rec, ctx) → vals    starting values (new / edit with ?id=)
//   onChange(k, v, vals, ctx) → patch             auto-fill
//   also { label, next(rec) → path }              second submit button that continues elsewhere
//   toBody(vals, ctx) → payload, check(vals, step, ctx) → message, saved(rec, ctx) → toast text
import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { PageHead, ListState } from './ListPage.jsx'
import { Field, validateFields, isShown } from '../lib/fields.jsx'
import { api } from '../lib/api.js'
import { getUser } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import { toast } from '../lib/toast.jsx'
import { refreshLive } from '../live/useLive.js'
import { dmyt, dmy, inr } from '../lib/format.js'
import { optionsOf } from '../lib/fields.jsx'

const draftKey = (def) => `mcrm-draft:${getUser()?.id}:${def.path}`

function show(f, v, vals, ctx) {
  if (f.type === 'readonly') return f.value ? f.value(vals, ctx) : v
  if (v == null || v === '' || v === false) return ''
  if (f.type === 'check') return 'Yes'
  if (f.type === 'file') return v.name
  if (f.type === 'files') return v.map((x) => x.name).join(', ')
  if (f.type === 'date') return dmy(v)
  if (f.type === 'datetime') return dmyt(v)
  if (f.type === 'amount') return f.money === false ? v : inr(v)
  if (f.type === 'password') return '••••••••'
  if (f.type === 'milestone') return v.map((m) => `${m.term} ${m.percentage}%`).join(', ')
  if (f.options) return optionsOf(f, vals, ctx).find((o) => o[0] === v)?.[1] || v
  return String(v)
}

export default function FormPage({ def }) {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const id = def.path && params.get('id')
  const [ctx, setCtx] = useState(null)
  const [vals, setVals] = useState({})
  const [failed, setFailed] = useState('')
  const [step, setStep] = useState(0)
  const [bad, setBad] = useState({})
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setFailed(''); setCtx(null)
    const names = Object.keys(def.sources || {})
    Promise.all([...names.map((n) => api.get(def.sources[n]).then((r) => r.data)), id ? api.get(`${def.path}/${encodeURIComponent(id)}`).then((r) => r.data) : null])
      .then((got) => {
        if (!alive) return
        const c = { user: personIn(def.module), params, rec: got[names.length] }
        names.forEach((n, i) => { c[n] = got[i] })
        let start = id ? def.fromRec(c.rec, c) : def.init?.(c) || {}
        if (!id && def.steps) {
          try { const d = JSON.parse(localStorage.getItem(draftKey(def))); if (d && !params.toString()) { start = { ...start, ...d }; toast('Your saved draft was restored.', 'info') } } catch { /* no draft */ }
        }
        setVals(start); setCtx(c)
      })
      .catch((e) => { if (alive) setFailed(e.message) })
    return () => { alive = false }
  }, [def, id, tick]) // eslint-disable-line react-hooks/exhaustive-deps

  const steps = def.stepGroups || [def.groups]
  const total = steps.length
  const last = step === total - 1
  const groups = steps[step]
  const fieldsOf = (i) => steps[i].flatMap((g) => g.fields || [])
  const set = (k, v) => {
    setVals((s) => ({ ...s, [k]: v, ...(def.onChange?.(k, v, s, ctx) || {}) }))
    setBad((b) => (b[k] ? { ...b, [k]: undefined } : b))
  }

  function validate(i) {
    const b = validateFields(fieldsOf(i), vals, ctx)
    const m = !Object.keys(b).length && def.check?.(vals, i, ctx)
    setBad(b); setErr(m || '')
    if (Object.keys(b).length) toast(Object.keys(b).length === 1 ? Object.values(b)[0] : 'Please correct the highlighted fields.', 'error')
    else if (m) toast(m, 'error')
    return !Object.keys(b).length && !m
  }
  async function next(_e, then) {
    if (saving) return
    if (!last) { if (validate(step)) { setStep(step + 1); setErr('') } return }
    for (let i = 0; i < total; i++) if (!validate(i)) { setStep(i); return }
    setSaving(true); setErr('')
    try {
      const body = def.toBody ? def.toBody(vals, ctx) : vals
      const r = def.submit ? await def.submit(vals, ctx) : id ? await api.edit(`${def.path}/${encodeURIComponent(id)}`, ctx.rec, body) : await api.post(def.path, body)
      try { localStorage.removeItem(draftKey(def)) } catch { /* storage off */ }
      refreshLive()
      if (r.warning) toast(r.warning, 'error'); else toast(def.saved ? def.saved(r.data, ctx) : id ? 'Changes saved' : 'Saved')
      nav((then || def.next)?.(r.data, ctx) || def.back, { replace: true })
    } catch (e) { setErr(e.message); toast(`Could not save: ${e.message}`, 'error'); setSaving(false) }
  }
  function saveDraft() {
    try { localStorage.setItem(draftKey(def), JSON.stringify(vals)); toast('Draft saved on this computer', 'info') } catch { toast('This browser does not allow saving drafts.', 'error') }
  }
  const review = useMemo(() => (def.review && last && ctx ? steps.slice(0, -1).flat().map((g) => [g.title, (g.fields || []).filter((f) => isShown(f, vals, ctx)).map((f) => [f.text && f.type === 'check' ? f.label : f.label, show(f, vals[f.k], vals, ctx)]).filter(([, v]) => v)]).filter(([, r]) => r.length) : []), [last, vals, ctx]) // eslint-disable-line react-hooks/exhaustive-deps

  const title = id ? def.editTitle || `Edit: ${def.title}` : def.title
  if (!ctx) return <><PageHead title={title} sub={def.sub} /><div className="panel"><ListState loading={!failed} error={failed} onRetry={() => setTick((t) => t + 1)} /></div></>

  return (
    <>
      <PageHead title={title} sub={def.sub} />
      {def.notice && <def.notice />}
      {def.steps && (
        <div className="steps">
          {def.steps.map((s, i) => (
            <button className={'step' + (i === step ? ' on' : '') + (i < step ? ' done' : '')} key={s} onClick={() => i <= step && setStep(i)}>
              <span className="step-n">{i < step ? <Icon name="check" size={13} color="#fff" /> : i + 1}</span>{s}
            </button>
          ))}
        </div>
      )}
      <div className="form-wrap">
        {groups.map((g) => (
          <section className="form-card" key={g.title}>
            <div className="form-sec-title"><span className="fs-ic"><Icon name={g.icon} size={15} /></span>{g.title}</div>
            {g.review && <div className="review-note" style={{ marginBottom: 14 }}><Icon name="check" size={16} color="#16a34a" /> Please review the details, then submit to {id ? 'save the changes' : 'create the record'}.</div>}
            {g.review && review.map(([t, rows]) => (
              <div key={t} style={{ marginBottom: 16 }}>
                <div className="drawer-eyebrow">{t}</div>
                {rows.map(([k, v]) => <div className="drawer-row" key={k}><span className="dr-k">{k}</span><span className="dr-v">{v}</span></div>)}
              </div>
            ))}
            {g.fields?.length > 0 && <div className="form-grid">{g.fields.map((f) => <Field key={f.k} f={f} vals={vals} ctx={ctx} error={bad[f.k]} onChange={set} module={def.module} />)}</div>}
          </section>
        ))}
        {err && <div className="review-note" role="alert" style={{ color: '#e11d48', fontWeight: 600 }}><Icon name="alert" size={16} color="#e11d48" /> {err}</div>}
        <div className="form-foot">
          <button className="btn" onClick={() => nav(def.back)}>Cancel</button>
          {def.steps && !id && <button className="btn" onClick={saveDraft}>Save Draft</button>}
          <div style={{ flex: 1 }} />
          {step > 0 && <button className="btn" onClick={() => { setStep(step - 1); setBad({}); setErr('') }}><Icon name="chev" size={14} /> Back</button>}
          {last && !id && def.also && <button className="btn" onClick={(e) => next(e, def.also.next)} disabled={saving}>{def.also.label}</button>}
          <button className="btn pri" onClick={next} disabled={saving}>
            {last ? (saving ? 'Saving…' : id ? def.updateLabel || 'Save Changes' : def.submitLabel || 'Submit') : 'Next'}{!last && <Icon name="chev" size={15} color="#fff" />}
          </button>
        </div>
      </div>
    </>
  )
}
