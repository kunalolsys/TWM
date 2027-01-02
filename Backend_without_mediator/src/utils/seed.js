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






// import "dotenv/config";
// import mongoose from "mongoose";
// import bcrypt from "bcryptjs";

// // Exact named exports (apne folder paths ke hisaab se check kar lein)
// import { Role } from "../models/Role.js";
// import { User } from "../models/User.js";
// import { Location } from "../models/Location.js";
// import { Term } from "../models/Term.js";
// import { ExpenseHead } from "../models/ExpenseHead.js";
// import { ManualBill } from "../models/ManualBill.js";
// import { TailoringOrder } from "../models/TailoringOrder.js";
// import { AlterationOrder } from "../models/AlterationOrder.js";
// import { GatePass } from "../models/GatePass.js";
// import { ReturnArticle } from "../models/ReturnArticle.js";
// import { ReconciliationRow } from "../models/ReconciliationRow.js";
// import { TablePreference } from "../models/TablePreference.js";

// const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/himaira";

// const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
// const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
// const daysAhead = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

// async function seedAll() {
//   try {
//     console.log("Connecting to MongoDB...");
//     await mongoose.connect(MONGO_URI);
//     console.log("Connected!\n");

//     // ---------------------------------------------------------
//     // 1. ROLES (8)
//     // ---------------------------------------------------------
//     const roleData = [
//       { name: "superadmin", label: "Super Admin", description: "Full system access", isSystem: true, permissions: [] },
//       { name: "branch_admin", label: "Branch Admin", description: "Manage branch users & operations", isSystem: false, permissions: [] },
//       { name: "store_manager", label: "Store Manager", description: "Orders, trials & deliveries", isSystem: false, permissions: [] },
//       { name: "accountant", label: "Accountant", description: "Ledgers & petty cash", isSystem: false, permissions: [] },
//       { name: "tailor_lead", label: "Tailor Lead", description: "Workshop & stage updates", isSystem: false, permissions: [] },
//       { name: "qc_inspector", label: "QC Inspector", description: "Quality check before delivery", isSystem: false, permissions: [] },
//       { name: "dispatch_exec", label: "Dispatch Executive", description: "Gate pass & returns", isSystem: false, permissions: [] },
//       { name: "viewer", label: "Read Only Viewer", description: "View reports only", isSystem: false, permissions: [] },
//     ];

//     const roles = [];
//     for (const r of roleData) {
//       const doc = await Role.findOneAndUpdate(
//         { name: r.name },
//         { $setOnInsert: { ...r, isDeleted: false } },
//         { upsert: true, new: true },
//       );
//       roles.push(doc);
//     }
//     console.log(`✓ Role: ${roles.length}`);

//     // ---------------------------------------------------------
//     // 2. LOCATIONS (15)
//     // ---------------------------------------------------------
//     const cities = ["Lucknow", "Kanpur", "Noida", "New Delhi", "Jaipur", "Varanasi", "Agra", "Bareilly"];
//     const locTypes = ["Flagship Store", "Studio", "Boutique", "Workshop", "Warehouse"];
//     const locations = [];

//     for (let i = 1; i <= 15; i++) {
//       const city = cities[(i - 1) % cities.length];
//       const type = locTypes[(i - 1) % locTypes.length];
//       const code = `LOC-${String(i).padStart(3, "0")}`;
//       const doc = await Location.findOneAndUpdate(
//         { code },
//         {
//           $setOnInsert: {
//             name: `${city} ${type} ${i}`,
//             code,
//             phone: `987650${String(1000 + i)}`,
//             email: `loc${i}@himaira.com`,
//             addressHtml: `<p>Plot ${i * 2}, Main Market, ${city}, UP</p>`,
//             cinNo: `U18101UP2026PTC00${100 + i}`,
//             gstin: `09ABCDE${1000 + i}F1Z${i % 9}`,
//             serialNo: `SR-${1000 + i}`,
//             relations: `Zone-${city}`,
//             parentId: i > 1 ? locations[0]._id : null,
//             sortOrder: i,
//             isActive: i !== 15, // 1 inactive location test ke liye
//           },
//         },
//         { upsert: true, new: true },
//       );
//       locations.push(doc);
//     }
//     console.log(`✓ Location: ${locations.length}`);

