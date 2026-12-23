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
  ShieldCheck,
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
            label: "Alteration Booking Form",
            path: "/alteration/new",
            module: "alterations",
            action: "create",
          },
          {
            key: "alt-list",
            label: "Alteration List",
            path: "/alteration/queues",
            module: "alterations",
            action: "read",
          },
        ],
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
            module: "tailoring",
            action: "create",
          },
          {
            key: "t-list",
            label: "Tailoring List",
            path: "/tailoring/queues",
            module: "tailoring",
            action: "read",
          },
        ],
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
            module: "gatepass",
            action: "create",
          },
          {
            key: "gp-list",
            label: "Gate Pass List",
            path: "/gate-passes/items",
            module: "gatepass",
            action: "read",
          },
        ],
      },
      {
        key: "return",
        label: "Return Management",
        icon: RotateCcw,
        children: [
          {
            key: "ret-scan",
            label: "Scan Return Article",
            path: "/returns/scan",
            module: "returns",
            action: "create",
          },
          {
            key: "ret-list",
            label: "Return Article List",
            path: "/reports/returns",
            module: "reports",
            action: "read",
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
            module: "billing",
            action: "create",
          },
          {
            key: "mb-orders",
            label: "Manual Order List",
            path: "/reports/manual-bills",
            module: "reports",
            action: "read",
          },
          {
            key: "mb-complete",
            label: "Order Items List",
            path: "/reports/order-items",
            module: "reports",
            action: "read",
          },
        ],
      },
      {
        key: "cmp-report",
        label: "Compare Bill Report",
        path: "/reports/compare-bills",
        module: "reports",
        action: "read",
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
            module: "masters",
            action: "read",
          },
          {
            key: "master-loc",
            label: "Master Location",
            path: "/masters/addresses",
            module: "masters",
            action: "read",
          },
          {
            key: "item-list",
            label: "Items & Terms",
            path: "/masters/terms",
            module: "masters",
            action: "read",
          },
        ],
      },
      {
        key: "users",
        label: "User List",
        path: "/users",
        module: "users",
        action: "read",
        icon: Users,
      },
      {
        key: "roles",
        label: "Roles & Permissions",
        path: "/roles",
        module: "roles",
        action: "read",
        icon: ShieldCheck,
      },
      {
        key: "mediator",
        label: "Query Mediator",
        path: "/system/mediator",
        module: "roles",
        action: "read",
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
            module: item.module,
            action: item.action,
            group: group.header,
          },
        ]
      : (item.children || []).map((c) => ({
          key: c.key,
          label: `${item.label} → ${c.label}`,
          path: c.path,
          module: c.module,
          action: c.action,
          group: group.header,
        })),
  ),
);
