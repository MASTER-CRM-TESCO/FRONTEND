// Adapter: backend designers → the DesignTeam.jsx designer object shape.
// The per-designer activeRows/doneRows drill-down isn't exposed by the backend
// yet, so they come back empty (same as an idle designer) — documented as a
// follow-up API. The summary counts (tasks/review/revisions/completed) are live.
export const designerRows = (d) => d.map((x) => ({
  name: x.name || '', role: x.role || '—', exp: x.exp || '', avail: (x.currentTasks || 0) > 0 ? 'Busy' : 'Available',
  active: x.currentTasks || 0, review: x.pendingReview || 0, revisions: x.revisions || 0, completed: x.completed || 0,
  activeRows: [], doneRows: [],
}))
