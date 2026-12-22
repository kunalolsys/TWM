import { env } from "../config/env.js";
import { User } from "../models/User.js";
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

async function callExternalMediator(envelope) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    env.queryMediatorTimeoutMs,
  );
  try {
    const headers = { "Content-Type": "application/json" };
    if (env.queryMediatorApiKey) headers["x-api-key"] = env.queryMediatorApiKey;
    const res = await fetch(env.queryMediatorUrl, {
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

  const mediated = await callExternalMediator({
    resource: payload.resource,
    action,
    id: payload.id,
    search: payload.search || "",
    filters,
    doc: payload.doc,
    docs: payload.docs,
    sortField: payload.sortField || "createdAt",
    sortDir: payload.sortDir || "desc",
    page: payload.page || 1,
    limit: payload.limit || 25,
    target,
  });

  if (mediated.target !== "mongodb") {
    return {
      engine: "external-mediator",
      target: mediated.target,
      mediated,
      data: [],
      meta: { total: 0, page: mediated.page || 1, limit: mediated.limit || 25 },
    };
  }

  const mongoFilter = { ...(mediated.filter || {}) };
  if (payload.fromDate || payload.toDate) {
    mongoFilter.createdAt = {};
    if (payload.fromDate)
      mongoFilter.createdAt.$gte = new Date(payload.fromDate);
    if (payload.toDate) mongoFilter.createdAt.$lte = new Date(payload.toDate);
  }

  if (action === "get") {
    let q = payload.id
      ? Model.findById(payload.id)
      : Model.findOne(mongoFilter);
    if (payload.projection) q = q.select(payload.projection);
    if (payload.populate) q = q.populate(payload.populate);
    const doc = await q.lean();
    return {
      engine: "external-mediator",
      target: "mongodb",
      data: doc,
      meta: { total: doc ? 1 : 0, page: 1, limit: 1 },
    };
  }
  if (action === "create") {
    const created = await Model.create(payload.doc || {});
    return {
      engine: "external-mediator",
      target: "mongodb",
      data: created.toObject ? created.toObject() : created,
    };
  }
  if (action === "insertMany") {
    const inserted = await Model.insertMany(payload.docs || []);
    return {
      engine: "external-mediator",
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
    return { engine: "external-mediator", target: "mongodb", data: updated };
  }
  if (action === "delete") {
    const deleted = payload.id
      ? await Model.findByIdAndDelete(payload.id).lean()
      : await Model.findOneAndDelete(mongoFilter).lean();
    return { engine: "external-mediator", target: "mongodb", data: deleted };
  }
  if (action === "count") {
    const total = await Model.countDocuments(mongoFilter);
    return {
      engine: "external-mediator",
      target: "mongodb",
      data: [],
      meta: { total },
    };
  }
  if (action === "distinct" && payload.sortField) {
    const values = await Model.distinct(payload.sortField, mongoFilter);
    return {
      engine: "external-mediator",
      target: "mongodb",
      data: values,
      meta: { total: values.length },
    };
  }

  let q = Model.find(mongoFilter)
    .sort(mediated.sort)
    .skip(mediated.skip)
    .limit(mediated.limit);
  if (payload.projection) q = q.select(payload.projection);
  if (payload.populate) q = q.populate(payload.populate);
  const [rows, total] = await Promise.all([
    q.lean(),
    Model.countDocuments(mongoFilter),
  ]);
  return {
    engine: "external-mediator",
    target: "mongodb",
    data: rows,
    meta: { total, page: mediated.page, limit: mediated.limit },
  };
}
