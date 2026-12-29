// A detail that is being given to one employee belongs to another account. Shows both, and the
// Managing Director decides: give the other one something else, swap, merge, or go back.
import { useState } from 'react'
import { dmyt } from '../lib/format.js'

const LABEL = { employeeId: 'Employee ID', email: 'Email', username: 'Username' }
const low = (v) => String(v || '').trim().toLowerCase()
const isWork = (g) => g.module !== 'erm'

// conflicts: [{ fields: [{ field, label, value, theirs }], other }] as the server answered.
// body: what was about to be saved. old: the employee before (none when adding).
export default function UserConflict({ conflicts: first, body, old, me, rolesText, onBack, send, onEdit }) {
  const [conflicts, setConflicts] = useState(first)
  const [picks, setPicks] = useState({}) // { [id]: { action, values, keep } }
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const who = body.name, pickOf = (o) => picks[o.id] || { values: {} }
  const set = (o, x) => { setErr(''); setPicks((p) => ({ ...p, [o.id]: { ...pickOf(o), ...x } })) }
  const merging = conflicts.filter((c) => pickOf(c.other).action === 'merge').map((c) => c.other)

  // What is saved. A merge fills what is empty here, and adds the other's departments if wanted.
  const result = merging.reduce((b, o) => ({
    ...b, ...Object.fromEntries(['phone', 'designation', 'email', 'employeeId'].map((k) => [k, b[k] || o[k] || ''])),
    access: b.isSuperAdmin || !pickOf(o).keep ? b.access : [...b.access.filter((g) => isWork(g) || !o.access.some(isWork)), ...o.access.filter((g) => isWork(g) && !b.access.some((x) => x.module === g.module && x.role === g.role))],
  }), body)

  async function go() {
    if (busy) return
    if (conflicts.some((c) => !pickOf(c.other).action)) { setErr('Choose what to do with the other account.'); return }
    if (merging.length && !sure) { setErr(''); setSure(true); return }
    setBusy(true); setErr('')
    try {
      await send(result, conflicts.map((c) => { const p = pickOf(c.other); return { id: c.other.id, action: p.action === 'merge' ? 'merge' : 'move', fields: c.fields.map((f) => f.field), values: p.action === 'merge' ? {} : p.values } }))
    } catch (e) {
      if (e.code === 'CONFLICT') { setConflicts(e.conflicts); setPicks((p) => Object.fromEntries(Object.entries(p).filter(([id]) => e.conflicts.some((c) => c.other.id === id)))) }
      setErr(e.message); setSure(false); setBusy(false)
    }
  }

  const rows = (o) => [['Name', who, o.name, 'name'], ['Employee ID', body.employeeId, o.employeeId, 'employeeId'], ['Email', body.email, o.email, 'email'], ['Username', body.username, o.username, 'username'], ['Department & Role', rolesText(body), rolesText(o)], ['Phone', body.phone, o.phone], ['Designation', body.designation, o.designation], ['Status', body.isActive ? 'Active' : 'Inactive', o.isActive ? 'Active' : 'Inactive'], ['Last login', old?.lastLoginAt ? dmyt(old.lastLoginAt) : 'None yet', o.lastLoginAt ? dmyt(o.lastLoginAt) : 'None yet']]

  if (sure) return (
    <div className="um-conf">
      <p>{merging.map((o) => o.name).join(' and ')} and {who} become one account. This is what remains:</p>
      <div className="tbl-wrap"><table className="tbl"><tbody>
        {[['Name', result.name], ['Employee ID', result.employeeId], ['Email', result.email], ['Username', result.username], ['Department & Role', rolesText(result)], ['Phone', result.phone], ['Designation', result.designation], ['Status', result.isActive ? 'Active' : 'Inactive']].map(([l, v]) => <tr key={l}><th>{l}</th><td>{v || '—'}</td></tr>)}
      </tbody></table></div>
      <p className="um-warn">The separate account of {merging.map((o) => `${o.name}${o.employeeId ? ` (${o.employeeId})` : ''}`).join(' and ')} is removed from Master CRM and signed out. This cannot be undone with a button. Its details stay in the audit log, and the original portals are not changed.</p>
      {err && <p role="alert" className="um-err">{err}</p>}
      <div className="dlg-foot"><button className="btn" onClick={() => setSure(false)}>Back</button><button className="btn danger-btn" disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Merge into one account'}</button></div>
    </div>
  )

  return (
    <div className="um-conf">
      {conflicts.map(({ fields, other: o }) => {
        const p = pickOf(o), lose = [...new Set(fields.flatMap((f) => f.theirs))].filter((k) => LABEL[k]), hit = [...fields.map((f) => f.field), ...lose]
        const mine = (k) => (old && old[k] && low(old[k]) !== low(o[k]) && ![body.employeeId, body.email, body.username].some((v) => low(v) === low(old[k])) ? old[k] : '')
        const swap = lose.length > 0 && lose.every(mine), what = fields.map((f) => (f.value ? `${f.label} ${f.value}` : f.label)).join(' and ')
        const Choice = (action, label, text, values) => <label className={'um-opt' + (p.action === action ? ' on' : '')}><input type="radio" name={`do-${o.id}`} checked={p.action === action} onChange={() => set(o, { action, values })} /><span><b>{label}</b><small>{text}</small></span></label>
        return (
          <section key={o.id}>
            <p><b>{what}</b> {fields.length > 1 ? 'are' : 'is'} already used by <b>{o.name}</b>. Nothing has been saved yet.</p>
            <div className="tbl-wrap"><table className="tbl"><thead><tr><th /><th>{old ? 'You are editing' : 'You are adding'}</th><th>Existing account</th></tr></thead><tbody>
              {rows(o).map(([l, a, b, k]) => <tr key={l} className={k && hit.includes(k) ? 'hit' : ''}><th>{l}</th><td>{a || '—'}</td><td>{b || '—'}</td></tr>)}
            </tbody></table></div>
            <div role="radiogroup" aria-label={`What to do with ${o.name}`}>
              {swap && Choice('swap', `Swap with ${o.name}`, `${o.name} gets ${lose.map((k) => `${LABEL[k]} ${mine(k)}`).join(' and ')}.`, Object.fromEntries(lose.map((k) => [k, mine(k)])))}
              {lose.length > 0 ? Choice('move', `Give it to ${who}`, `${o.name} keeps the account and gets what you enter here.`, {})
                : fields.some((f) => f.field === 'portal') ? Choice('move', `Give the portal login to ${who}`, `${o.name} keeps the account. Their portal login is checked again when they next log in.`, {})
                  : Choice('move', 'Save both with this name', 'Records are assigned to people by name, so both will see each other’s.', {})}
              {p.action === 'move' && lose.length > 0 && <div className="dlg-grid um-new">{lose.map((k) => <div className="field" key={k}><label htmlFor={`${o.id}-${k}`}>New {LABEL[k]} of {o.name}</label><input id={`${o.id}-${k}`} value={p.values[k] || ''} placeholder="Leave empty for none" onChange={(e) => set(o, { values: { ...p.values, [k]: e.target.value } })} /></div>)}</div>}
              {old && o.id !== me && Choice('merge', 'Merge: both are the same person', `${who} stays, and the separate account of ${o.name} is removed. You see the result before it is saved.`, {})}
              {p.action === 'merge' && !body.isSuperAdmin && o.access.some((g) => isWork(g) && !body.access.some((x) => x.module === g.module && x.role === g.role)) && <label className="chk um-keep"><input type="checkbox" checked={!!p.keep} onChange={(e) => set(o, { keep: e.target.checked })} /> <span>Also keep their departments ({rolesText(o)})</span></label>}
            </div>
            <button type="button" className="um-link" onClick={() => onEdit(o)}>{old ? `Open ${o.name} instead` : `This is the same person: edit the existing account of ${o.name}`}</button>
          </section>
        )
      })}
      {err && <p role="alert" className="um-err">{err}</p>}
      <div className="dlg-foot"><button className="btn" onClick={onBack}>Back to the form</button><button className="btn pri" disabled={busy} onClick={go}>{busy ? 'Saving…' : merging.length ? 'Review merge' : 'Save Changes'}</button></div>
    </div>
  )
}
