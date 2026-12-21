export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",
  BILLING_CREATE: "billing.create",
  BILLING_READ: "billing.read",
  TAILORING_MANAGE: "tailoring.manage",
  ALTERATION_MANAGE: "alteration.manage",
  GATEPASS_MANAGE: "gatepass.manage",
  RETURNS_MANAGE: "returns.manage",
  MASTERS_MANAGE: "masters.manage",
  USERS_MANAGE: "users.manage",
  REPORTS_VIEW: "reports.view",
  REPORTS_EXPORT: "reports.export",
  COMPARE_BILLS_VIEW: "reports.compare.view",
};

export const ROLE_PERMISSIONS = {
  superadmin: ["*"],
  admin: Object.values(PERMISSIONS),
  report: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.COMPARE_BILLS_VIEW,
  ],
  staff: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.TAILORING_MANAGE,
    PERMISSIONS.ALTERATION_MANAGE,
    PERMISSIONS.GATEPASS_MANAGE,
    PERMISSIONS.RETURNS_MANAGE,
  ],
};