//     // ---------------------------------------------------------
//     // 3. USERS (25) — exact field: passwordHash
//     // ---------------------------------------------------------
//     const passwordHash = await bcrypt.hash("Himaira@123", 10);
//     const firstNames = [
//       "aarav", "priya", "rohan", "ananya", "vikram", "neha", "siddharth", "kavya", "aditya", "meera",
//       "kabir", "diya", "arjun", "isha", "rahul", "sneha", "manish", "pooja", "nikhil", "tanya",
//       "akash", "ritu", "varun", "kajal", "deepak",
//     ];
//     const lastNames = ["sharma", "verma", "gupta", "singh", "patel", "kapoor", "mishra", "nair", "joshi", "iyer"];

//     const users = [];
//     for (let i = 0; i < 25; i++) {
//       const username = `${firstNames[i]}_${lastNames[i % lastNames.length]}`;
//       const email = `${username}@himaira.com`;
//       const doc = await User.findOneAndUpdate(
//         { email },
//         {
//           $setOnInsert: {
//             username,
//             email,
//             passwordHash,
//             role: roles[i % roles.length]._id,
//             permissionOverrides: [],
//             locations: [locations[i % locations.length]._id],
//             headUserId: i > 0 ? users[0]._id : null,
//             employeeCode: `EMP-${String(i + 1).padStart(3, "0")}`,
//             mobile: `912340${String(1000 + i)}`,
//             accountantLevel: i % 3 === 0 ? "Senior" : i % 2 === 0 ? "L2" : "L1",
//             status: i % 10 === 0 && i !== 0 ? "Blocked" : "Active",
//             isDeleted: false,
//           },
//         },
//         { upsert: true, new: true },
//       );
//       users.push(doc);
//     }
//     console.log(`✓ User: ${users.length} (Password: Himaira@123)`);

//     // ---------------------------------------------------------
//     // 4. TERMS (30)
//     // ---------------------------------------------------------
//     const termData = [
//       ...["SHERWANI", "LEHENGA", "BANDHGALA", "ANARKALI", "INDO-WESTERN", "KURTA PAJAMA", "BLAZER SUIT", "SAREE BLOUSE", "NEHRU JACKET", "SHARARA SET", "GOWN", "TUXEDO"].map((name) => ({
//         kind: "item",
//         name,
//         relations: "Apparel",
//       })),
//       ...["WORKSHOP-A", "WORKSHOP-B", "WORKSHOP-C", "ZARI KARIGAR", "ADDA WORK UNIT", "DRY CLEAN UNIT", "STEAM PRESS", "QC DEPARTMENT", "OUTSIDE TAILOR", "DYEING UNIT"].map((name) => ({
//         kind: "send_to",
//         name,
//         relations: "Destination",
//       })),
//       ...["FABRIC ROLL", "DUPATTA BOX", "GARMENT BAG", "SAMPLE PIECE", "BUTTON KIT", "ZARI SPOOL", "HANGER SET", "LINING CLOTH"].map((name) => ({
//         kind: "gate_pass_item",
//         name,
//         relations: "Logistics",
//       })),
//     ];

//     for (let i = 0; i < termData.length; i++) {
//       const t = termData[i];
//       await Term.findOneAndUpdate(
//         { kind: t.kind, name: t.name },
//         {
//           $setOnInsert: {
//             ...t,
//             locationId: locations[i % locations.length]._id,
//             isActive: true,
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log(`✓ Term: ${termData.length}`);

