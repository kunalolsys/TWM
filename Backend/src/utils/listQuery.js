export function parseListQuery(
  query = {},
  {
    defaultSortField = "createdAt",
    defaultSortDir = "desc",
    defaultLimit = 25,
    maxLimit = 500,
    allowedSortFields = [],
    searchFields = [],
  } = {},
) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number(query.limit || defaultLimit)),
  );
  const search = String(query.search || query.q || "").trim();

  const reqSortField = String(query.sortField || query.sortBy || "").trim();
  const sortField =
    reqSortField &&
    (allowedSortFields.length === 0 || allowedSortFields.includes(reqSortField))
      ? reqSortField
      : defaultSortField;

  const rawDir = String(
    query.sortDir || query.sortOrder || defaultSortDir,
  ).toLowerCase();
  const sortDir = rawDir === "asc" ? "asc" : "desc";

  const fromDate = query.fromDate ? String(query.fromDate).trim() : null;
  const toDate = query.toDate ? String(query.toDate).trim() : null;

  return {
    page,
    limit,
    search,
    searchFields,
    sortField,
    sortDir,
    fromDate,
    toDate,
  };
}

export function buildMeta(r, page, limit) {
  const list = Array.isArray(r?.data) ? r.data : [];
  const total = typeof r?.meta?.total === "number" ? r.meta.total : list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page: r?.meta?.page || page,
    limit: r?.meta?.limit || limit,
    totalPages,
  };
}

export function sendListResponse(res, r, page, limit, overrideData = null) {
  const data =
    overrideData !== null ? overrideData : Array.isArray(r?.data) ? r.data : [];
  return res.json({
    ok: true,
    data,
    meta: buildMeta({ ...r, data }, page, limit),
    engine: r?.engine || "mongoose",
    target: r?.target || "mongodb",
  });
}

export function cleanLocationId(raw, fallback = null) {
  if (
    raw === "" ||
    raw === "null" ||
    raw === "undefined" ||
    raw === undefined
  ) {
    return fallback ?? null;
  }
  return raw;
}
