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

export function buildMeta(total, page, limit) {
  const safeTotal = typeof total === "number" ? total : 0;
  return {
    total: safeTotal,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(safeTotal / limit)),
  };
}

export function sendListResponse(res, data, total, page, limit) {
  return res.json({
    ok: true,
    data: Array.isArray(data) ? data : [],
    meta: buildMeta(total, page, limit),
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
