// Plug-and-Play Universal SDK for Mediator v6 — Zero project-specific code
import crypto from "crypto";
import { env } from "../config/env.js";
import { runDirectQuery } from "./directDbAdapter.js";

function normalizeTarget(rawTarget = "mongodb") {
  const t = String(rawTarget || "mongodb")
    .toLowerCase()
    .trim();
  if (t === "sql") return "mysql";
  if (t === "mongo") return "mongodb";
  return t;
}

function buildDbConfig(target = env.dbTarget) {
  const norm = normalizeTarget(target || env.dbTarget);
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

function sanitizeFilters(rawFilters = {}, fromDate = null, toDate = null) {
  const clean = {};

  for (const [key, val] of Object.entries(rawFilters || {})) {
    if (val === undefined || val === null || val === "") continue;

    // Preserve operator objects like { op: "in", value: [...] }
    if (typeof val === "object" && !Array.isArray(val) && "op" in val) {
      if (val.value === undefined || val.value === null) continue;
      if (Array.isArray(val.value) && val.value.length === 0) continue;
      clean[key] = val;
      continue;
    }

    // Empty arrays skip
    if (Array.isArray(val) && val.length === 0) continue;

    clean[key] = val;
  }

  if (fromDate) {
    clean.createdAt = { op: "gte", value: fromDate };
  }
  if (toDate) {
    clean.createdAt = { op: "lte", value: toDate };
  }

  return clean;
}

function normalizeResultData(action, rawData) {
  if (action === "get") {
    if (Array.isArray(rawData)) return rawData[0] || null;
    if (
      !rawData ||
      (typeof rawData === "object" && Object.keys(rawData).length === 0)
    ) {
      return null;
    }
    return rawData;
  }

  if (action === "list" || action === "distinct") {
    return Array.isArray(rawData) ? rawData : rawData ? [rawData] : [];
  }

  return rawData ?? null;
}

function generateHexId() {
  return crypto.randomBytes(12).toString("hex");
}

export class MediatorClient {
  constructor({
    baseUrl,
    apiKey = "",
    target = "mongodb",
    dbConfig = {},
    timeoutMs = 8000,
  } = {}) {
    this.baseUrl = String(baseUrl || "http://localhost:4000").replace(
      /\/$/,
      "",
    );
    this.apiKey = String(apiKey || "").trim();
    this.target = normalizeTarget(target);
    this.dbConfig = dbConfig;
    this.timeoutMs = Number(timeoutMs || 8000);
  }

  async call(path, payload = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const reqTarget = normalizeTarget(payload.target || this.target);

    try {
      const headers = { "Content-Type": "application/json" };
      if (this.apiKey) headers["x-api-key"] = this.apiKey;

      const res = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...payload,
          target: reqTarget,
          dbConfig: payload.dbConfig || this.dbConfig,
        }),
        signal: controller.signal,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        const err = new Error(json.error || `Mediator HTTP ${res.status}`);
        err.status = res.status;
        err.code = json.code || "MEDIATOR_ERROR";
        throw err;
      }

      return json;
    } catch (err) {
      if (err.name === "AbortError") {
        const timeoutErr = new Error(
          `Mediator request timed out after ${this.timeoutMs}ms (${path})`,
        );
        timeoutErr.status = 504;
        timeoutErr.code = "MEDIATOR_TIMEOUT";
        throw timeoutErr;
      }
      if (!err.status) {
        err.status = 503;
        err.code = err.code || "MEDIATOR_UNAVAILABLE";
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  inspect(target = this.target, dbConfig = this.dbConfig) {
    return this.call("/inspect-schema", { target, dbConfig });
  }

  sync(schemas, target = this.target, dbConfig = this.dbConfig) {
    return this.call("/sync-schema", { target, dbConfig, schemas });
  }

  // Universal helper — works for ANY Node/Mongoose project (zero hardcoded models)
  syncMongooseModels(
    models = [],
    target = this.target,
    dbConfig = this.dbConfig,
  ) {
    const schemas = {};
    for (const Model of models) {
      const colName = Model?.collection?.name;
      if (!colName) continue;
      const paths = Model?.schema?.paths || {};
      const fields = {};

      for (const [fieldName, schemaType] of Object.entries(paths)) {
        if (fieldName === "__v" || fieldName.includes("$*")) continue;
        const safeName =
          fieldName === "_id"
            ? "_id"
            : fieldName.replace(/[^a-zA-Z0-9_]/g, "_");
        if (!safeName || fields[safeName]) continue;

        if (safeName === "_id") {
          fields._id = { type: "string", primary: true, required: true };
          continue;
        }

        const inst = String(schemaType?.instance || "").toLowerCase();
        let type = "string";
        if (inst === "number") type = "decimal";
        else if (inst === "boolean") type = "boolean";
        else if (inst === "date") type = "date";
        else if (inst === "objectid" || inst === "object id") type = "objectid";
        else if (inst === "array") type = "array";
        else if (inst === "mixed" || inst === "map" || inst === "embedded") {
          type = "json";
        }

        fields[safeName] = {
          type,
          required: Boolean(schemaType?.isRequired),
          unique:
            Boolean(schemaType?.options?.unique) &&
            (type === "string" || type === "decimal"),
        };
      }

      schemas[colName] = { fields };
    }

    return this.sync(schemas, target, dbConfig);
  }

  syncBetween(opts) {
    return this.call("/sync-between-dbs", opts);
  }

  query(resource, action = "list", opts = {}) {
    return this.call("/execute", { resource, action, ...opts });
  }

  // Universal Idempotent Seeder — auto-generates _id & prevents duplicates on MySQL & MongoDB
  async seedResource(
    resource,
    uniqueFields = [],
    records = [],
    { updateIfExists = false } = {},
  ) {
    const report = { inserted: 0, updated: 0, skipped: 0 };

    for (const doc of records) {
      const filters = {};
      for (const field of uniqueFields) {
        if (
          doc[field] !== undefined &&
          doc[field] !== null &&
          doc[field] !== ""
        ) {
          filters[field] = doc[field];
        }
      }

      if (Object.keys(filters).length === 0) {
        report.skipped++;
        continue;
      }

      const existingRes = await this.query(resource, "get", { filters });
      const existing = normalizeResultData("get", existingRes?.data);
      const existingId = String(existing?._id || existing?.id || "").trim();

      if (existing && existingId) {
        if (updateIfExists) {
          await this.query(resource, "update", {
            id: existingId,
            doc,
          });
          report.updated++;
        } else {
          report.skipped++;
        }
        continue;
      }

      // Always ensure a valid 24-char hex _id so MySQL never stores ""
      const docToSave = { ...doc };
      if (!docToSave._id && !docToSave.id) {
        docToSave._id = generateHexId();
      }

      try {
        await this.query(resource, "create", { doc: docToSave });
        report.inserted++;
      } catch (err) {
        if (
          err?.code === 11000 ||
          err?.code === "ER_DUP_ENTRY" ||
          /duplicate/i.test(err.message)
        ) {
          report.skipped++;
        } else {
          throw err;
        }
      }
    }

    return report;
  }
}

export const mediator = new MediatorClient({
  baseUrl: env.mediatorUrl,
  apiKey: env.mediatorApiKey,
  target: env.dbTarget,
  dbConfig: buildDbConfig(env.dbTarget),
  timeoutMs: env.mediatorTimeoutMs,
});

const SCOPED_RESOURCES = new Set([
  "manual-bills",
  "tailoring",
  "alterations",
  "gate-passes",
  "returns",
]);

// Universal query wrapper — drop-in replacement for all controllers
// Auto-falls back to direct .env DB (MongoDB/MySQL) if Mediator is offline or USE_MEDIATOR=false
export async function runQueryWithEnvMediator(
  payload = {},
  locationScope = null,
  userId = null,
) {
  const target = normalizeTarget(payload.target || env.dbTarget);
  const action = String(payload.action || "list").trim();

  const rawFilters = { ...(payload.filters || {}) };
  if (payload.id && !rawFilters._id) {
    rawFilters._id = payload.id;
  }
  if (SCOPED_RESOURCES.has(payload.resource) && Array.isArray(locationScope)) {
    rawFilters.locationId =
      locationScope.length > 0
        ? { op: "in", value: locationScope }
        : { op: "eq", value: "__NONE__" };
  }
  if (payload.resource === "table-prefs" && userId) {
    rawFilters.userId = userId;
  }

  const filters = sanitizeFilters(rawFilters, payload.fromDate, payload.toDate);
  const page = Math.max(1, Number(payload.page || 1));
  const limit = Math.min(500, Math.max(1, Number(payload.limit || 25)));

  // 1. If Mediator is explicitly disabled in .env, run directly on target DB
  if (env.useMediator === false) {
    return runDirectQuery({
      ...payload,
      target,
      action,
      filters,
      page,
      limit,
    });
  }

  // 2. Try Mediator v6 first, fallback to direct DB if unreachable/down/timeout
  try {
    const executed = await mediator.query(payload.resource, action, {
      target,
      dbConfig: payload.dbConfig || buildDbConfig(target),
      id: payload.id ?? null,
      search: String(payload.search || "").trim(),
      searchFields: Array.isArray(payload.searchFields)
        ? payload.searchFields
        : [],
      filters,
      doc: payload.doc ?? null,
      docs: Array.isArray(payload.docs) ? payload.docs : [],
      sortField: payload.sortField || "createdAt",
      sortDir:
        String(payload.sortDir || "desc").toLowerCase() === "asc"
          ? "asc"
          : "desc",
      page,
      limit,
    });

    const data = normalizeResultData(action, executed.data);
    const total =
      typeof executed.total === "number"
        ? executed.total
        : Array.isArray(data)
          ? data.length
          : data
            ? 1
            : 0;

    return {
      engine: "mediator-v6",
      target: executed.target || target,
      data,
      meta: {
        total,
        page,
        limit,
        ...(action === "insertMany"
          ? { inserted: executed.data?.insertedCount ?? total }
          : {}),
      },
    };
  } catch (err) {
    if (
      err.code === "MEDIATOR_UNAVAILABLE" ||
      err.code === "MEDIATOR_TIMEOUT" ||
      err.status >= 502
    ) {
      console.warn(
        `[MEDIATOR DOWN] Falling back to direct ${target} DB (${err.message})`,
      );
      return runDirectQuery({
        ...payload,
        target,
        action,
        filters,
        page,
        limit,
      });
    }
    throw err;
  }
}
