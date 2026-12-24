import "dotenv/config";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { mediator } from "../services/mediatorClient.js";
import { ERP_MODULES } from "../config/modules.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";

// Project Models for auto table/collection sync
import { User } from "../models/User.js";
import { Role } from "../models/Role.js";
import { Location } from "../models/Location.js";
import { Term } from "../models/Term.js";
import { ExpenseHead } from "../models/ExpenseHead.js";
import { TablePreference } from "../models/TablePreference.js";
import { ManualBill } from "../models/ManualBill.js";
import { TailoringOrder } from "../models/TailoringOrder.js";
import { AlterationOrder } from "../models/AlterationOrder.js";
import { GatePass } from "../models/GatePass.js";
import { ReturnArticle } from "../models/ReturnArticle.js";
import { ReconciliationRow } from "../models/ReconciliationRow.js";

const PROJECT_MODELS = [
  User,
  Role,
  Location,
  Term,
  ExpenseHead,
  TablePreference,
  ManualBill,
  TailoringOrder,
  AlterationOrder,
  GatePass,
  ReturnArticle,
  ReconciliationRow,
];

if (!env.dbName) {
  console.error("[SEED ERROR] DB_NAME is missing in .env");
  process.exit(1);
}

try {
  await mediator.inspect();
  console.log(`[SEED] Verified ${env.dbTarget} DB: '${env.dbName}'`);

  const syncRes = await mediator.syncMongooseModels(PROJECT_MODELS);
  const count = Object.keys(syncRes?.report || {}).length;
  console.log(`[SEED] Synced ${count} tables/collections`);
} catch (err) {
  console.error(
    `[SEED FAILED] Mediator unreachable or DB '${env.dbName}' missing. (${err.message})`,
  );
  process.exit(1);
}

// 1. Branches (unique by: name)
const locReport = await mediator.seedResource(
  "locations",
  ["name"],
  [
    { name: "HIMAIRA HO", code: "HO", gstin: "07AAACH1234A1Z5", sortOrder: 0 },
    {
      name: "HIMAIRA DEHRADUN",
      code: "DDN",
      gstin: "05AAECH8506K1ZH",
      sortOrder: 1,
    },
    { name: "HIMAIRA FARIDABAD", code: "FBD", sortOrder: 2 },
    { name: "HIMAIRA JALANDHAR", code: "JLD", sortOrder: 3 },
    { name: "HIMAIRA REWARI", code: "RWR", sortOrder: 4 },
  ],
);
console.log("[SEED] Locations:", locReport);

const hoRes = await mediator.query("locations", "get", {
  filters: { code: "HO" },
});
const ho = Array.isArray(hoRes?.data) ? hoRes.data[0] : hoRes?.data;
const hoId = String(ho?._id || ho?.id || "").trim() || null;

// 2. Roles (unique by: name)
const fullPermissions = ERP_MODULES.map((m) => ({
  module: m.key,
  actions: Object.fromEntries(ACTIONS.map((a) => [a, true])),
}));

const staffPermissions = ERP_MODULES.map((m) => ({
  module: m.key,
  actions: {
    read: [
      "billing",
      "tailoring",
      "alterations",
      "gatepass",
      "returns",
    ].includes(m.key),
    create: ["billing", "tailoring", "alterations", "returns"].includes(m.key),
    update: false,
    delete: false,
    import: false,
    export: false,
  },
}));

const roleReport = await mediator.seedResource(
  "roles",
  ["name"],
  [
    {
      name: "superadmin",
      label: "Super Admin",
      description: "Full unrestricted system access",
      isSystem: true,
      permissions: fullPermissions,
      isDeleted: false,
    },
    {
      name: "admin",
      label: "Branch Admin",
      description: "Branch-level management access",
      isSystem: true,
      permissions: fullPermissions,
      isDeleted: false,
    },
    {
      name: "staff",
      label: "Staff",
      description: "Standard operational access",
      isSystem: true,
      permissions: staffPermissions,
      isDeleted: false,
    },
  ],
);
console.log("[SEED] Roles:", roleReport);

const superRoleRes = await mediator.query("roles", "get", {
  filters: { name: "superadmin" },
});
const superRole = Array.isArray(superRoleRes?.data)
  ? superRoleRes.data[0]
  : superRoleRes?.data;
const superRoleId = String(superRole?._id || superRole?.id || "").trim();

if (!superRoleId) {
  console.error(
    "[SEED ERROR] superadmin role _id is empty/missing. Aborting user seed.",
  );
  process.exit(1);
}

// 3. Superadmin User (unique by: username, updateIfExists: true)
const passwordHash = await bcrypt.hash("Admin@123", 10);
const userReport = await mediator.seedResource(
  "users",
  ["username"],
  [
    {
      username: "superadmin",
      email: "admin@himaira.local",
      passwordHash,
      role: superRoleId,
      locations: hoId ? [hoId] : [],
      status: "Active",
      isDeleted: false,
    },
  ],
  { updateIfExists: true },
);
console.log("[SEED] Users:", userReport);

// 4. Terms (unique by: kind + name)
const termReport = await mediator.seedResource(
  "terms",
  ["kind", "name"],
  ["COAT", "JAWAHAR JACKET", "KURTA", "KURTA PYJAMA", "SUIT 3 PC"].map(
    (name) => ({
      kind: "item",
      name,
    }),
  ),
);
console.log("[SEED] Terms:", termReport);

// 5. Expense Heads (exact model collection/table name: expenseheads)
const expReport = await mediator.seedResource(
  "expenseheads",
  ["name"],
  ["Tailor Dispatch", "Packaging", "Freight"].map((name) => ({ name })),
);
console.log("[SEED] Expense Heads:", expReport);

// 6. Reconciliation Row (exact model collection/table name: reconciliationrows)
const recReport = await mediator.seedResource(
  "reconciliationrows",
  ["invoiceNo"],
  [
    {
      ginesysNumber: "GIN-1001",
      invoiceNo: "GIN-1001",
      orderId: "MB-1001",
      phone: "9876543210",
      location: "HIMAIRA HO",
      division: "Ethnic",
      section: "Kurta",
      barcode: "HMG542733",
      qty: 1,
      mrp: 4500,
      price: 4200,
      source: "POS",
    },
  ],
);
console.log("[SEED] Reconciliation Rows:", recReport);

console.log(`Seed completed cleanly in ${env.dbTarget} ('${env.dbName}')`);
process.exit(0);
