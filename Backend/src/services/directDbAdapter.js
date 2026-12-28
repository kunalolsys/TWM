import crypto from "crypto";
import { env } from "../config/env.js";

// MongoDB models map (exact collection/resource names)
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

const MODEL_MAP = {
  users: User,
  roles: Role,
  locations: Location,
  terms: Term,
  expenseheads: ExpenseHead,
  "expense-heads": ExpenseHead,
  tablepreferences: TablePreference,
  "table-prefs": TablePreference,
  manualbills: ManualBill,
  "manual-bills": ManualBill,
  tailoringorders: TailoringOrder,
  tailoring: TailoringOrder,
  alterationorders: AlterationOrder,
  alterations: AlterationOrder,
  gatepasses: GatePass,
  "gate-passes": GatePass,
  returnarticles: ReturnArticle,
  returns: ReturnArticle,
  reconciliationrows: ReconciliationRow,
  "compare-bills": ReconciliationRow,
};

let mysqlPool = null;
async function getMysqlPool() {
  if (mysqlPool) return mysqlPool;
  const mysql = await import("mysql2/promise");
  mysqlPool = mysql.createPool({
    host: env.dbHost || "127.0.0.1",
    port: Number(env.dbPort || 3306),
    user: env.dbUser || "root",
    password: env.dbPassword || "",
    database: String(env.dbName || "").trim(),
    waitForConnections: true,
    connectionLimit: 10,
  });
  return mysqlPool;
}

function generateHexId() {
  return crypto.randomBytes(12).toString("hex");
}

function buildMongoFilter(filters = {}, search = "", searchFields = []) {
  const clean = {};

  for (const [k, v] of Object.entries(filters || {})) {
    if (v === undefined || v === null || v === "") continue;

    if (typeof v === "object" && !Array.isArray(v) && "op" in v) {
      if (v.op === "in") clean[k] = { $in: v.value };
      else if (v.op === "nin") clean[k] = { $nin: v.value };
      else if (v.op === "eq") clean[k] = v.value;
      else if (v.op === "ne") clean[k] = { $ne: v.value };
      else if (v.op === "gte") clean[k] = { $gte: v.value };
      else if (v.op === "gt") clean[k] = { $gt: v.value };
      else if (v.op === "lte") clean[k] = { $lte: v.value };
      else if (v.op === "lt") clean[k] = { $lt: v.value };
      else if (v.op === "contains") {
        clean[k] = { $regex: String(v.value || ""), $options: "i" };
      } else clean[k] = v.value;
    } else {
      clean[k] = v;
    }
  }

  if (search && Array.isArray(searchFields) && searchFields.length > 0) {
    const regex = { $regex: search, $options: "i" };
    clean.$or = searchFields.map((field) => ({ [field]: regex }));
  }

  return clean;
}

function buildMysqlWhere(filters = {}, search = "", searchFields = []) {
  const whereClauses = [];
  const params = [];

  for (const [k, v] of Object.entries(filters || {})) {
    if (v === undefined || v === null || v === "") continue;

    if (typeof v === "object" && !Array.isArray(v) && "op" in v) {
      if (v.op === "in" && Array.isArray(v.value) && v.value.length > 0) {
        whereClauses.push(`\`${k}\` IN (${v.value.map(() => "?").join(",")})`);
        params.push(...v.value);
      } else if (
        v.op === "nin" &&
        Array.isArray(v.value) &&
        v.value.length > 0
      ) {
        whereClauses.push(
          `\`${k}\` NOT IN (${v.value.map(() => "?").join(",")})`,
        );
        params.push(...v.value);
      } else if (v.op === "eq") {
        whereClauses.push(`\`${k}\` = ?`);
        params.push(v.value);
      } else if (v.op === "ne") {
        whereClauses.push(`(\`${k}\` != ? OR \`${k}\` IS NULL)`);
        params.push(v.value);
      } else if (v.op === "gte") {
        whereClauses.push(`\`${k}\` >= ?`);
        params.push(v.value);
      } else if (v.op === "gt") {
        whereClauses.push(`\`${k}\` > ?`);
        params.push(v.value);
      } else if (v.op === "lte") {
        whereClauses.push(`\`${k}\` <= ?`);
        params.push(v.value);
      } else if (v.op === "lt") {
        whereClauses.push(`\`${k}\` < ?`);
        params.push(v.value);
      } else if (v.op === "contains") {
        whereClauses.push(`\`${k}\` LIKE ?`);
        params.push(`%${v.value ?? ""}%`);
      }
    } else {
      whereClauses.push(`\`${k}\` = ?`);
      params.push(v);
    }
  }

  if (search && Array.isArray(searchFields) && searchFields.length > 0) {
    const orParts = searchFields.map((field) => `\`${field}\` LIKE ?`);
    whereClauses.push(`(${orParts.join(" OR ")})`);
    for (let i = 0; i < searchFields.length; i++) {
      params.push(`%${search}%`);
    }
  }

  const whereSql = whereClauses.length
    ? `WHERE ${whereClauses.join(" AND ")}`
    : "";
  return { whereSql, params };
}

