import { useState, useEffect } from 'react'
import Icon from './icons.jsx'

let seq = 0
const subs = new Set()
let items = []
function emit() { subs.forEach(f => f(items)) }

export function toast(message, type = 'success') {
  const id = ++seq
  items = [...items, { id, message, type }]
  emit()
  setTimeout(() => { items = items.filter(t => t.id !== id); emit() }, Math.max(3200, message.length * 65)) // long messages need more time to read
}

const ICONS = { success: 'check', error: 'x', info: 'bell' }

export function Toaster() {
  const [list, setList] = useState(items)
  useEffect(() => { const f = l => setList([...l]); subs.add(f); return () => subs.delete(f) }, [])
  return (
    <div className="toaster">
      {list.map(t => (
        <div className={'toast t-' + t.type} key={t.id}>
          <span className="toast-ic"><Icon name={ICONS[t.type] || 'bell'} size={15} color="#fff" /></span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  )
}