//     // ---------------------------------------------------------
//     // 5. EXPENSE HEADS (20)
//     // ---------------------------------------------------------
//     const headNames = [
//       "Workshop Thread & Trims", "Staff Tea & Snacks", "Courier & Dispatch", "Electricity & Fuel",
//       "Fabric Dyeing & Washing", "Tailor Overtime Payout", "Packaging Boxes & Bags", "Store Maintenance",
//       "Dry Cleaning Vendor", "Buttons, Zippers & Lining", "Local Travel & Conveyance", "Printing & Stationery",
//       "Internet & Telephone", "Zari & Stone Material", "Miscellaneous Petty Cash", "Generator Servicing",
//       "AC & Electrical Repair", "Security & Housekeeping", "Marketing & Pamphlets", "Customer Refreshments",
//     ];

//     for (let i = 0; i < headNames.length; i++) {
//       const code = `EXP-${101 + i}`;
//       await ExpenseHead.findOneAndUpdate(
//         { code },
//         { $setOnInsert: { name: headNames[i], code, isActive: i !== 19 } },
//         { upsert: true, new: true },
//       );
//     }
//     console.log(`✓ ExpenseHead: ${headNames.length}`);

//     // ---------------------------------------------------------
//     // 6. MANUAL BILLS (35)
//     // ---------------------------------------------------------
//     const custNames = ["Rajesh Khanna", "Simran Kaur", "Amitabh Verma", "Pooja Mehra", "Deepak Tiwari", "Nidhi Agarwal", "Saurabh Jain", "Ritu Sharma", "Manish Gupta", "Sneha Patel"];
//     const brands = ["Himaira Couture", "Royal Heritage", "Zari Loom", "Aurelia"];
//     const divisions = ["Menswear", "Womenswear", "Bridal"];
//     const payModes = ["Cash", "UPI", "Card", "Bank Transfer"];

//     for (let i = 1; i <= 35; i++) {
//       const orderId = `ORD-MB-${1000 + i}`;
//       const loc = locations[i % locations.length];
//       const cust = custNames[i % custNames.length];
//       const mrp = 15000 + (i % 10) * 3000;
//       const discount = i % 3 === 0 ? 1500 : 0;
//       const netAmount = mrp - discount;
//       const paidAmount = i % 4 === 0 ? Math.floor(netAmount * 0.5) : netAmount;

//       await ManualBill.findOneAndUpdate(
//         { orderId },
//         {
//           $setOnInsert: {
//             orderId,
//             locationId: loc._id,
//             customer: {
//               name: `${cust} ${i}`,
//               phone: `98110${String(10000 + i)}`,
//               email: `mb${i}@mail.com`,
//             },
//             items: [
//               {
//                 barcode: `BC-MB-${1000 + i}`,
//                 division: pick(divisions),
//                 section: "Bridal",
//                 subSection: "Heavy",
//                 brand: pick(brands),
//                 lotNo: `LOT-${i % 10}`,
//                 size: pick(["S", "M", "L", "XL"]),
//                 mrp,
//                 qty: 1,
//                 discountType: "FLAT",
//                 discount,
//                 salePrice: netAmount,
//                 salesPerson: users[i % users.length].username,
//                 issue: "",
//                 remark: "Booked at store",
//               },
//             ],
//             advanceAmount: i % 4 === 0 ? paidAmount : 0,
//             paidAmount,
//             netAmount,
//             paymentMode: pick(payModes),
//             cashierId: users[i % users.length].employeeCode,
//             issueByHO: i % 5 === 0,
//             ginesysInvoiceNo: i % 2 === 0 ? `GIN-2026-${1000 + i}` : "",
//             ginesysInvoiceDate: i % 2 === 0 ? daysAgo(i % 15) : null,
//             status: i % 3 === 0 ? "Completed" : "Pending",
//             createdBy: users[i % users.length].username,
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log("✓ ManualBill: 35");

//     // ---------------------------------------------------------
//     // 7. TAILORING ORDERS (35) — exact schema fields & stages
//     // ---------------------------------------------------------
//     const tStages = ["booked", "sent_to_tailor", "received_from_tailor", "trial", "delivery", "delivered"];
//     const tailors = ["Master Salim", "Master Imran", "Master Rafiq", "Master Arjun"];
//     const garmentItems = ["SHERWANI", "LEHENGA", "BANDHGALA", "ANARKALI", "INDO-WESTERN"];

