// Turn an array of row-arrays into a downloaded CSV file. Used to make every
// "Export / PDF / Excel / Download" button produce a real file instead of a toast.
import { toast } from './toast.jsx'

function cell(v) {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// headers: string[]; rows: (string|number)[][]
export function exportCsv(filename, headers, rows) {
  try {
    const lines = [headers, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
    const blob = new Blob(['\uFEFF' + lines], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    toast(`${a.download} downloaded`)
  } catch (e) {
    toast('Export failed', 'info')
  }
}
