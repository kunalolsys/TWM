import {
  LayoutDashboard,
  Scissors,
  Wand2,
  Truck,
  RotateCcw,
  Receipt,
  BarChart3,
  Settings,
  Users,
  Cpu,
} from "lucide-react";

export const SIDEBAR_GROUPS = [
  {
    header: "OVERVIEW",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        path: "/",
        perm: "dashboard.view",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    header: "OPERATIONS",
    items: [
      {
        key: "alteration",
        label: "Alteration Management",
        icon: Wand2,
        defaultOpen: true,
        children: [
          {
            key: "alt-form",
            label: "Alteration booking form",
            path: "/alteration/new",
            perm: "alteration.manage",
          },
          {
            key: "alt-booked",
            label: "Alteration booking list",
            path: "/alteration/queues/booked",
            perm: "alteration.manage",
          },
          {
            key: "alt-altered",
            label: "Altered list",
            path: "/alteration/queues/altered",
            perm: "alteration.manage",
          },
          {
            key: "alt-delivery",
            label: "Delivery list",
            path: "/alteration/queues/delivery",
            perm: "alteration.manage",
          },
          {
            key: "alt-delivered",
            label: "Delivered list",
            path: "/alteration/queues/delivered",
            perm: "alteration.manage",
          },
        ],
      },
      {
        key: "alt-report",
        label: "Alteration report",
        path: "/reports/alterations",
        perm: "reports.view",
        icon: BarChart3,
      },
      {
        key: "tailoring",
        label: "Tailoring Management",
        icon: Scissors,
        defaultOpen: true,
        children: [
          {
            key: "t-form",
            label: "Tailoring Booking Form",
            path: "/tailoring/new",
            perm: "tailoring.manage",
          },
          {
            key: "t-booked",
            label: "Tailoring Booking List",
            path: "/tailoring/queues/booked",
            perm: "tailoring.manage",
          },
          {
            key: "t-send",
            label: "Send To Tailor",
            path: "/tailoring/queues/sent_to_tailor",
            perm: "tailoring.manage",
          },
          {
            key: "t-recv",
            label: "Received From Tailor",
            path: "/tailoring/queues/received_from_tailor",
            perm: "tailoring.manage",
          },
          {
            key: "t-trial",
            label: "Trial List",
            path: "/tailoring/queues/trial",
            perm: "tailoring.manage",
          },
          {
            key: "t-delivery",
            label: "Delivery List",
            path: "/tailoring/queues/delivery",
            perm: "tailoring.manage",
          },
          {
            key: "t-delivered",
            label: "Delivered list",
            path: "/tailoring/queues/delivered",
            perm: "tailoring.manage",
          },
        ],
      },
      {
        key: "t-report",
        label: "Tailoring Report",
        path: "/reports/tailoring",
        perm: "reports.view",
        icon: BarChart3,
      },
      {
        key: "gatepass",
        label: "Gate Pass Management",
        icon: Truck,
        children: [
          {
            key: "gp-new",
            label: "New Gate Pass",
            path: "/gate-passes/new",
            perm: "gatepass.manage",
          },
          {
            key: "gp-details",
            label: "Gate Pass Details",
            path: "/reports/gate-passes",
            perm: "gatepass.manage",
          },
          {
            key: "gp-items",
            label: "Gate Pass Item List",
            path: "/gate-passes/items",
            perm: "gatepass.manage",
          },
          {
            key: "gp-sendto-create",
            label: "Create Send To List",
            path: "/masters/terms",
            perm: "masters.manage",
          },
          {
            key: "gp-sendto-list",
            label: "Send To List",
            path: "/masters/terms",
            perm: "masters.manage",
          },
          {
            key: "gp-item-master",
            label: "Gate Pass Item master",
            path: "/masters/terms",
            perm: "masters.manage",
          },
        ],
      },
      {
        key: "gp-report",
        label: "Gate Pass Report",
        path: "/reports/gate-passes",
        perm: "reports.view",
        icon: BarChart3,
      },
      {
        key: "return",
        label: "Return Management",
        icon: RotateCcw,
        children: [
          {
            key: "ret-scan",
            label: "Scan return article form",
            path: "/returns/scan",
            perm: "returns.manage",
          },
          {
            key: "ret-list",
            label: "Return article list",
            path: "/reports/returns",
            perm: "returns.manage",
          },
        ],
      },
      {
        key: "manualbill",
        label: "Manual Bill Management",
        icon: Receipt,
        children: [
          {
            key: "mb-add",
            label: "Add Manual Bill",
            path: "/billing/new",
            perm: "billing.create",
          },
          {
            key: "mb-orders",
            label: "Manual Order List",
            path: "/reports/manual-bills",
            perm: "reports.view",
          },
          {
            key: "mb-complete",
            label: "View Complete Order List",
            path: "/reports/order-items",
            perm: "reports.view",
          },
        ],
      },
      {
        key: "mb-report",
        label: "Manual Bill Report",
        path: "/reports/manual-bills",
        perm: "reports.view",
        icon: BarChart3,
      },
      {
        key: "mi-report",
        label: "Manual Items Report",
        path: "/reports/order-items",
        perm: "reports.view",
        icon: BarChart3,
      },
      {
        key: "cmp-report",
        label: "Compare Bill Report",
        path: "/reports/compare-bills",
        perm: "reports.compare.view",
        icon: BarChart3,
      },
    ],
  },
  {
    header: "ADMINISTRATION",
    items: [
      {
        key: "settings",
        label: "Settings",
        icon: Settings,
        children: [
          {
            key: "exp-head",
            label: "Expense Head List",
            path: "/masters/expense-heads",
            perm: "masters.manage",
          },
          {
            key: "master-loc",
            label: "Master Location",
            path: "/masters/addresses",
            perm: "masters.manage",
          },
          {
            key: "add-item",
            label: "Add Item Name",
            path: "/masters/terms",
            perm: "masters.manage",
          },
          {
            key: "item-list",
            label: "Item List",
            path: "/masters/terms",
            perm: "masters.manage",
          },
        ],
      },
      {
        key: "users",
        label: "User List",
        path: "/users",
        perm: "users.manage",
        icon: Users,
      },
      {
        key: "mediator",
        label: "Query Mediator",
        path: "/system/mediator",
        perm: "reports.view",
        icon: Cpu,
      },
    ],
  },
];

export const FLAT_COMMAND_ITEMS = SIDEBAR_GROUPS.flatMap((group) =>
  group.items.flatMap((item) =>
    item.path
      ? [
          {
            key: item.key,
            label: item.label,
            path: item.path,
            perm: item.perm,
            group: group.header,
          },
        ]
      : (item.children || []).map((c) => ({
          key: c.key,
          label: `${item.label} → ${c.label}`,
          path: c.path,
          perm: c.perm,
          group: group.header,
        })),
  ),
);