function serializeMysqlValue(val) {
  if (val === undefined) return null;
  if (val instanceof Date) return val;
  if (typeof val === "object" && val !== null) return JSON.stringify(val);
  return val;
}

export async function runDirectQuery(payload = {}) {
  const target = String(payload.target || env.dbTarget || "mongodb")
    .toLowerCase()
    .trim();
  const resource = payload.resource;
  const action = String(payload.action || "list").trim();
  const filters = payload.filters || {};
  const search = String(payload.search || "").trim();
  const searchFields = Array.isArray(payload.searchFields)
    ? payload.searchFields
    : [];
  const sortField =
    String(payload.sortField || "createdAt").replace(/[^a-zA-Z0-9_]/g, "") ||
    "createdAt";
  const sortDir =
    String(payload.sortDir || "desc").toLowerCase() === "asc" ? 1 : -1;
  const id = payload.id || filters._id || null;
  const page = Math.max(1, Number(payload.page || 1));
  const limit = Math.min(500, Math.max(1, Number(payload.limit || 25)));
  const skip = (page - 1) * limit;

  // ── 1. Direct MongoDB Fallback ──
  if (target === "mongodb" || target === "mongo") {
    const Model = MODEL_MAP[resource];
    if (!Model) throw new Error(`Unknown model for resource: ${resource}`);

    const cleanFilter = buildMongoFilter(filters, search, searchFields);

    if (action === "get") {
      let doc = null;
      if (id && Object.keys(cleanFilter).length === 0) {
        doc = await Model.findById(id).lean();
      } else {
        doc = await Model.findOne(cleanFilter).lean();
      }
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: doc || null,
        meta: { total: doc ? 1 : 0, page: 1, limit: 1 },
      };
    }

    if (action === "list") {
      const [docs, total] = await Promise.all([
        Model.find(cleanFilter)
          .sort({ [sortField]: sortDir })
          .skip(skip)
          .limit(limit)
          .lean(),
        Model.countDocuments(cleanFilter),
      ]);
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: docs,
        meta: { total, page, limit },
      };
    }

    if (action === "count") {
      const total = await Model.countDocuments(cleanFilter);
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: { count: total },
        meta: { total, page: 1, limit: 1 },
      };
    }

    if (action === "create") {
      const created = await Model.create(payload.doc || {});
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: created.toObject(),
        meta: { total: 1, page: 1, limit: 1 },
      };
    }

    if (action === "insertMany") {
      const docs = Array.isArray(payload.docs) ? payload.docs : [];
      const inserted = await Model.insertMany(docs, { ordered: false });
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: inserted,
        meta: {
          total: inserted.length,
          inserted: inserted.length,
          page: 1,
          limit,
        },
      };
    }

    if (action === "update") {
      const updated = id
        ? await Model.findByIdAndUpdate(id, payload.doc || {}, {
            new: true,
          }).lean()
        : await Model.findOneAndUpdate(cleanFilter, payload.doc || {}, {
            new: true,
          }).lean();
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: updated || null,
        meta: { total: updated ? 1 : 0, page: 1, limit: 1 },
      };
    }

    if (action === "delete") {
      const deleted = id
        ? await Model.findByIdAndDelete(id).lean()
        : await Model.findOneAndDelete(cleanFilter).lean();
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: deleted || null,
        meta: { total: deleted ? 1 : 0, page: 1, limit: 1 },
      };
    }

    if (action === "distinct") {
      const field = payload.field || sortField;
      const values = await Model.distinct(field, cleanFilter);
      return {
        engine: "direct-mongo",
        target: "mongodb",
        data: values,
        meta: { total: values.length, page: 1, limit: values.length },
      };
    }

    throw new Error(`Unsupported direct MongoDB action: '${action}'`);
  }

  // ── 2. Direct MySQL Fallback ──
  const pool = await getMysqlPool();
  const table = String(resource).replace(/-/g, "");
  const orderSql = `ORDER BY \`${sortField}\` ${sortDir === 1 ? "ASC" : "DESC"}`;
  const { whereSql, params } = buildMysqlWhere(filters, search, searchFields);

  if (action === "get") {
    const [rows] = await pool.query(
      `SELECT * FROM \`${table}\` ${whereSql} LIMIT 1`,
      params,
    );
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: rows[0] || null,
      meta: { total: rows.length, page: 1, limit: 1 },
    };
  }

  if (action === "list") {
    const [rows] = await pool.query(
      `SELECT * FROM \`${table}\` ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
      [...params, limit, skip],
    );
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM \`${table}\` ${whereSql}`,
      params,
    );
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: rows,
      meta: { total: Number(countRow?.cnt || rows.length), page, limit },
    };
  }

  if (action === "count") {
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM \`${table}\` ${whereSql}`,
      params,
    );
    const total = Number(countRow?.cnt || 0);
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: { count: total },
      meta: { total, page: 1, limit: 1 },
    };
  }

  if (action === "create") {
    const doc = { ...(payload.doc || {}) };
    if (!doc._id && !doc.id) doc._id = generateHexId();
    const cols = Object.keys(doc);
    const vals = cols.map((c) => serializeMysqlValue(doc[c]));
    await pool.query(
      `INSERT INTO \`${table}\` (${cols.map((c) => `\`${c}\``).join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
      vals,
    );
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: doc,
      meta: { total: 1, page: 1, limit: 1 },
    };
  }

  if (action === "insertMany") {
    const docs = Array.isArray(payload.docs) ? payload.docs : [];
    for (const raw of docs) {
      const doc = { ...raw };
      if (!doc._id && !doc.id) doc._id = generateHexId();
      const cols = Object.keys(doc);
      const vals = cols.map((c) => serializeMysqlValue(doc[c]));
      await pool.query(
        `INSERT INTO \`${table}\` (${cols.map((c) => `\`${c}\``).join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
        vals,
      );
    }
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: docs,
      meta: { total: docs.length, inserted: docs.length, page: 1, limit },
    };
  }

  if (action === "update" && id) {
    const doc = { ...(payload.doc || {}) };
    delete doc._id;
    const cols = Object.keys(doc);
    const vals = cols.map((c) => serializeMysqlValue(doc[c]));
    await pool.query(
      `UPDATE \`${table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(",")} WHERE \`_id\` = ?`,
      [...vals, id],
    );
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: { _id: id, ...doc },
      meta: { total: 1, page: 1, limit: 1 },
    };
  }

  if (action === "delete") {
    if (id) {
      await pool.query(`DELETE FROM \`${table}\` WHERE \`_id\` = ?`, [id]);
      return {
        engine: "direct-mysql",
        target: "mysql",
        data: { deleted: true, _id: id },
        meta: { total: 1, page: 1, limit: 1 },
      };
    }
    if (whereSql) {
      await pool.query(`DELETE FROM \`${table}\` ${whereSql}`, params);
      return {
        engine: "direct-mysql",
        target: "mysql",
        data: { deleted: true },
        meta: { total: 1, page: 1, limit: 1 },
      };
    }
  }

  if (action === "distinct") {
    const field = String(payload.field || sortField).replace(
      /[^a-zA-Z0-9_]/g,
      "",
    );
    const [rows] = await pool.query(
      `SELECT DISTINCT \`${field}\` AS val FROM \`${table}\` ${whereSql}`,
      params,
    );
    const values = rows
      .map((r) => r.val)
      .filter((v) => v !== null && v !== undefined);
    return {
      engine: "direct-mysql",
      target: "mysql",
      data: values,
      meta: { total: values.length, page: 1, limit: values.length },
    };
  }

  throw new Error(`Unsupported direct MySQL action: '${action}'`);
}
