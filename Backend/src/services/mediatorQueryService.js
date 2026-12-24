import { env } from "../config/env.js";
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

const RESOURCE_MODELS = {
  users: User,
  roles: Role,
  locations: Location,
  terms: Term,
  "expense-heads": ExpenseHead,
  "table-prefs": TablePreference,
  "manual-bills": ManualBill,
  tailoring: TailoringOrder,
  alterations: AlterationOrder,
  "gate-passes": GatePass,
  returns: ReturnArticle,
  "compare-bills": ReconciliationRow,
};

const SCOPED_RESOURCES = new Set([
  "manual-bills",
  "tailoring",
  "alterations",
  "gate-passes",
  "returns",
]);

function buildDynamicDbConfig(target) {
  if (target === "mysql" || target === "sql") {
    return {
      host: env.mysqlHost,
      port: env.mysqlPort,
      user: env.mysqlUser,
      password: env.mysqlPassword,
      database: env.mysqlDb,
    };
  }
  return {
    uri: env.mongoUri,
    dbName: env.mongoDbName,
  };
}

function buildDirectFilter(filters = {}, search = "", Model = null) {
  const mongoFilter = {};

  for (const [key, val] of Object.entries(filters || {})) {
    if (val === undefined || val === null || val === "") continue;

    if (typeof val === "object" && !Array.isArray(val) && "op" in val) {
      const { op, value } = val;
      if (op === "in")
        mongoFilter[key] = { $in: Array.isArray(value) ? value : [value] };
      else if (op === "nin")
        mongoFilter[key] = { $nin: Array.isArray(value) ? value : [value] };
      else if (op === "ne") mongoFilter[key] = { $ne: value };
      else if (op === "eq") mongoFilter[key] = value;
      else if (op === "gt") mongoFilter[key] = { $gt: value };
      else if (op === "gte") mongoFilter[key] = { $gte: value };
      else if (op === "lt") mongoFilter[key] = { $lt: value };
      else if (op === "lte") mongoFilter[key] = { $lte: value };
      else if (op === "contains" && typeof value === "string") {
        mongoFilter[key] = { $regex: value, $options: "i" };
      } else {
        mongoFilter[key] = value;
      }
    } else {
      mongoFilter[key] = val;
    }
  }

  const trimmedSearch = String(search || "").trim();
  if (trimmedSearch && Model?.schema?.paths) {
    const regex = new RegExp(
      trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    const stringFields = Object.entries(Model.schema.paths)
      .filter(
        ([field, schemaType]) =>
          schemaType.instance === "String" && !field.startsWith("_"),
      )
      .map(([field]) => ({ [field]: regex }));

    if (stringFields.length > 0) {
      if (mongoFilter.$or) {
        mongoFilter.$and = [{ $or: mongoFilter.$or }, { $or: stringFields }];
        delete mongoFilter.$or;
      } else {
        mongoFilter.$or = stringFields;
      }
    }
  }

  return mongoFilter;
}

async function callExternalMediator(url, envelope) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    env.queryMediatorTimeoutMs,
  );
  try {
    const headers = { "Content-Type": "application/json" };
    if (env.queryMediatorApiKey) headers["x-api-key"] = env.queryMediatorApiKey;
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(envelope),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `Mediator HTTP ${res.status}`);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

