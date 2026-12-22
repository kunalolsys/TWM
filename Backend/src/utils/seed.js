import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDb } from "../config/db.js";
import { Role } from "../models/Role.js";
import { User } from "../models/User.js";
import { Location } from "../models/Location.js";
import { Term } from "../models/Term.js";
import { ExpenseHead } from "../models/ExpenseHead.js";
import { ReconciliationRow } from "../models/ReconciliationRow.js";
import { ERP_MODULES } from "../config/modules.js";
import { ACTIONS } from "../schemas/permissionMatrixSchema.js";

await connectDb();

// 1. Seed Locations
const branches = [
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
];
for (const b of branches) {
  await Location.updateOne(
    { name: b.name },
    { $setOnInsert: b },
    { upsert: true },
  );
}
const ho = await Location.findOne({ code: "HO" });

// 2. Seed Default Roles (structured module + actions matrix)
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

const defaultRoles = [
  {
    name: "superadmin",
    label: "Super Admin",
    description: "Full unrestricted system access",
    isSystem: true,
    permissions: fullPermissions,
  },
  {
    name: "admin",
    label: "Branch Admin",
    description: "Branch-level management access",
    isSystem: true,
    permissions: fullPermissions,
  },
  {
    name: "staff",
    label: "Staff",
    description: "Standard operational access",
    isSystem: true,
    permissions: staffPermissions,
  },
];

for (const r of defaultRoles) {
  await Role.updateOne({ name: r.name }, { $setOnInsert: r }, { upsert: true });
}

const superadminRole = await Role.findOne({ name: "superadmin" });

// 3. Seed Superadmin User (referencing Role ObjectId)
const passwordHash = await bcrypt.hash("Admin@123", 10);
await User.updateOne(
  { username: "superadmin" },
  {
    $setOnInsert: {
      username: "superadmin",
      email: "admin@himaira.local",
      passwordHash,
      locations: ho ? [ho._id] : [],
      status: "Active",
    },
    // Ensures existing string role ("superadmin") gets migrated to Role ObjectId
    $set: {
      role: superadminRole._id,
    },
  },
  { upsert: true },
);

// 4. Seed Terms, Expense Heads & Reconciliation Row
for (const name of [
  "COAT",
  "JAWAHAR JACKET",
  "KURTA",
  "KURTA PYJAMA",
  "SUIT 3 PC",
]) {
  await Term.updateOne(
    { kind: "item", name },
    { $setOnInsert: { kind: "item", name } },
    { upsert: true },
  );
}

for (const name of ["Tailor Dispatch", "Packaging", "Freight"]) {
  await ExpenseHead.updateOne(
    { name },
    { $setOnInsert: { name } },
    { upsert: true },
  );
}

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

console.log("Seed completed (superadmin / Admin@123)");
process.exit(0);
