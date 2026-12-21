export const NAV_GROUPS = [
  {
    label: "WORKFLOW",
    items: [
      { key: "overview", label: "Overview", path: "/", perm: "dashboard.view" },
      { key: "manual-bill", label: "Add Manual Bill", path: "/billing/new", perm: "billing.create" },
      { key: "tailoring-form", label: "Tailoring Booking", path: "/tailoring/new", perm: "tailoring.manage" },
      { key: "alteration-form", label: "Alteration Booking", path: "/alteration/new", perm: "alteration.manage" },
      { key: "gatepass-form", label: "New Gate Pass", path: "/gate-passes/new", perm: "gatepass.manage" },
      { key: "return-scan", label: "Scan Return Article", path: "/returns/scan", perm: "returns.manage" },
    ],
  },
  {
    label: "QUEUES",
    items: [
      { key: "t-send", label: "Tailoring: Send Queue", path: "/tailoring/queues/sent_to_tailor", perm: "tailoring.manage" },
      { key: "t-recv", label: "Tailoring: Received", path: "/tailoring/queues/received_from_tailor", perm: "tailoring.manage" },
      { key: "t-trial", label: "Tailoring: Trial", path: "/tailoring/queues/trial", perm: "tailoring.manage" },
      { key: "t-deliv", label: "Tailoring: Delivery", path: "/tailoring/queues/delivery", perm: "tailoring.manage" },
      { key: "a-alt", label: "Alteration: Altered", path: "/alteration/queues/altered", perm: "alteration.manage" },
      { key: "a-deliv", label: "Alteration: Delivered", path: "/alteration/queues/delivered", perm: "alteration.manage" },
      { key: "gp-items", label: "Gate Pass Items", path: "/gate-passes/items", perm: "gatepass.manage" },
    ],
  },
  {
    label: "REPORTS",
    items: [
      { key: "rep-bills", label: "Manual Bill Report", path: "/reports/manual-bills", perm: "reports.view" },
      { key: "rep-items", label: "Order Items Report", path: "/reports/order-items", perm: "reports.view" },
      { key: "rep-tail", label: "Tailoring Report", path: "/reports/tailoring", perm: "reports.view" },
      { key: "rep-alt", label: "Alteration Report", path: "/reports/alterations", perm: "reports.view" },
      { key: "rep-gp", label: "Gate Pass Report", path: "/reports/gate-passes", perm: "reports.view" },
      { key: "rep-ret", label: "Return Article List", path: "/reports/returns", perm: "returns.manage" },
      { key: "rep-cmp", label: "Compare Bill Report", path: "/reports/compare-bills", perm: "reports.compare.view" },
    ],
  },
  {
    label: "MASTERS & RBAC",
    items: [
      { key: "addresses", label: "Master Address List", path: "/masters/addresses", perm: "masters.manage" },
      { key: "terms", label: "Terms & Items Master", path: "/masters/terms", perm: "masters.manage" },
      { key: "heads", label: "Expense Head List", path: "/masters/expense-heads", perm: "masters.manage" },
      { key: "users", label: "User List & Add", path: "/users", perm: "users.manage" },
    ],
  },
];
