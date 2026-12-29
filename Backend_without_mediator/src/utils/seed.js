import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDb } from "../config/db.js";
import { ERP_MODULES } from "../config/modules.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";
import { User } from "../models/User.js";
import { Role } from "../models/Role.js";
import { Location } from "../models/Location.js";
import { Term } from "../models/Term.js";
import { ExpenseHead } from "../models/ExpenseHead.js";
import { ReconciliationRow } from "../models/ReconciliationRow.js";

await connectDb();

// 1. Branches
const locSeeds = [
  { name: "HIMAIRA HO", code: "HO", gstin: "07AAACH1234A1Z5", sortOrder: 0 },
  { name: "HIMAIRA DEHRADUN", code: "DDN", gstin: "05AAECH8506K1ZH", sortOrder: 1 },
  { name: "HIMAIRA FARIDABAD", code: "FBD", sortOrder: 2 },
  { name: "HIMAIRA JALANDHAR", code: "JLD", sortOrder: 3 },
  { name: "HIMAIRA REWARI", code: "RWR", sortOrder: 4 },
];
for (const loc of locSeeds) {
  await Location.updateOne({ name: loc.name }, { $setOnInsert: loc }, { upsert: true });
}
const ho = await Location.findOne({ code: "HO" }).lean();
const hoId = ho?._id || null;
console.log("[SEED] Locations synced");

// 2. Roles
const fullPermissions = ERP_MODULES.map((m) => ({
  module: m.key,
  actions: Object.fromEntries(ACTIONS.map((a) => [a, true])),
}));
const staffPermissions = ERP_MODULES.map((m) => ({
  module: m.key,
  actions: {
    read: ["billing", "tailoring", "alterations", "gatepass", "returns"].includes(m.key),
    create: ["billing", "tailoring", "alterations", "returns"].includes(m.key),
    update: false,
    delete: false,
    import: false,
    export: false,
  },
}));
const roleSeeds = [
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
];
for (const r of roleSeeds) {
  await Role.updateOne({ name: r.name }, { $setOnInsert: r }, { upsert: true });
}
const superRole = await Role.findOne({ name: "superadmin" }).lean();
console.log("[SEED] Roles synced");

// 3. Superadmin User
const passwordHash = await bcrypt.hash("Admin@123", 10);
await User.updateOne(
  { username: "superadmin" },
  {
    $set: {
      email: "admin@himaira.local",
      passwordHash,
      role: superRole._id,
      locations: hoId ? [hoId] : [],
      status: "Active",
      isDeleted: false,
    },
  },
  { upsert: true },
);
console.log("[SEED] Superadmin user synced");

// 4. Terms
for (const name of ["COAT", "JAWAHAR JACKET", "KURTA", "KURTA PYJAMA", "SUIT 3 PC"]) {
  await Term.updateOne(
    { kind: "item", name },
    { $setOnInsert: { kind: "item", name } },
    { upsert: true },
  );
}
console.log("[SEED] Terms synced");

// 5. Expense Heads
for (const name of ["Tailor Dispatch", "Packaging", "Freight"]) {
  await ExpenseHead.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
}
console.log("[SEED] Expense Heads synced");

// 6. Reconciliation Row
await ReconciliationRow.updateOne(
  { invoiceNo: "GIN-1001" },
  {
    $setOnInsert: {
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
  },
  { upsert: true },
);
console.log("[SEED] Reconciliation Row synced");

console.log("Seed completed cleanly in MongoDB.");
process.exit(0);
