// Design forms. Fields and options follow the original Design CRM.
export const PROJECT_TYPES = ['PEB', 'Tensile', 'Warehouse', 'Cold Storage', 'Industrial', 'Other']
const FIELDS = ['requestFrom', 'clientName', 'projectName', 'projectType', 'designType', 'service', 'priority', 'requestedBy', 'leadId', 'dueDate', 'location', 'budget', 'timeline', 'attachments', 'notes']

const request = {
  title: 'New Design Request', editTitle: 'Edit Design Request', sub: 'Raise a drawing requirement to the design team', submitLabel: 'Create Request',
  module: 'design', path: '/design/requests', back: '/design/design-requests',
  groups: [
    { title: 'Request details', icon: 'inbox', fields: [
      { k: 'requestFrom', label: 'Request From', type: 'select', options: ['Sales Team', 'Project Team', 'Internal'], wide: true, required: true },
      { k: 'clientName', label: 'Customer Name', required: true }, { k: 'projectName', label: 'Project Name', required: true },
      { k: 'projectType', label: 'Project Type', type: 'select', options: PROJECT_TYPES }, { k: 'designType', label: 'Design Type', type: 'select', options: ['2D + 3D', '2D', '3D', 'Structural', 'BIM'] },
      { k: 'service', label: 'Service / Scope' }, { k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'] },
      { k: 'requestedBy', label: 'Requested By' }, { k: 'leadId', label: 'Lead ID' },
      { k: 'dueDate', label: 'Due Date', type: 'date' }, { k: 'location', label: 'Location' },
      { k: 'budget', label: 'Budget (₹)' }, { k: 'timeline', label: 'Timeline' },
    ] },
    { title: 'Attachments / Documents', icon: 'folder', fields: [{ k: 'attachments', label: 'Attachments', type: 'files', wide: true }, { k: 'notes', label: 'Notes', type: 'textarea', wide: true }] },
  ],
  init: () => ({ requestFrom: 'Sales Team', projectType: 'PEB', designType: '2D + 3D', priority: 'Medium' }),
  fromRec: (r) => Object.fromEntries(FIELDS.map((k) => [k, r[k]])),
  toBody: (v) => Object.fromEntries(FIELDS.map((k) => [k, v[k] ?? (k === 'attachments' ? [] : '')])),
  saved: (r, ctx) => (ctx.rec ? `Request ${r.id} updated` : `Request ${r.id} created`),
}

const designer = {
  title: 'Add Team Member', sub: 'Add a designer to the design team', submitLabel: 'Add Designer', path: '/design/designers', back: '/design/design-team',
  groups: [{ title: 'Designer details', icon: 'people', fields: [
    { k: 'name', label: 'Full Name', required: true, wide: true }, { k: 'role', label: 'Role / Title', wide: true },
    { k: 'exp', label: 'Experience', placeholder: 'e.g. 3 years' }, { k: 'availability', label: 'Availability', type: 'select', options: ['Full-time', 'Part-time', 'Contract'] },
  ] }],
  init: () => ({ availability: 'Full-time' }), saved: (r) => `${r.name} added to the design team. To let them log in, create an account in Team Accounts.`,
}

const document_ = {
  title: 'Upload Document', sub: 'Add a drawing, spec or reference to the repository', submitLabel: 'Upload', module: 'design', path: '/design/documents', back: '/design/documents',
  groups: [{ title: 'Document', icon: 'doc', fields: [
    { k: 'file', label: 'File', type: 'file', required: true, wide: true },
    { k: 'category', label: 'Category', type: 'select', required: true, options: ['2D Requirements', '3D Briefs', 'BOQ Files', 'Site References'] },
    { k: 'version', label: 'Version' }, { k: 'projectName', label: 'Project', wide: true },
  ] }],
  init: () => ({ category: '2D Requirements', version: 'v1' }), toBody: (v) => ({ ...v, name: v.file.name }), saved: (r) => `${r.name} uploaded`,
}

export default { 'new-request': request, 'add-designer': designer, 'upload-document': document_ }
