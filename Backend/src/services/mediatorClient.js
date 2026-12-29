import crypto from "crypto";
import { env } from "../config/env.js";
import {
  SCOPED_RESOURCES,
  normalizeTarget,
  buildDbConfig,
} from "../config/mediator.config.js";
import { runDirectQuery } from "./directDbAdapter.js";

let mediatorDownUntil = 0;

function sanitizeFilters(rawFilters = {}, fromDate = null, toDate = null) {
  const clean = {};

  for (const [key, val] of Object.entries(rawFilters || {})) {
    if (val === undefined || val === null || val === "") continue;
    if (typeof val === "object" && !Array.isArray(val) && "op" in val) {
      if (val.value === undefined || val.value === null) continue;
      if (Array.isArray(val.value) && val.value.length === 0) continue;
      clean[key] = val;
      continue;
    }
    if (Array.isArray(val) && val.length === 0) continue;
    clean[key] = val;
  }

  // Dono fromDate aur toDate ko ek saath preserve karein
  if (fromDate && toDate) {
    clean.createdAt = { op: "between", value: [fromDate, toDate] };
  } else if (fromDate) {
    clean.createdAt = { op: "gte", value: fromDate };
  } else if (toDate) {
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
          await this.query(resource, "update", { id: existingId, doc });
          report.updated++;
        } else {
          report.skipped++;
        }
        continue;
      }

      const docToSave = { ...doc };
      if (!docToSave._id && !docToSave.id) docToSave._id = generateHexId();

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

// Universal Hybrid Query Runner with Smart Circuit Breaker
export async function runQueryWithEnvMediator(
  payload = {},
  locationScope = null,
  userId = null,
) {
  const target = normalizeTarget(payload.target || env.dbTarget);
  const action = String(payload.action || "list").trim();

  const rawFilters = { ...(payload.filters || {}) };
  if (payload.id && !rawFilters._id) rawFilters._id = payload.id;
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
  const search = String(payload.search || "").trim();
  const searchFields = Array.isArray(payload.searchFields)
    ? payload.searchFields
    : [];
  const sortField = payload.sortField || "createdAt";
  const sortDir =
    String(payload.sortDir || "desc").toLowerCase() === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(payload.page || 1));
  const limit = Math.min(500, Math.max(1, Number(payload.limit || 25)));

  // Fast path: Mediator disabled in .env OR in cooldown after being unreachable
  if (env.useMediator === false || Date.now() < mediatorDownUntil) {
    return runDirectQuery({
      ...payload,
      target,
      action,
      search,
      searchFields,
      filters,
      sortField,
      sortDir,
      page,
      limit,
    });
  }

  try {
    const executed = await mediator.query(payload.resource, action, {
      target,
      dbConfig: payload.dbConfig || buildDbConfig(target),
      id: payload.id ?? null,
      search,
      searchFields,
      filters,
      doc: payload.doc ?? null,
      docs: Array.isArray(payload.docs) ? payload.docs : [],
      sortField,
      sortDir,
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
        totalPages: Math.max(1, Math.ceil(total / limit)),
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
      mediatorDownUntil = Date.now() + env.mediatorRetryCooldownMs;
      console.warn(
        `[MEDIATOR DOWN] Switching to direct ${target} DB for ${Math.round(
          env.mediatorRetryCooldownMs / 1000,
        )}s (${err.message})`,
      );
      return runDirectQuery({
        ...payload,
        target,
        action,
        search,
        searchFields,
        filters,
        sortField,
        sortDir,
        page,
        limit,
      });
    }
    throw err;
  }
}
