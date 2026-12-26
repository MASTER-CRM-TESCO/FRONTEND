// Stored photos as thumbnails. Click one to open it; "Download all" saves every photo.
import { useState, useEffect } from 'react'
import Icon from '../lib/icons.jsx'
import { fileUrl, openFile, downloadFile } from '../lib/files.js'

function Thumb({ f, onRemove }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let alive = true, made
    fileUrl(f).then((u) => { made = u; if (alive) setUrl(u); else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [f.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" title={f.name} onClick={() => openFile(f)} style={{ width: 120, height: 92, border: '1px solid var(--line)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--faint)', background: 'var(--soft)', overflow: 'hidden', padding: 0, cursor: 'pointer' }}>
        {url ? <img src={url} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="image" size={26} />}
      </button>
      {onRemove && <button type="button" className="icon-btn" title="Remove photo" onClick={onRemove} style={{ position: 'absolute', top: 4, right: 4, background: 'var(--card)', width: 24, height: 24 }}><Icon name="x" size={13} /></button>}
    </div>
  )
}

export default function Photos({ list, onRemove }) {
  if (!list?.length) return null
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>{list.map((f, i) => <Thumb key={f.id} f={f} onRemove={onRemove && (() => onRemove(i))} />)}</div>
      {!onRemove && <button className="btn sm" style={{ marginTop: 10 }} onClick={async () => { for (const f of list) await downloadFile(f) }}><Icon name="download" size={13} /> Download all ({list.length})</button>}
    </div>
  )
}
