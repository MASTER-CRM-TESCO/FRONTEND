// Execution forms. Fields and options follow the original Execution portal.
const designRequest = {
  title: 'New Design Request', sub: 'Raise a design requirement to the Design Team', submitLabel: 'Submit to Design Team',
  module: 'execution', path: '/execution/design-requests', back: '/execution/design-requests',
  sources: { projects: '/execution/projects' },
  groups: [{ title: 'Design request', icon: 'ruler', fields: [
    { k: 'projectName', label: 'Project Name', required: true }, { k: 'clientName', label: 'Client / Customer' },
    { k: 'projectType', label: 'Project Type', type: 'select', options: ['PEB', 'Tensile', 'Warehouse', 'Cold Storage', 'Other'] }, { k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'] },
    { k: 'designType', label: 'Design Requirement', type: 'textarea', required: true, wide: true, placeholder: 'What has to be designed' }, { k: 'notes', label: 'Additional Details', type: 'textarea', wide: true },
    { k: 'dueDate', label: 'Due Date', type: 'date' }, { k: 'handoverRef', label: 'Handover / Project Ref', type: 'picker', options: (v, ctx) => ctx.projects.map((p) => [p.handoverRef || p.id, `${p.handoverRef || p.id} · ${p.projectName}`]), placeholder: 'Optional' },
    { k: 'attachments', label: 'Reference files', type: 'files', wide: true },
  ] }],
  init: (ctx) => {
    const p = ctx.projects.find((x) => x.id === ctx.params.get('project'))
    return { priority: 'Medium', projectType: 'PEB', ...(p ? { projectName: p.projectName, clientName: p.clientName, handoverRef: p.handoverRef || p.id } : {}) }
  },
  onChange: (k, v, vals, ctx) => {
    const p = k === 'handoverRef' && ctx.projects.find((x) => (x.handoverRef || x.id) === v)
    return p ? { projectName: vals.projectName || p.projectName, clientName: vals.clientName || p.clientName } : null
  },
  saved: (r) => `Request ${r.id} sent to the Design Team`,
}
export default { 'new-design-request': designRequest }
