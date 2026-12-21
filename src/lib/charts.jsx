// Theme-aware inline SVG charts (use CSS vars so they adapt to light/dark)

export function LineChart({ labels, series, h = 168 }) {
  const w = 600, pL = 40, pR = 12, pT = 14, pB = 28, iw = w - pL - pR, ih = h - pT - pB
  let max = 0; series.forEach(s => s.data.forEach(v => { if (v > max) max = v })); max = max * 1.15 || 10
  const X = i => pL + (labels.length < 2 ? iw / 2 : iw * i / (labels.length - 1))
  const Y = v => pT + ih - ih * v / max
  const grid = [], ylabs = []
  for (let g = 0; g <= 4; g++) {
    const y = pT + ih * g / 4
    grid.push(<line key={'g' + g} x1={pL} y1={y} x2={w - pR} y2={y} stroke="var(--line)" strokeWidth="1" />)
    ylabs.push(<text key={'y' + g} x={pL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--faint)">{Math.round(max - max * g / 4)}</text>)
  }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }}>
      {grid}{ylabs}
      {series.map((s, si) => {
        const d = s.data.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(' ')
        const area = `M${X(0)} ${pT + ih} ` + s.data.map((v, i) => 'L' + X(i) + ' ' + Y(v)).join(' ') + ` L${X(s.data.length - 1)} ${pT + ih} Z`
        return (
          <g key={si}>
            <path d={area} fill={s.color} opacity=".1" />
            <path d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {s.data.map((v, i) => <circle key={i} cx={X(i)} cy={Y(v)} r="3" fill="var(--card)" stroke={s.color} strokeWidth="2" />)}
          </g>
        )
      })}
      {labels.map((l, i) => (labels.length > 8 && i % 2) ? null :
        <text key={i} x={X(i)} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--faint)">{l}</text>)}
    </svg>
  )
}

export function BarChart({ data, color = '#43b02a', h = 168 }) {
  const w = 600, pL = 40, pR = 12, pT = 14, pB = 28, iw = w - pL - pR, ih = h - pT - pB
  let max = 0; data.forEach(d => { if (d.value > max) max = d.value }); max = max * 1.15 || 10
  const gap = iw / data.length, bw = gap * 0.56
  const grid = []
  for (let g = 0; g <= 4; g++) {
    const y = pT + ih * g / 4
    grid.push(<g key={g}><line x1={pL} y1={y} x2={w - pR} y2={y} stroke="var(--line)" /><text x={pL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--faint)">{Math.round(max - max * g / 4)}</text></g>)
  }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto' }}>
      {grid}
      {data.map((d, i) => {
        const x = pL + gap * i + (gap - bw) / 2, bh = ih * d.value / max, y = pT + ih - bh
        return <g key={i}><rect x={x} y={y} width={bw} height={bh} rx="5" fill={d.color || color} /><text x={x + bw / 2} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--faint)">{d.label}</text></g>
      })}
    </svg>
  )
}

export function Donut({ segs, center }) {
  const size = 140, r = 54, sw = 18, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r
  let tot = 0; segs.forEach(s => tot += s.value); let off = 0
  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, maxWidth: '100%', height: 'auto' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--line)" strokeWidth={sw} />
      {segs.map((s, i) => {
        const len = C * s.value / tot
        const el = <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={sw} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform={`rotate(-90 ${cx} ${cy})`} />
        off += len; return el
      })}
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--ink)" fontFamily="Plus Jakarta Sans">{center[0]}</text>
      <text x={cx} y={cy + 16} textAnchor="middle" fontSize="11" fill="var(--mut)">{center[1]}</text>
    </svg>
  )
}

export function HBars({ items }) {
  let max = 0; items.forEach(i => { if (i.value > max) max = i.value }); max = max || 1
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {items.map((i, k) => (
        <div key={k}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
            <span style={{ fontWeight: 600 }}>{i.label}</span>
            <span style={{ color: 'var(--mut)', fontWeight: 700 }}>{i.disp ?? i.value}</span>
          </div>
          <div className="lbar" style={{ height: 9, display: 'block' }}><i style={{ width: Math.round(i.value / max * 100) + '%', background: i.color, display: 'block', height: '100%', borderRadius: 6 }} /></div>
        </div>
      ))}
    </div>
  )
}

export function Legend({ items }) {
  return <div className="legend">{items.map((i, k) => <span className="lg" key={k}><i style={{ background: i.color }} />{i.label}</span>)}</div>
}
