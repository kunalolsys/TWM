# HIMAIRA ERP — Enterprise SaaS Frontend (v6.0)

High-craft SaaS ERP frontend built with **React 18, Vite, Tailwind CSS 3.4, Lucide Icons, TanStack Table v8, @dnd-kit, Framer Motion, Recharts, and Sonner** — designed in the luminous **ApexERP Enterprise OS** aesthetic and wired end-to-end to the HIMAIRA ERP backend & Universal Query Mediator APIs.

## Key Capabilities
- **ApexERP Visual System:** Luminous slate/periwinkle canvas (`#F4F6FB`), pure white cards (`rounded-2xl`, 1px hairline borders, ambient micro-shadows), Plus Jakarta Sans + Inter typography, and full Dark Mode support (`[data-theme="dark"]`).
- **Animated Master-Detail Shell:** Smooth collapsible sidebar (`264px` expanded ↔ `78px` icon rail), Lucide icons on every section & route, animated sub-menu accordions, live Branch & Feasibility selector (`Live Sync`), Command Palette (`Ctrl/⌘ + K`), `+ Quick Action` menu, notifications popover, and user profile card.
- **Complete HIMAIRA Backend Integration:**
  - **Auth & RBAC:** `/auth/login`, `/auth/refresh` (automatic 401 token rotation), `/auth/me`, `/auth/logout`, permission-gated navigation & routes.
  - **Dashboard:** `/dashboard/summary` + `/reports/manual-bills` live KPIs, Revenue & Operating Volume `ComposedChart` (`Monthly` / `Quarterly` / `YTD`), 94.6% SVG efficiency ring, Quick Action gradient tiles, Recent Transactions table, and Action Center.
  - **Operations:** Manual Bill Desk (live gross/discount/advance/net calculator, HO issue toggle, Ginesys invoice), Tailoring Studio Booking, Alteration Hub Booking, Gate Pass Desk, and Rapid Barcode Return Scanner.
  - **Stage Queues & Reports:** `/reports/:type` with stage filter pills, date range (`fromDate`/`toDate`), debounced search, drag-to-reorder & pin columns persisted via `/table-prefs/:type`, authenticated CSV blob download, Compare Bill JSON/CSV importer (`/reports/compare-bills/import`), and slide-over Record Inspector Drawer with one-click stage transitions (`PATCH /tailoring/:id/stage`, `PATCH /alterations/:id/stage`).
  - **Masters, Users & Mediator Console:** Master Addresses (`/locations`), Terms & Items (`/terms`), Expense Heads (`/expense-heads`), Users & RBAC (`/users`), and Universal Query Mediator Console (`POST /query` across `mongodb`, `mysql`, `postgres`, `sql`, `rest`).

## Setup & Run
```bash
cp .env.example .env
npm install
npm run dev
```

Default seeded credentials: `superadmin` / `Admin@123`
