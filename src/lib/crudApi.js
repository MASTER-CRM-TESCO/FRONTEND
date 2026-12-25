// Backend write wiring for the generic ListPage row actions (delete / approve / reject /
// inline status edit). Keyed by `${moduleId}/${section}`. The record id is carried on each
// live row as row._id (see liveData.fetchLiveRows). When a section has no entry, the list
// falls back to its previous local-only behaviour so nothing breaks.
import { api } from './api.js'

export const CRUD_API = {
  // --- Sales ---
  'sales/lead-management':   { path: '/sales/leads',       statusField: 'status' },
  'sales/quotations':        { path: '/sales/quotations',  approveField: 'approvalStatus' },
  'sales/sales-pipeline':    { path: '/sales/pipeline',    statusField: 'stage' },
  'sales/order-confirmation':{ path: '/sales/orders' },
  'sales/payment-collection':{ path: '/sales/payments' },
  // --- Execution ---  (handovers/materials keyed by ref, projects/daily-reports by id)
  'execution/projects':        { path: '/execution/projects' },
  'execution/handovers':       { path: '/execution/handovers' },
  'execution/material-requests':{ path: '/execution/materials', decisionPath: '/execution/materials' },
  'execution/daily-reports':   { path: '/execution/daily-reports' },
  // --- Design --- (review decision: approve → 'Approved', reject → 'Revision')
  'design/design-requests':    { path: '/design/requests', statusField: 'status', decisionPath: '/design/requests', decisionSuffix: 'review', approveValue: 'Approved', rejectValue: 'Revision' },
  'design/pending-approvals':   { path: '/design/requests', decisionPath: '/design/requests', decisionSuffix: 'review', approveValue: 'Approved', rejectValue: 'Revision' },
  'design/documents':          { path: '/design/documents', idField: '_id' },
}

export const crudFor = (moduleId, section) => CRUD_API[`${moduleId}/${section}`] || null

export async function deleteRecord(moduleId, section, id) {
  const c = crudFor(moduleId, section);
  if (!c || !id) return { ok: false, error: 'not-wired' };
  try { const r = await api.del(`${c.path}/${encodeURIComponent(id)}`); return { ok: !!(r && r.success !== false) }; }
  catch (e) { return { ok: false, error: e.message || 'Delete failed' }; }
}

export async function patchRecord(moduleId, section, id, body) {
  const c = crudFor(moduleId, section);
  if (!c || !id) return { ok: false, error: 'not-wired' };
  try { const r = await api.patch(`${c.path}/${encodeURIComponent(id)}`, body); return { ok: !!(r && r.success !== false), data: r && r.data }; }
  catch (e) { return { ok: false, error: e.message || 'Update failed' }; }
}

// Approve / reject through the right mechanism for the section: a decision endpoint
// (POST {decisionPath}/:id/decision) when defined, otherwise a PATCH of the approve field.
export async function decideRecord(moduleId, section, id, decision) {
  const c = crudFor(moduleId, section);
  if (!c || !id) return { ok: false, error: 'not-wired' };
  try {
    if (c.decisionPath) {
      const suffix = c.decisionSuffix || 'decision';
      const value = decision === 'Approved' ? (c.approveValue || 'Approved') : (c.rejectValue || 'Rejected');
      const r = await api.post(`${c.decisionPath}/${encodeURIComponent(id)}/${suffix}`, { decision: value });
      return { ok: !!(r && r.success !== false), data: r && r.data };
    }
    if (c.approveField) { const r = await api.patch(`${c.path}/${encodeURIComponent(id)}`, { [c.approveField]: decision }); return { ok: !!(r && r.success !== false), data: r && r.data }; }
    return { ok: false, error: 'not-wired' };
  } catch (e) { return { ok: false, error: e.message || 'Action failed' }; }
}

// Direct-path helpers for the custom module pages (Procurement / HRMS / ERM / Design),
// which call a backend path they already know rather than a section registry entry.
export async function createAt(path, body) {
  try { const r = await api.post(path, body); return { ok: !!(r && r.success !== false), data: r && r.data }; }
  catch (e) { return { ok: false, error: e.message || 'Save failed' }; }
}
export async function deleteAt(path, id) {
  if (!id) return { ok: false, error: 'missing id' };
  try { const r = await api.del(`${path}/${encodeURIComponent(id)}`); return { ok: !!(r && r.success !== false) }; }
  catch (e) { return { ok: false, error: e.message || 'Delete failed' }; }
}
export async function postAt(path, body) {
  try { const r = await api.post(path, body); return { ok: !!(r && r.success !== false), data: r && r.data }; }
  catch (e) { return { ok: false, error: e.message || 'Action failed' }; }
}
export async function patchAt(path, id, body) {
  if (!id) return { ok: false, error: 'missing id' };
  try { const r = await api.patch(`${path}/${encodeURIComponent(id)}`, body); return { ok: !!(r && r.success !== false), data: r && r.data }; }
  catch (e) { return { ok: false, error: e.message || 'Update failed' }; }
}
