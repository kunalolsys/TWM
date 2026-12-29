import mongoose from "mongoose";

export function isValidObjectId(id) {
  return typeof id === "string"
    ? /^[0-9a-fA-F]{24}$/.test(id.trim())
    : mongoose.Types.ObjectId.isValid(id);
}

export function buildLocationFilter(locationScope, extraLocationId = null) {
  if (extraLocationId) {
    return isValidObjectId(extraLocationId) ? { locationId: extraLocationId } : {};
  }
  if (Array.isArray(locationScope) && locationScope.length > 0) {
    const validIds = locationScope.filter(isValidObjectId);
    if (validIds.length > 0) return { locationId: { $in: validIds } };
  }
  return {};
}

export function buildDateRangeFilter(fromDate, toDate, field = "createdAt") {
  if (!fromDate && !toDate) return {};
  const range = {};
  if (fromDate) {
    const start = new Date(fromDate);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      range.$gte = start;
    }
  }
  if (toDate) {
    const end = new Date(toDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? { [field]: range } : {};
}

export function buildSearchFilter(search, searchFields = []) {
  const s = String(search || "").trim();
  if (!s || !searchFields.length) return {};
  const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx = new RegExp(escaped, "i");
  return { $or: searchFields.map((f) => ({ [f]: rx })) };
}

export function buildSort(sortField = "createdAt", sortDir = "desc") {
  return { [sortField]: String(sortDir).toLowerCase() === "asc" ? 1 : -1 };
}

export function extractRoleName(role) {
  if (role && typeof role === "object") {
    return role.label || role.name || "";
  }
  if (typeof role === "string" && !isValidObjectId(role)) {
    return role;
  }
  return "";
}