//     for (let i = 1; i <= 35; i++) {
//       const tailoringNo = `TLR-2026-${String(i).padStart(4, "0")}`;
//       const stage = tStages[(i - 1) % tStages.length];
//       const loc = locations[i % locations.length];
//       const cust = custNames[i % custNames.length];

//       await TailoringOrder.findOneAndUpdate(
//         { tailoringNo },
//         {
//           $setOnInsert: {
//             tailoringNo,
//             locationId: loc._id,
//             possOrderNo: `POS-${2000 + i}`,
//             manualBillNo: `ORD-MB-${1000 + i}`,
//             tailorName: pick(tailors),
//             customer: {
//               name: `${cust} ${i}`,
//               phone: `98220${String(10000 + i)}`,
//               email: `tlr${i}@mail.com`,
//               address: `Sector ${i}, Lucknow`,
//             },
//             type: i % 2 === 0 ? "Trial And Delivery" : "Direct Delivery",
//             balanceAmount: stage === "delivered" ? 0 : 1500 + i * 100,
//             measurementDetails: "Chest: 40, Waist: 34, Length: 42, Sleeve: 24.5",
//             items: [
//               {
//                 possOrderNo: `POS-${2000 + i}`,
//                 itemName: pick(garmentItems),
//                 barcode: `BC-TLR-${5000 + i}`,
//                 uniqueCode: `UC-TLR-${i}`,
//                 qty: 1,
//               },
//             ],
//             stage,
//             dates: {
//               booking: daysAgo(35 - i),
//               stitchingCompleted: stage !== "booked" ? daysAgo(20 - (i % 10)) : null,
//               trial: daysAhead(i % 5),
//               delivery: daysAhead((i % 10) + 2),
//               delivered: stage === "delivered" ? daysAgo(1) : null,
//             },
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log("✓ TailoringOrder: 35");

//     // ---------------------------------------------------------
//     // 8. ALTERATION ORDERS (35) — exact schema fields & stages
//     // ---------------------------------------------------------
//     const aStages = ["booked", "altered", "delivery", "delivered"];

//     for (let i = 1; i <= 35; i++) {
//       const alteringNo = `ALT-2026-${String(i).padStart(4, "0")}`;
//       const stage = aStages[(i - 1) % aStages.length];
//       const loc = locations[i % locations.length];
//       const cust = custNames[i % custNames.length];

//       await AlterationOrder.findOneAndUpdate(
//         { alteringNo },
//         {
//           $setOnInsert: {
//             alteringNo,
//             locationId: loc._id,
//             invoiceNo: `INV-2026-${3000 + i}`,
//             receiptNo: `RCP-${4000 + i}`,
//             tailorName: pick(tailors),
//             customer: {
//               name: `${cust} ${i}`,
//               phone: `99330${String(20000 + i)}`,
//               email: `alt${i}@mail.com`,
//               address: `Block ${i % 10}, Gomti Nagar`,
//             },
//             balanceAmount: stage === "delivered" ? 0 : 400 + i * 20,
//             measurementDetails: "Sleeve short by 1 inch, waist loose by 0.5 inch",
//             items: [
//               {
//                 barcode: `BC-ALT-${6000 + i}`,
//                 itemName: pick(garmentItems),
//                 itemDesc: "Sleeve & waist fitting",
//                 qty: 1,
//                 tailorName: pick(tailors),
//               },
//             ],
//             stage,
//             dates: {
//               booking: daysAgo(30 - i),
//               qc: stage !== "booked" ? daysAgo(5) : null,
//               alterDelivery: daysAhead(i % 4),
//               delivery: daysAhead((i % 6) + 1),
//             },
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log("✓ AlterationOrder: 35");

//     // ---------------------------------------------------------
//     // 9. GATE PASSES (25) — exact schema fields
//     // ---------------------------------------------------------
//     const gpItems = ["FABRIC ROLL", "DUPATTA BOX", "GARMENT BAG", "SAMPLE PIECE", "BUTTON KIT"];
//     const destinations = ["WORKSHOP-A", "WORKSHOP-B", "ZARI KARIGAR", "DRY CLEAN UNIT"];

