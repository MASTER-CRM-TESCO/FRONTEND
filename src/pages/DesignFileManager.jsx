// Every file the design team has handed in.
import { useState } from 'react'
import { roleLabel } from '../lib/auth.js'
import { personIn } from '../lib/department.js'
import Icon from '../lib/icons.jsx'
import { Table } from '../lib/ui.jsx'
import { exportCsv } from '../lib/exportCsv.js'
import { useApi } from '../live/useLive.js'
import { openFile, downloadFile } from '../lib/files.js'
import { dmyt, toISO } from '../lib/format.js'
import { ListState } from '../components/ListPage.jsx'
import TaskDates, { useTaskDates } from '../components/TaskDates.jsx'
import { fileKind, fileInfo } from '../lists/design.jsx'

export default function DesignFileManager() {
  const [q, setQ] = useState('')
  const dates = useTaskDates()
  const { data, loading, error, reload } = useApi('/design/submittals')
  const files = (data || []).filter((s) => dates.inRange(toISO(s.createdAt)) && [s.file?.name, s.projectName, s.requestId, s.submittedBy].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const manifest = () => exportCsv('design-submittal-manifest', ['File Name', 'Project', 'Type', 'Version', 'Submitted By', 'Date', 'Status'], files.map((s) => [s.file?.name, s.projectName, fileKind(s.file), s.version, s.submittedBy, dmyt(s.createdAt), s.status]))
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title">File Manager &amp; Submittal History</div>
          <div className="page-sub">Tesco Structures Design Workspace · Logged in as <b>{personIn('design')?.name} · {roleLabel(personIn('design'))}</b></div>
        </div>
      </div>
      <TaskDates dates={dates} />
      <div className="panel">
        <div className="panel-head">
          <div><div className="panel-title">Team File Manager &amp; Submittal Archives</div><div className="page-sub">All uploaded CAD drawings, PDF packages and 3D submittals</div></div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="tb-search" style={{ maxWidth: 240 }}><Icon name="search" size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files…" /></div>
            <button className="btn" disabled={!files.length} onClick={manifest}><Icon name="download" size={14} /> Export Manifest</button>
          </div>
        </div>
        {files.length ? <Table cols={['File Name', 'Project', 'Type / Size', 'Version', 'Submitted By', 'Date', 'Download']} rows={files.map((s) => [
          <button key="o" className="link" style={{ textAlign: 'left', overflowWrap: 'anywhere' }} onClick={() => openFile(s.file)}>{s.file?.name}</button>, s.projectName || '—', fileInfo(s.file), s.version, s.submittedBy, dmyt(s.createdAt),
          <button key="d" className="btn sm" onClick={() => downloadFile(s.file)}><Icon name="download" size={13} /> Download</button>])} />
          : <ListState loading={loading} error={error} onRetry={reload} text={data?.length ? 'No files match your search or dates.' : 'Nothing has been submitted yet.'} />}
      </div>
    </>
  )
}