export async function runQueryWithEnvMediator(
  payload,
  locationScope = null,
  userId = null,
) {
  const Model = RESOURCE_MODELS[payload.resource];
  if (!Model) return null;

  const target = (payload.target || env.queryMediatorTarget).toLowerCase();
  if (env.queryMediatorVerifyEnv && target !== env.queryMediatorTarget) {
    const err = new Error(
      `Target '${target}' mismatch with env '${env.queryMediatorTarget}'`,
    );
    err.status = 403;
    throw err;
  }

  const action = payload.action || "list";
  const filters = { ...(payload.filters || {}) };
  if (payload.id && !filters._id) filters._id = payload.id;
  if (SCOPED_RESOURCES.has(payload.resource) && Array.isArray(locationScope)) {
    filters.locationId = { op: "in", value: locationScope };
  }
  if (payload.resource === "table-prefs" && userId) {
    filters.userId = userId;
  }

  // Array format for stateless mediator v5-prod
  const filtersArray = [];
  for (const [field, raw] of Object.entries(filters)) {
    if (raw === undefined || raw === null || raw === "") continue;
    if (typeof raw === "object" && !Array.isArray(raw) && "op" in raw) {
      filtersArray.push({ field, op: raw.op, value: raw.value });
    } else if (Array.isArray(raw)) {
      filtersArray.push({ field, op: "in", value: raw });
    } else {
      filtersArray.push({ field, op: "eq", value: raw });
    }
  }
  if (payload.fromDate) {
    filtersArray.push({
      field: "createdAt",
      op: "gte",
      value: payload.fromDate,
    });
  }
  if (payload.toDate) {
    filtersArray.push({ field: "createdAt", op: "lte", value: payload.toDate });
  }

  const page = Math.max(1, Number(payload.page || 1));
  const limit = Math.max(1, Number(payload.limit || 25));
  const skip = (page - 1) * limit;
  const sortDir =
    String(payload.sortDir || "desc").toLowerCase() === "asc" ? 1 : -1;
  const sortObj = { [payload.sortField || "createdAt"]: sortDir };

  let engine = "direct-mongoose";
  let mediated = null;
  let mongoFilter = null;

  if (env.useMediator) {
    const envelope = {
      resource: payload.resource,
      action,
      id: payload.id,
      search: payload.search || "",
      filters: filtersArray,
      doc: payload.doc,
      docs: payload.docs,
      sortField: payload.sortField || "createdAt",
      sortDir: payload.sortDir || "desc",
      page,
      limit,
      target,
      dbConfig: payload.dbConfig || buildDynamicDbConfig(target),
    };

    try {
      if (env.queryMediatorMode === "execute" && target !== "rest") {
        const executed = await callExternalMediator(
          env.queryMediatorExecuteUrl,
          envelope,
        );
        const rows = executed.data ?? [];
        const total =
          executed.total ?? (Array.isArray(rows) ? rows.length : rows ? 1 : 0);

        return {
          engine: "external-mediator-v4",
          target: executed.target || target,
          data: rows,
          meta: {
            total,
            page,
            limit,
            ...(action === "insertMany"
              ? { inserted: rows.insertedCount ?? total }
              : {}),
          },
        };
      }

      mediated = await callExternalMediator(env.queryMediatorUrl, envelope);
      if (mediated.target !== "mongodb") {
        return {
          engine: "external-mediator",
          target: mediated.target,
          mediated,
          data: [],
          meta: {
            total: 0,
            page: mediated.page || page,
            limit: mediated.limit || limit,
          },
        };
      }

      engine = "external-mediator";
      mongoFilter = { ...(mediated.filter || {}) };
    } catch (err) {
      const mediatorErr = new Error(
        `Mediator service unavailable (${payload.resource}.${action}): ${err.message}`,
      );
      mediatorErr.status = 503;
      mediatorErr.code = "MEDIATOR_UNAVAILABLE";
      throw mediatorErr;
    }
  } else {
    mongoFilter = buildDirectFilter(filters, payload.search, Model);
  }

  if (payload.fromDate || payload.toDate) {
    mongoFilter.createdAt = {
      ...(typeof mongoFilter.createdAt === "object" &&
      mongoFilter.createdAt !== null
        ? mongoFilter.createdAt
        : {}),
    };
    if (payload.fromDate)
      mongoFilter.createdAt.$gte = new Date(payload.fromDate);
    if (payload.toDate) mongoFilter.createdAt.$lte = new Date(payload.toDate);
  }

  const finalSort = mediated?.sort || sortObj;
  const finalSkip = mediated?.skip ?? skip;
  const finalLimit = mediated?.limit ?? limit;
  const finalPage = mediated?.page ?? page;

  if (action === "get") {
    let q = payload.id
      ? Model.findById(payload.id)
      : Model.findOne(mongoFilter);
    if (payload.projection) q = q.select(payload.projection);
    if (payload.populate) q = q.populate(payload.populate);
    const doc = await q.lean();
    return {
      engine,
      target: "mongodb",
      data: doc,
      meta: { total: doc ? 1 : 0, page: 1, limit: 1 },
    };
  }
  if (action === "create") {
    const created = await Model.create(payload.doc || {});
    return {
      engine,
      target: "mongodb",
      data: created.toObject ? created.toObject() : created,
    };
  }
  if (action === "insertMany") {
    const inserted = await Model.insertMany(payload.docs || []);
    return {
      engine,
      target: "mongodb",
      data: inserted,
      meta: { inserted: inserted.length },
    };
  }
  if (action === "update") {
    const updated = payload.id
      ? await Model.findByIdAndUpdate(
          payload.id,
          { $set: payload.doc || {} },
          { new: true },
        ).lean()
      : await Model.findOneAndUpdate(
          mongoFilter,
          { $set: payload.doc || {} },
          { new: true },
        ).lean();
    return { engine, target: "mongodb", data: updated };
  }
  if (action === "delete") {
    const deleted = payload.id
      ? await Model.findByIdAndDelete(payload.id).lean()
      : await Model.findOneAndDelete(mongoFilter).lean();
    return { engine, target: "mongodb", data: deleted };
  }
  if (action === "count") {
    const total = await Model.countDocuments(mongoFilter);
    return {
      engine,
      target: "mongodb",
      data: [],
      meta: { total },
    };
  }
  if (action === "distinct" && payload.sortField) {
    const values = await Model.distinct(payload.sortField, mongoFilter);
    return {
      engine,
      target: "mongodb",
      data: values,
      meta: { total: values.length },
    };
  }

  let q = Model.find(mongoFilter)
    .sort(finalSort)
    .skip(finalSkip)
    .limit(finalLimit);
  if (payload.projection) q = q.select(payload.projection);
  if (payload.populate) q = q.populate(payload.populate);
  const [rows, total] = await Promise.all([
    q.lean(),
    Model.countDocuments(mongoFilter),
  ]);
  return {
    engine,
    target: "mongodb",
    data: rows,
    meta: { total, page: finalPage, limit: finalLimit },
  };
}

