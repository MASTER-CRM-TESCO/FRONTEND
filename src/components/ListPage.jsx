// The standard table page: tiles, tabs, search, filters, paging, record drawer and export.
// Each page is described by a config from src/lists/. A config gives:
//   path, cols, row(rec, i) → cells          what to load and how to show it
//   tiles(recs, fvals), tabs [[label, test]]  figures and tabs worked out from the records
//   figures(fvals)                            path of figures the records don't hold; they are in cfg.figs
//   remind(recs)                              called with the records when they change, and every minute
//   filters [{ label, options(recs), match(rec, value) }], 'From', 'To' with dateOf(rec)
//   lookup                                    second path; its records are in cfg.look
//     a tile is [label, value, sub, colour, icon, test]; one with a test filters the table when clicked
//   hidden(rec, fvals)                        leaves records out until a filter asks for them
//   notice(recs, showTab)                     a message above the table
//   panes(rec) [[label, jsx | rows]]          tabs inside the record drawer, instead of details + extra
//   status(rec) → tag cell                    the drawer's status, when it is not the first tag of the row
//   newLabel + newTo / onNew, editTo(rec), canDelete(rec), actions(rec), extra(rec)
// A cell is text or one of: { av, sub } { two, sub } { tag, k } { bar, c } { links: [[label, fn]] }
//   { sel, opts, save } { date, save } { file, open } { upload } { acts: [[name, fn]] } { tel }
//   { stack: [cells] } { note, edit, view } { btn, run }
import { useState, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../lib/icons.jsx'
import { slug } from '../data.js'
import { Avatar, Tag, Bar, Dropdown } from '../lib/ui.jsx'
import { exportCsv } from '../lib/exportCsv.js'
import { api } from '../lib/api.js'
import { act } from '../lib/act.js'
import { confirmDialog } from '../lib/dialog.jsx'
import { toISO } from '../lib/format.js'
import { useApi } from '../live/useLive.js'
import { toast } from '../lib/toast.jsx'
import { viewOnly } from '../lib/viewing.js'

export const idOf = (r) => r.id ?? r.ref ?? r._id

export function plain(v) {
  if (v == null || v === '') return '—'
  if (typeof v !== 'object') return String(v)
  if (v.av) return v.av + (v.sub ? ` (${v.sub})` : '')
  if (v.two) return v.two + (v.sub ? ` (${v.sub})` : '')
  if (v.tag) return v.tag
  if (v.tel) return v.tel
  if (v.stack) return v.stack.map(plain).filter((x) => x && x !== '—').join(' ') || '—'
  if (v.edit) return v.note || '—'
  if ('sel' in v) return v.sel || '—'
  if (v.bar != null) return v.bar + '%'
  if ('date' in v) return v.date ? toISO(v.date).split('-').reverse().join('-') : '—'
  if (v.file) return v.file.name || String(v.file)
  if (v.upload) return 'No file uploaded'
  return ''
}
// A cell without the means to change it.
function look(v) {
  if (!v || typeof v !== 'object') return v
  if ('sel' in v) return v.sel ? { ...v, save: undefined } : ''
  if ('date' in v || v.upload) return plain(v)
  if (v.edit) return v.note ? { ...v, edit: undefined, view: v.view } : ''
  if (v.btn) return ''
  if (v.links) return { links: v.links.filter(([l, fn]) => !fn || reading(l)) }
  if (v.acts) return { acts: v.acts.filter((a) => a && READS.includes(a[0])) }
  return v
}
export const colorOf = (opts, v) => (opts.find((o) => o[0] === v) || [])[1] || 'gray'

const ACT = { view: ['eye', 'View'], edit: ['pencil', 'Edit'], download: ['download', 'Download'], delete: ['trash', 'Delete'], upload: ['upload', 'Upload'], money: ['money', 'Log payment'], bell: ['bell', 'Send reminder'], clock: ['clock', 'Follow-up'], print: ['doc', 'Print'], check: ['check', 'Approve'], history: ['clock', 'History'], timeline: ['activity', 'Timeline & Notes'], junk: ['trash', 'Move to Junk'] }

// In an account that is only viewed: what stays of a record's buttons and links.
const READS = ['view', 'download', 'print', 'timeline', 'history']
const reading = (label) => /^(view|open|print|download|project$|full site history)/i.test(label)

export function Cell({ v: given }) {
  const [busy, setBusy] = useState(false)
  const v = viewOnly() ? look(given) : given
  const stop = (e) => e.stopPropagation()
  if (v == null || v === '') return <span className="mut">—</span>
  if (typeof v !== 'object') return String(v)
  if (v.av) return <Avatar name={v.av} sub={v.sub} />
  if (v.two) return <span className="u-txt"><span className="u-nm">{v.two}</span><span className="cell-sub">{v.sub}</span></span>
  if (v.tag) return <Tag text={v.tag} kind={v.k} />
  if (v.bar != null) return <Bar pct={v.bar} color={v.c} />
  if (v.tel) return <a className="link" href={`tel:${v.tel.replace(/[^\d+]/g, '')}`} onClick={stop}>{v.tel}</a>
  if (v.stack) return <span className="cell-stack">{v.stack.filter(Boolean).map((x, i) => <Cell key={i} v={x} />)}</span>
  if (v.btn) return <button type="button" className={`btn sm ${v.kind || ''}`} title={v.title} onClick={(e) => { stop(e); v.run() }}>{v.btn}</button>
  if (v.edit || v.view) return v.note
    ? <span className="cell-stack" onClick={stop}><span className="cell-note" title={v.note}>{v.note}</span><span>{v.edit && <><button type="button" className="link" onClick={v.edit}>Edit</button> · </>}<button type="button" className="link" onClick={v.view}>View More</button></span></span>
    : <button type="button" className="btn sm" title="Add remarks" onClick={(e) => { stop(e); v.edit() }}><Icon name="pencil" size={12} /> Add</button>
  if (v.links) return <span onClick={stop}>{v.links.map(([l, fn], i) => <span key={l}>{i > 0 && ' · '}{fn ? <button type="button" className="link" onClick={fn}>{l}</button> : <span className="mut">{l}</span>}</span>)}</span>
  if ('sel' in v) {
    if (!v.save) return <Tag text={v.sel} kind={colorOf(v.opts, v.sel)} />
    const opts = v.opts.some((o) => o[0] === v.sel) ? v.opts : [[v.sel, 'gray'], ...v.opts]
    return (
      <select className={`tag-sel t-${colorOf(opts, v.sel)}`} value={v.sel} disabled={busy} onClick={stop} onMouseDown={stop}
        onChange={async (e) => { stop(e); setBusy(true); await v.save(e.target.value); setBusy(false) }}>
        {opts.map(([o]) => <option key={o} value={o}>{o || '—'}</option>)}
      </select>
    )
  }
  if ('date' in v) return (
    <span className="date-cell" onClick={stop}>
      <Icon name="cal" size={13} />
      <input type="date" className="date-cell-inp" value={toISO(v.date)} onMouseDown={stop} onClick={(e) => { stop(e); e.currentTarget.showPicker?.() }}
        onChange={(e) => { stop(e); if (e.target.value) v.save(e.target.value) }} />
    </span>
  )
  if (v.file) return <span className="file-cell" title={v.file.name} onClick={(e) => { stop(e); v.open() }}><Icon name="doc" size={14} /><span className="file-cell-nm">{v.file.name}</span></span>
  if (v.upload) return <button className="btn sm" onClick={(e) => { stop(e); v.upload() }}><Icon name="upload" size={13} /> Upload</button>
  if (v.acts) return (
    <span className="act-icons" onClick={stop}>
      {v.acts.filter(Boolean).map(([a, fn, title]) => (
        <button key={a} className={'act-ic' + (a === 'delete' || a === 'junk' ? ' danger' : '')} title={title || ACT[a][1]} onClick={fn}><Icon name={ACT[a][0]} size={15} /></button>
      ))}
    </span>
  )
  return ''
}

/* colour + icon for a tile, by its label */
const TILE_PAL = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#7c3aed', '#0ea5a5', '#64748b']
const CKEY = { indigo: '#4f46e5', blue: '#2563eb', green: '#16a34a', amber: '#f59e0b', red: '#ef4444', cyan: '#0ea5a5', violet: '#7c3aed', slate: '#64748b' }
function tileStyle(label, i) {
  const l = (label || '').toLowerCase()
  if (/unassigned/.test(l)) return { c: '#f59e0b', icon: 'userx' }
  if (/overdue/.test(l)) return { c: '#ef4444', icon: 'xcircle' }
  if (/follow-?up|due|pending|awaiting|to approve/.test(l)) return { c: '#f59e0b', icon: 'clock' }
  if (/\bnew\b/.test(l)) return { c: '#2563eb', icon: 'sparkles' }
  if (/hot/.test(l)) return { c: '#ef4444', icon: 'flame' }
  if (/warm/.test(l)) return { c: '#f59e0b', icon: 'thermo' }
  if (/cold/.test(l)) return { c: '#0ea5a5', icon: 'snow' }
  if (/rejected|blocked|lost/.test(l)) return { c: '#ef4444', icon: 'xcircle' }
  if (/approved|completed|active|received|paid|collected|present|on track|accepted|preferred/.test(l)) return { c: '#16a34a', icon: 'checkcircle' }
  if (/quotation|prepared|requested/.test(l)) return { c: '#7c3aed', icon: 'doc' }
  if (/payment|outstanding|dues|budget|value|order/.test(l)) return { c: '#16a34a', icon: 'wallet' }
  if (/vendor|manager|team|members|logins|staff|users/.test(l)) return { c: '#2563eb', icon: 'people' }
  if (/total|projects|po|assets|laptop|sim|id card/.test(l)) return { c: '#64748b', icon: 'grid' }
  return { c: TILE_PAL[i % TILE_PAL.length], icon: 'grid' }
}
export function Tiles({ items, on, onPick }) {
  return (
    <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${items.length > 6 ? 6 : items.length}, 1fr)`, marginBottom: 18 }}>
      {items.map(([l, v, sub, ck, ic, test], i) => {
        const base = tileStyle(l, i)
        const c = (ck && CKEY[ck]) || base.c
        return (
          <div className={'statc' + (test ? ' pick' : '')} key={l} style={{ background: c + '12', borderColor: on === l ? c : c + '24' }}
            {...(test ? { role: 'button', tabIndex: 0, 'aria-pressed': on === l, title: on === l ? 'Show all' : `Show ${l}`, onClick: () => onPick(l), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(l) } } } : {})}>
            <div className="statc-top"><span className="statc-l">{l}</span><span className="statc-i" style={{ color: c }}><Icon name={ic || base.icon} size={18} color={c} /></span></div>
            <div className="statc-v">{v}</div>
            {sub && <div className="statc-s">{sub}</div>}
          </div>
        )
      })}
    </div>
  )
}

export function PageHead({ title, sub, newLabel, onNew, onExport }) {
  return (
    <div className="page-head">
      <div>
        <div className="page-title">{title}</div>
        <div className="page-sub">{sub}</div>
      </div>
      <div className="ph-actions">
        {onExport && <button className="btn" onClick={onExport}><Icon name="download" size={14} /> Export</button>}
        {newLabel && onNew && <button data-edit className="btn pri" onClick={onNew}><Icon name="plus" size={15} color="#fff" /> {newLabel}</button>}
      </div>
    </div>
  )
}

/* shown in place of rows while loading, after a failure, or when there is nothing */
export function ListState({ loading, error, onRetry, text }) {
  if (error) return <div className="empty"><Icon name="alert" size={30} /><p>{error}</p><button className="btn sm" onClick={onRetry}><Icon name="refresh" size={13} /> Try again</button></div>
  return <div className="empty"><Icon name="inbox" size={30} /><p>{loading ? 'Loading…' : text}</p></div>
}

export function RecordDrawer({ cfg, rec, cells, onClose, onEdit, onDelete }) {
  const head = cfg.name ? cfg.name(rec) : plain(cells.find((c) => c?.av) || cells.find((c) => typeof c === 'string'))
  const status = cfg.status?.(rec) || cells.find((c) => c?.tag || c?.sel)
  const actions = (cfg.actions?.(rec) || []).filter((a) => a && (!viewOnly() || reading(a.label)))
  const [pane, setPane] = useState(0)
  const panes = cfg.panes?.(rec)
  const rows = panes ? (Array.isArray(panes[pane][1]) ? panes[pane][1] : []) : cfg.details ? cfg.details(rec) : cfg.cols.map((c, i) => [c, cells[i]]).filter(([, v]) => !v?.acts && !v?.links)
  return (
    <>
      <div className="drawer-back" onClick={onClose} />
      <aside className="drawer">
        <div className="drawer-head">
          <div className="drawer-ttl">
            <div className="drawer-eyebrow">{cfg.title}</div>
            <h3>{head}</h3>
            {status && <Tag text={plain(status)} kind={status.k || colorOf(status.opts || [], status.sel)} />}
          </div>
          <button className="icon-btn" title="Close" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer-body">
          {panes && <div className="tabrow">{panes.map(([l], i) => <button key={l} className={'tab' + (i === pane ? ' on' : '')} onClick={() => setPane(i)}>{l}</button>)}</div>}
          {rows.map(([c, v], i) => <div className="drawer-row" key={i}><span className="dr-k">{c}</span><span className="dr-v">{v?.sel != null ? <Tag text={v.sel} kind={colorOf(v.opts || [], v.sel)} /> : 'date' in Object(v) ? plain(v) : <Cell v={v} />}</span></div>)}
          {panes ? !Array.isArray(panes[pane][1]) && panes[pane][1] : cfg.extra?.(rec)}
        </div>
        <div className="drawer-foot" style={{ flexWrap: 'wrap' }}>
          {actions.map((a) => <button key={a.label} className={`btn ${a.kind || ''}`} onClick={() => a.run(onClose)}>{a.label}</button>)}
          {onDelete && <button data-edit className="btn danger-btn" onClick={onDelete}><Icon name="x" size={14} /> Delete</button>}
          {onEdit && <button data-edit className="btn pri" onClick={onEdit}><Icon name="doc" size={14} color="#fff" /> Edit record</button>}
        </div>
      </aside>
    </>
  )
}

const PAGE = 8
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
export const sameText = same

export default function ListPage({ cfg: make }) {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const cfg = useMemo(() => (typeof make === 'function' ? make(nav) : make), [make, nav])
  const { data, loading, error, reload } = useApi(cfg.path)
  cfg.look = useApi(cfg.lookup || null).data || [] // names for inline "assign to" choices
  const recs = useMemo(() => (Array.isArray(data) ? (cfg.prepare ? cfg.prepare(data) : data) : []), [data, cfg])
  const [tab, setTab] = useState(0)
  const [fvals, setFvals] = useState({})
  const [tile, setTile] = useState('') // label of the clicked tile
  cfg.figs = useApi(cfg.figures?.(fvals) || null, (r) => r).data
  useEffect(() => {
    if (!cfg.remind || viewOnly()) return undefined
    cfg.remind(recs)
    const t = setInterval(() => cfg.remind(recs), 60000) // a call falls due while the page is open, too
    return () => clearInterval(t)
  }, [recs, cfg])
  const [q, setQ] = useState(params.get('q') || '')
  const [page, setPage] = useState(0)
  // The open record is kept in the address, so a search result or notification can link to it.
  const openId = params.get('open')
  const sel = openId && recs.find((r) => String(idOf(r)) === openId || String(r._id) === openId)
  const open = (r) => setParams((p) => { r ? p.set('open', idOf(r)) : p.delete('open'); return p }, { replace: true })

  const tiles = cfg.tiles?.(recs, fvals)
  const tileTest = tiles?.find((t) => t[0] === tile)?.[5]
  const rows = useMemo(() => {
    const text = q.trim().toLowerCase()
    return recs
      .filter((r) => !cfg.tabs || !tab || cfg.tabs[tab][1](r))
      .filter((r) => (tileTest ? tileTest(r) : !cfg.hidden?.(r, fvals)))
      .filter((r) => (cfg.filters || []).every((f) => {
        if (f === 'From') return !fvals.From || (cfg.dateOf(r) && cfg.dateOf(r) >= fvals.From)
        if (f === 'To') return !fvals.To || (cfg.dateOf(r) && cfg.dateOf(r) <= fvals.To)
        return !fvals[f.label] || f.match(r, fvals[f.label])
      }))
      .map((r, i) => ({ r, cells: cfg.row(r, i) }))
      .filter(({ r, cells }) => !text || (cells.map(plain).join(' ') + ' ' + idOf(r)).toLowerCase().includes(text))
  }, [recs, tab, fvals, q, cfg, tile]) // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const cur = Math.min(page, pages - 1)
  const shown = rows.slice(cur * PAGE, cur * PAGE + PAGE)
  const setF = (k, v) => { setFvals((s) => ({ ...s, [k]: v })); setPage(0) }

  async function remove(r) {
    const name = cfg.name ? cfg.name(r) : idOf(r)
    if (!(await confirmDialog({ title: 'Delete this record?', message: `${name} will be permanently deleted. This cannot be undone.`, confirmLabel: 'Delete', danger: true }))) return
    if (await act(() => api.del(`${cfg.path.split('?')[0]}/${encodeURIComponent(idOf(r))}`), 'Deleted')) open(null)
  }
  cfg.remove = remove // row icons use the same confirmation
  cfg.open = open

  const csv = () => {
    if (!rows.length) { toast('There is nothing to export.', 'info'); return }
    const skip = new Set(rows[0].cells.map((c, i) => (c?.acts || c?.links ? i : -1)))
    exportCsv(slug(cfg.title), cfg.cols.filter((_, i) => !skip.has(i)), rows.map(({ cells }) => cells.filter((_, i) => !skip.has(i)).map(plain)))
  }
  const active = tile || Object.values(fvals).some(Boolean)

  return (
    <>
      <PageHead title={cfg.title} sub={typeof cfg.sub === 'function' ? cfg.sub(recs) : cfg.sub} newLabel={cfg.newLabel}
        onNew={cfg.onNew || (cfg.newTo ? () => nav(cfg.newTo) : undefined)} onExport={csv} />
      {cfg.notice?.(recs, (i) => { setTab(i); setPage(0) })}
      {tiles && <Tiles items={tiles} on={tile} onPick={(l) => { setTile(tile === l ? '' : l); setPage(0) }} />}
      {cfg.tabs && (
        <div className="tabrow">
          {cfg.tabs.map(([l, test], i) => {
            const n = i ? recs.filter(test).length : recs.length
            return <button className={'tab' + (i === tab ? ' on' : '')} key={l} onClick={() => { setTab(i); setPage(0) }}>{l}{n ? <span className="tab-n">{n}</span> : null}</button>
          })}
        </div>
      )}
      <div className="panel">
        <div className="toolbar">
          <div className="tb-search"><Icon name="search" size={15} /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder={cfg.search || `Search ${cfg.title.toLowerCase()}…`} /></div>
          {(cfg.filters || []).map((f) => (typeof f === 'string'
            ? <label className="sd-date mini date-pick" key={f}>
                <span className="sd-date-l">{f}</span>
                <span className="sd-date-v"><Icon name="cal" size={13} />
                  <input type="date" className="sd-date-inp" value={fvals[f] || ''} onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => setF(f, e.target.value)} />
                </span>
              </label>
            : <Dropdown key={f.label} options={[f.label, ...f.options(recs)]} value={fvals[f.label] || f.label} onChange={(v) => setF(f.label, v === f.label ? '' : v)} />
          ))}
          {active && <button className="btn sm" onClick={() => { setFvals({}); setTile(''); setPage(0) }}><Icon name="x" size={13} /> Clear</button>}
        </div>
        {shown.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr>{cfg.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{shown.map(({ r, cells }) => <tr key={r._id || idOf(r)} className="row-click" onClick={() => open(r)}>{cells.map((c, j) => <td key={j}><Cell v={c} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <ListState loading={loading} error={recs.length ? '' : error} onRetry={reload} text={recs.length ? 'No records match your search or filters.' : cfg.empty || 'Nothing here yet.'} />}
        {rows.length > 0 && <Pager total={rows.length} page={cur} size={PAGE} onPage={setPage} />}
      </div>
      {sel && <RecordDrawer key={idOf(sel)} cfg={cfg} rec={sel} cells={cfg.row(sel, recs.indexOf(sel))} onClose={() => open(null)}
        onEdit={cfg.editTo?.(sel) ? () => nav(cfg.editTo(sel)) : undefined}
        onDelete={cfg.canDelete?.(sel) ? () => remove(sel) : undefined} />}
    </>
  )
}

export function Pager({ total, page, size, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size))
  const from = Math.max(0, Math.min(page - 3, pages - 7))
  return (
    <div className="pager">
      <span>Showing {page * size + 1}–{Math.min(page * size + size, total)} of {total}</span>
      <div className="pg-btns">
        <button className="pg" disabled={page === 0} onClick={() => onPage(page - 1)}>Prev</button>
        {Array.from({ length: Math.min(7, pages) }, (_, i) => from + i).map((i) => <button key={i} className={'pg' + (i === page ? ' on' : '')} onClick={() => onPage(i)}>{i + 1}</button>)}
        <button className="pg" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  )
}
