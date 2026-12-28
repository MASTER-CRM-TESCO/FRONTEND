// Upload, open and download files kept by the backend (/api/files). A stored file is
// referred to by { id, name, size, type } on the record it belongs to; one of another
// portal also has the `path` or `url` it is read from.
import { api } from './api.js'
import { toast } from './toast.jsx'

export const MAX_MB = 100

// The original HRMS keeps announcement files inside the announcement, so they are read here and
// sent when it is saved.
const HRMS_MB = 5
async function readFile(file) {
  if (file.size > HRMS_MB * 1048576) throw new Error(`The file is larger than ${HRMS_MB} MB.`)
  if (!file.size) throw new Error('The file is empty.')
  const url = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('The file could not be read.')); r.readAsDataURL(file) })
  return { id: `new-${Date.now()}-${file.name}`, name: file.name, size: file.size, type: file.type || 'application/octet-stream', data: url.slice(url.indexOf(',') + 1) }
}

export async function uploadFile(moduleId, file) {
  if (moduleId === 'hrms') return readFile(file)
  if (file.size > MAX_MB * 1048576) throw new Error(`The file is larger than ${MAX_MB} MB.`)
  const q = new URLSearchParams({ module: moduleId, name: file.name, type: file.type || 'application/octet-stream' })
  return (await api.send(`/files?${q}`, file)).data
}

// An original portal may hold only the name of an old file.
const missing = (ref) => /^name-/.test(ref.id || '') && 'The original portal holds only the name of this file, not the file itself.'
const blobOf = (ref) => (missing(ref) ? Promise.reject(new Error(missing(ref))) : ref.data ? fetch(`data:${ref.type};base64,${ref.data}`).then((r) => r.blob()) : api.blob(ref.path || `/files/${ref.id}`))
// Some files are links to where the original portal keeps them.
const isLink = (ref) => /^https?:\/\//.test(ref.url || '')
const openLink = (ref) => window.open(ref.url, '_blank', 'noopener')

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export async function downloadFile(ref) {
  if (isLink(ref)) { openLink(ref); return }
  try { saveBlob(await blobOf(ref), ref.name || 'file') } catch (e) { toast(e.message, 'error') }
}

// Show a PDF, image or text file in a new tab; other types download.
export async function openFile(ref) {
  if (isLink(ref)) { openLink(ref); return }
  const tab = window.open('', '_blank') // opened now, while the click still allows it
  try {
    const blob = await blobOf(ref)
    if (/^(application\/pdf|image\/(png|jpe?g|gif|webp|bmp)|text\/plain)(;|$)/i.test(blob.type) && tab) {
      const url = URL.createObjectURL(blob)
      tab.location = url
      setTimeout(() => URL.revokeObjectURL(url), 120000)
    } else { tab?.close(); saveBlob(blob, ref.name || 'file') }
  } catch (e) { tab?.close(); toast(e.message, 'error') }
}

// Object URL for showing a stored image inside the page. The caller revokes it.
export async function fileUrl(ref) { return isLink(ref) ? ref.url : URL.createObjectURL(await blobOf(ref)) }

// Ask for a file, upload it and return its reference, or null when nothing was chosen.
export function pickAndUpload(moduleId, { accept = '', capture } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = accept; input.style.display = 'none'
    if (capture) input.capture = capture
    const done = (v) => { input.remove(); resolve(v) }
    input.oncancel = () => done(null)
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return done(null)
      if (accept === '.pdf' && !/\.pdf$/i.test(file.name)) { toast('Choose a PDF file.', 'error'); return done(null) }
      toast(`Uploading ${file.name}…`, 'info')
      try { done(await uploadFile(moduleId, file)) } catch (e) { toast(e.message, 'error'); done(null) }
    }
    document.body.appendChild(input)
    input.click()
  })
}

// Open a clean printable page (Print / Save as PDF). `body` is HTML built with esc().
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export function printPage(title, body) {
  const w = window.open('', '_blank')
  if (!w) { toast('Allow pop-ups for this site to print.', 'error'); return }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  body{font:13px/1.5 Arial,Helvetica,sans-serif;color:#111;margin:32px;max-width:820px}
  h1{font-size:20px;margin:0}h2{font-size:14px;margin:22px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px}
  .co{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:16px}
  .r{text-align:right}.mut{color:#555}
  table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #bbb;padding:7px 9px;text-align:left;vertical-align:top}th{background:#f2f2f2}
  .kv{display:grid;grid-template-columns:1fr 1fr;gap:4px 28px}.kv div{display:flex;justify-content:space-between;border-bottom:1px dotted #ccc;padding:3px 0}
  @media print{body{margin:0}}</style></head><body>
  <div class="co"><div><h1>Tesco Structures</h1></div><div class="r"><b>${esc(title)}</b></div></div>${body}
  <script>window.onload=function(){window.print()}</scr` + `ipt></body></html>`)
  w.document.close()
}
export const kv = (pairs) => `<div class="kv">${pairs.map(([k, v]) => `<div><span class="mut">${esc(k)}</span><b>${esc(v || '-')}</b></div>`).join('')}</div>`
export const tableHtml = (cols, rows) => `<table><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`
