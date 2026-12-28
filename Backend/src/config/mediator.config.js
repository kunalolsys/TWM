import { env } from "./env.js";

// Single source of truth for resource <-> model/table mapping & scoping
export const SCOPED_RESOURCES = new Set([
  "manual-bills",
  "tailoring",
  "alterations",
  "gate-passes",
  "returns",
]);

export const RESOURCE_TABLE_MAP = {
  users: "users",
  roles: "roles",
  locations: "locations",
  terms: "terms",
  expenseheads: "expenseheads",
  "expense-heads": "expenseheads",
  tablepreferences: "tablepreferences",
  "table-prefs": "tablepreferences",
  manualbills: "manualbills",
  "manual-bills": "manualbills",
  tailoringorders: "tailoringorders",
  tailoring: "tailoringorders",
  alterationorders: "alterationorders",
  alterations: "alterationorders",
  gatepasses: "gatepasses",
  "gate-passes": "gatepasses",
  returnarticles: "returnarticles",
  returns: "returnarticles",
  reconciliationrows: "reconciliationrows",
  "compare-bills": "reconciliationrows",
};

export function normalizeTarget(rawTarget = env.dbTarget) {
  const t = String(rawTarget || env.dbTarget || "mongodb")
    .toLowerCase()
    .trim();
  if (t === "sql") return "mysql";
  if (t === "mongo") return "mongodb";
  return t;
}

export function buildDbConfig(target = env.dbTarget) {
  const norm = normalizeTarget(target);
  if (norm === "mysql") {
    return {
      host: env.dbHost || "127.0.0.1",
      port: Number(env.dbPort || 3306),
      user: env.dbUser || "root",
      password: env.dbPassword || "",
      database: String(env.dbName || "").trim(),
    };
  }
  return {
    uri: env.mongoUri || "mongodb://127.0.0.1:27017",
    dbName: String(env.dbName || "").trim(),
  };
}
