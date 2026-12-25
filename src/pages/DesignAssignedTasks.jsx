import { useState } from 'react'
import Icon from '../lib/icons.jsx'
import { Tag } from '../lib/ui.jsx'
import { toast } from '../lib/toast.jsx'
import { pickFile } from '../lib/pickFile.js'
import { createAt } from '../lib/crudApi.js'
import { refreshLive } from '../live/useLive.js'

const uploadForTask = (t) => pickFile(async (file) => {
  const res = await createAt('/design/documents', { name: file.name, projectName: t[1], category: 'Uploads', version: 'v1', uploadedBy: 'Design Team', uploadDate: new Date().toISOString().slice(0, 10), requestId: t[0] })
  if (res.ok) { toast(`Uploaded ${file.name}`); refreshLive() } else toast(res.error || 'Upload failed', 'info')
})

const TASKS = [
  ['REQ-2026-021', 'TENSILE', 'Other', 'TENSILE (AREA-3) (3D Render)', '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-020', 'TENSILE', 'Other', 'TENSILE (AREA-2) (3D Render)', '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-015', 'TENSILE', 'Other', 'TENSILE ROOFING (3D Render)', '2026-11-17', ['In Production', 'blue']],
  ['REQ-2026-014', 'TENSILE ROOFING', 'Other', 'TENSILE (3D Render)', '2026-11-15', ['Approved', 'green']],
  ['REQ-2026-012', 'GI_TUFF', 'Other', 'GI_ROOFING (3D Render)', '2026-11-13', ['Approved', 'green']],
  ['REQ-2026-011', 'PUFF ROOFING', 'Other', 'PUFF ROOF (3D Render)', '2026-11-03', ['Approved', 'green']],
  ['REQ-2026-009', 'TENSILE CANOPY', 'Other', 'BSH (3D Render)', '2026-10-28', ['Approved', 'green']],
  ['REQ-2026-007', 'TENSILE CANOPY', 'PEB', 'GA Revision (2D + 3D)', '2026-10-22', ['Approved', 'green']],
]

export default function DesignAssignedTasks() {
  const [q, setQ] = useState('')
  const shown = TASKS.filter(t => (t[0] + ' ' + t[1] + ' ' + t[3]).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">Assigned Tasks &amp; Project Requirements</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>Yasar Arafath A · Design Engineer</b></div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><div className="panel-title">Design Requirements from Head</div><div className="page-sub">All design tasks &amp; parameters assigned by the Design Head</div></div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div className="tb-search" style={{ maxWidth: 240 }}><Icon name="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by project, ID, client…" /></div>
            <span className="fchip">Total Tasks: {shown.length}</span>
          </div>
        </div>
        <div className="panel-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
            {shown.map((t, i) => (
              <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="tag t-gray" style={{ fontSize: 12 }}>{t[0]}</span>
                  <Tag text={t[5][0]} kind={t[5][1]} />
                </div>
                <div><div style={{ fontWeight: 800, fontSize: 16 }}>{t[1]}</div><div className="page-sub">{t[2]}</div></div>
                <div style={{ background: 'var(--soft)', border: '1px solid var(--line)', borderRadius: 11, padding: '11px 13px' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: .5, textTransform: 'uppercase', color: 'var(--faint)', marginBottom: 4 }}>Required Deliverables</div>
                  <div style={{ fontWeight: 600 }}>{t[3]}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <span style={{ fontSize: 13 }}>Due: <b>{t[4]}</b></span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn sm" onClick={() => toast(`${t[0]} · ${t[3]} — due ${t[4]}`, 'info')}>View Specs</button>
                    <button className="btn pri sm" onClick={() => uploadForTask(t)}><Icon name="upload" size={13} color="#fff" /> Upload File</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
