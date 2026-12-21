# Tesco Master CRM — Frontend

Unified frontend that brings all six Tesco Structures portals into one enterprise command centre:
**Sales · Design · Execution · HRMS · ERM · Procurement**.

Built with **React + Vite**. Light/dark themes, responsive (desktop / tablet / mobile), and a
per-module navigation that mirrors the real portals' sections.

## Run it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5173).

## Build for production

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build
```

## Structure

```
src/
  main.jsx                 app entry (React + Router)
  App.jsx                  routes (home + 6 modules + sections)
  index.css                design system (tokens, light/dark, components, responsive)
  data.js                  module registry + sections + dashboard data
  components/Layout.jsx    shell: app-rail, module sidebar, topbar, theme toggle
  lib/icons.jsx            icon set + Tesco logo
  lib/charts.jsx           theme-aware SVG charts (line/bar/donut/hbars)
  lib/ui.jsx               UI pieces (metric cards, financial cards, panels, tables, feed)
  pages/Home.jsx           master dashboard (cross-module)
  pages/ModuleDashboard.jsx per-module dashboard (KPIs, charts, tables)
  pages/Section.jsx        section pages (phased — tables/forms/reports next)
```

## Build phases

- **Phase 1 (done):** app shell + routing + design system + master dashboard + all 6 module dashboards.
- **Phase 2+ (next):** each module's internal pages — lists/tables, forms, reports, settings —
  matching the real portals (e.g. HRMS Employees, Procurement Purchase Orders, Sales Lead Management).

## Modules & sections

Sections per module mirror the live portals:
- **Sales:** Dashboard · Lead Management · Sales Pipeline · Appointments · Quotations · Order Confirmation · Payment Collection · Notifications · Settings
- **Design:** Dashboard · Assigned Tasks · Head Feedback · File Manager · Notifications
- **Execution:** Dashboard · Projects / Sites · Daily Updates · Material Requests · Work Schedule · Handovers · Daily Reports · Team & Logins · Design Requests
- **HRMS:** Dashboard · Employees · Payroll · Allowance · Attendance · Reports · Live Tracking · Daily Routes · Announcements · Complaint Register · Assets · Settings
- **ERM:** Dashboard · Attendance · Leave · Allowance · Payslip · Notifications · Raise Complaint · Manager Access · Profile
- **Procurement:** Dashboard · Vendors · Fabricators · Projects · Purchase Orders · Material Requests · Sales Handovers · Delivery Challan · Payment Progress
