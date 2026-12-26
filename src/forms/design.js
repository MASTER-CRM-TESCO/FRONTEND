// Design forms. Fields and options follow the original Design CRM.
const PROJECT_TYPES = ['PEB', 'Mangalore Tile Roofing', 'Glass Roofing', 'Other']
const DESIGN_TYPES = ['2D + 3D', '2D Drawing', '3D Render', 'BOQ', '2D Layout + 3D Model', '2D Layouts + BOQ']
const FIELDS = ['requestFrom', 'clientName', 'projectName', 'projectType', 'designType', 'service', 'priority', 'requestedBy', 'leadId', 'dueDate', 'location', 'budget', 'timeline', 'attachments', 'description', 'instructions']

const request = {
  title: 'New Design Request', editTitle: 'Edit Design Request', sub: 'Raise a drawing requirement to the design team', submitLabel: 'Create Request',
  module: 'design', path: '/design/requests', back: '/design/design-requests',
  groups: [
    { title: 'Request details', icon: 'inbox', fields: [
      { k: 'requestFrom', label: 'Request From', type: 'select', options: ['Sales Team', 'Project Team'], placeholder: 'Select…', wide: true, required: true },
      { k: 'clientName', label: 'Customer Name', required: true }, { k: 'projectName', label: 'Project Name', required: true },
      { k: 'projectType', label: 'Project Type', type: 'select', options: PROJECT_TYPES }, { k: 'designType', label: 'Design Type', type: 'select', options: DESIGN_TYPES },
      { k: 'service', label: 'Service / Scope' }, { k: 'priority', label: 'Priority', type: 'select', options: ['Urgent', 'High', 'Medium', 'Normal', 'Low'] },
      { k: 'requestedBy', label: 'Requested By', placeholder: 'Name (Role)' }, { k: 'leadId', label: 'Lead ID', placeholder: 'LD-1001' },
      { k: 'dueDate', label: 'Due Date', type: 'date' }, { k: 'location', label: 'Location' },
      { k: 'budget', label: 'Budget', placeholder: '₹48,000' }, { k: 'timeline', label: 'Timeline', placeholder: '3 Weeks' },
      { k: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe the design requirement', wide: true },
      { k: 'instructions', label: 'Instructions', type: 'textarea', placeholder: 'Special instructions for the designer', wide: true },
    ] },
    { title: 'Attachments / Documents', icon: 'folder', fields: [{ k: 'attachments', label: 'Attachments', type: 'files', wide: true, accept: '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.dwg,.dxf,.zip', help: 'PDF, Word, Excel, JPG, PNG, DWG and more. Saved with the request and shared with the assigned team member.' }] },
  ],
  init: () => ({ projectType: 'PEB', designType: '2D + 3D', priority: 'Medium' }),
  fromRec: (r) => ({ ...Object.fromEntries(FIELDS.map((k) => [k, r[k]])), description: r.description || r.notes }),
  toBody: (v) => ({ ...Object.fromEntries(FIELDS.map((k) => [k, v[k] ?? (k === 'attachments' ? [] : '')])), notes: '' }), // older notes move to the description
  saved: (r, ctx) => (ctx.rec ? `Request ${r.id} updated` : `Request ${r.id} created`),
}

export const DESIGN_CATS = ['2D Requirements', '3D Briefs', 'BOQ Files', 'Site References']
export const AVAILABILITY = ['Full-time', 'Part-time']
const designer = {
  title: 'Add Team Member', sub: 'Add a designer to the design team', submitLabel: 'Add Designer', path: '/design/designers', back: '/design/design-team',
  groups: [{ title: 'Designer details', icon: 'people', fields: [
    { k: 'name', label: 'Full Name', required: true, wide: true }, { k: 'role', label: 'Role / Title', placeholder: 'PEB Specialist', wide: true },
    { k: 'exp', label: 'Experience', placeholder: '5 Years' }, { k: 'availability', label: 'Availability', type: 'select', options: AVAILABILITY },
  ] }],
  init: () => ({ availability: 'Full-time' }), saved: (r) => `${r.name} added to the design team. To let them log in, create an account in Team Accounts.`,
}

const document_ = {
  title: 'Upload Document', sub: 'Add a drawing, spec or reference to the repository', submitLabel: 'Upload', module: 'design', path: '/design/documents', back: '/design/documents',
  groups: [{ title: 'Document', icon: 'doc', fields: [
    { k: 'file', label: 'File', type: 'file', required: true, wide: true },
    { k: 'category', label: 'Category', type: 'select', required: true, options: DESIGN_CATS },
    { k: 'version', label: 'Version' }, { k: 'projectName', label: 'Project', wide: true },
  ] }],
  init: () => ({ category: '2D Requirements', version: 'V1' }), toBody: (v) => ({ ...v, name: v.file.name }), saved: (r) => `${r.name} uploaded`,
}

export default { 'new-request': request, 'add-designer': designer, 'upload-document': document_ }