// =========================================================================
// Universal Mediator v5-prod: Cross-Stack Schema Export & Sync Helpers
// =========================================================================
function mapMongooseTypeToNeutral(schemaType) {
  const inst = String(schemaType?.instance || "").toLowerCase();
  if (inst === "number") return "decimal";
  if (inst === "boolean") return "boolean";
  if (inst === "date") return "date";
  if (inst === "objectid" || inst === "object id") return "objectid";
  if (inst === "array") return "array";
  if (inst === "mixed" || inst === "map" || inst === "embedded") return "json";
  return "string";
}

export function buildNeutralSchemasFromModels() {
  const schemas = {};
  for (const [resource, Model] of Object.entries(RESOURCE_MODELS)) {
    const colName = Model?.collection?.name || resource;
    const paths = Model?.schema?.paths || {};
    const fields = {};

    for (const [fieldName, schemaType] of Object.entries(paths)) {
      if (fieldName === "__v" || fieldName.includes("$*")) continue;

      const safeName =
        fieldName === "_id" ? "_id" : fieldName.replace(/[^a-zA-Z0-9_]/g, "_");
      if (!safeName || fields[safeName]) continue;

      if (safeName === "_id") {
        fields._id = { type: "string", primary: true, required: true };
        continue;
      }

      const neutralType = mapMongooseTypeToNeutral(schemaType);
      // MySQL does not allow UNIQUE constraint on JSON/array/object fields
      const canBeUnique =
        Boolean(schemaType?.options?.unique) &&
        (neutralType === "string" || neutralType === "decimal");

      fields[safeName] = {
        type: neutralType,
        required: Boolean(schemaType?.isRequired),
        unique: canBeUnique,
      };
    }

    schemas[colName] = { fields };
  }
  return schemas;
}

export async function inspectSchemaViaMediator(
  target = env.queryMediatorTarget,
  dbConfig = null,
) {
  const normTarget = String(target || env.queryMediatorTarget).toLowerCase();
  return callExternalMediator(env.queryMediatorInspectSchemaUrl, {
    target: normTarget,
    dbConfig: dbConfig || buildDynamicDbConfig(normTarget),
  });
}

export async function syncProjectSchemasToMediator(
  target = env.queryMediatorTarget,
  dbConfig = null,
) {
  const normTarget = String(target || env.queryMediatorTarget).toLowerCase();
  return callExternalMediator(env.queryMediatorSyncSchemaUrl, {
    target: normTarget,
    dbConfig: dbConfig || buildDynamicDbConfig(normTarget),
    schemas: buildNeutralSchemasFromModels(),
  });
}

export async function syncBetweenDbsViaMediator({
  sourceTarget,
  sourceDbConfig,
  destTarget,
  destDbConfig,
  tableMap = {},
}) {
  return callExternalMediator(env.queryMediatorSyncBetweenDbsUrl, {
    sourceTarget,
    sourceDbConfig,
    destTarget,
    destDbConfig,
    tableMap,
  });
}