//     for (let i = 1; i <= 25; i++) {
//       const gatePassNo = `GP-2026-${String(i).padStart(4, "0")}`;
//       const loc = locations[i % locations.length];

//       await GatePass.findOneAndUpdate(
//         { gatePassNo },
//         {
//           $setOnInsert: {
//             gatePassNo,
//             locationId: loc._id,
//             sendTo: pick(destinations),
//             deliveryDate: daysAhead((i % 7) + 1),
//             status: i % 3 === 0 ? "Returned" : "Dispatched",
//             items: [
//               {
//                 barcode: `BC-GP-${7000 + i}`,
//                 itemName: pick(gpItems),
//                 itemDesc: "Workshop transfer",
//                 quantity: (i % 5) + 1,
//               },
//             ],
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log("✓ GatePass: 25");

//     // ---------------------------------------------------------
//     // 10. RETURN ARTICLES (25)
//     // ---------------------------------------------------------
//     const existingReturns = await ReturnArticle.countDocuments();
//     if (existingReturns === 0) {
//       const returnDocs = Array.from({ length: 25 }, (_, i) => ({
//         locationId: locations[i % locations.length]._id,
//         barcode: `BC-RET-${8000 + i + 1}`,
//         quantity: (i % 4) + 1,
//         returnDate: daysAgo(i),
//       }));
//       await ReturnArticle.insertMany(returnDocs);
//     }
//     console.log("✓ ReturnArticle: 25");

//     // ---------------------------------------------------------
//     // 11. RECONCILIATION ROWS (30)
//     // ---------------------------------------------------------
//     for (let i = 1; i <= 30; i++) {
//       const invoiceNo = `INV-REC-${5000 + i}`;
//       const orderId = `ORD-MB-${1000 + i}`;
//       await ReconciliationRow.findOneAndUpdate(
//         { invoiceNo, orderId, source: "ginesys" },
//         {
//           $setOnInsert: {
//             ginesysNumber: `GIN-${6000 + i}`,
//             ginesysDate: daysAgo(i % 20),
//             invoiceNo,
//             orderId,
//             phone: `98110${String(10000 + i)}`,
//             location: locations[i % locations.length].name,
//             division: pick(divisions),
//             section: "Bridal",
//             brand: pick(brands),
//             lot: `LOT-${i % 8}`,
//             size: pick(["S", "M", "L", "XL"]),
//             barcode: `BC-MB-${1000 + i}`,
//             qty: 1,
//             mrp: 15000 + (i % 10) * 1000,
//             disc: i % 3 === 0 ? 1000 : 0,
//             type: i % 2 === 0 ? "SALE" : "RETURN",
//             price: 14000 + (i % 10) * 1000,
//             person: users[i % users.length].username,
//             source: "ginesys",
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log("✓ ReconciliationRow: 30");

//     // ---------------------------------------------------------
//     // 12. TABLE PREFERENCES (12 — linked to Super Admin user)
//     // ---------------------------------------------------------
//     const adminUser = users[0];
//     const tableKeys = [
//       "users",
//       "roles",
//       "locations",
//       "terms",
//       "expense-heads",
//       "manual-bills",
//       "tailoring",
//       "alterations",
//       "gate-pass",
//       "return-articles",
//       "compare-bills",
//       "reports",
//     ];

//     for (const tableKey of tableKeys) {
//       await TablePreference.findOneAndUpdate(
//         { userId: adminUser._id, tableKey },
//         {
//           $setOnInsert: {
//             userId: adminUser._id,
//             tableKey,
//             columnOrder: [],
//             pinnedColumns: { actions: "right" },
//             hiddenColumns: [],
//           },
//         },
//         { upsert: true, new: true },
//       );
//     }
//     console.log(`✓ TablePreference: ${tableKeys.length}`);

//     console.log("\n🎉 All 12 collections seeded successfully!");
//     process.exit(0);
//   } catch (err) {
//     console.error("❌ Seed failed:", err);
//     process.exit(1);
//   }
// }

// seedAll();