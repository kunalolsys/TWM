import { apiClient } from "../api/apiClient";

const unwrapList = (res) => {
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

export async function fetchLocationDropdown() {
  const res = await apiClient.get("/locations/dropdown");
  return unwrapList(res).map((loc) => ({
    ...loc,
    value: loc._id || loc.id,
    label: loc.name || loc.code || String(loc._id),
  }));
}

export async function fetchTermDropdown(kind = "item") {
  const res = await apiClient.get(
    `/terms/dropdown?kind=${encodeURIComponent(kind)}`,
  );
  return unwrapList(res).map((t) => ({
    ...t,
    value: t.name,
    label: t.name,
  }));
}

export async function fetchRoleDropdown() {
  const res = await apiClient.get("/roles/dropdown");
  return unwrapList(res).map((r) => ({
    ...r,
    value: r._id || r.id,
    label: r.label || r.name,
  }));
}

export async function fetchUserDropdown(roleId = "") {
  const url = roleId
    ? `/users/dropdown?role=${encodeURIComponent(roleId)}`
    : "/users/dropdown";
  const res = await apiClient.get(url);
  return unwrapList(res).map((u) => ({
    ...u,
    value: u._id || u.id,
    label: u.employeeCode ? `${u.username} (${u.employeeCode})` : u.username,
  }));
}

export async function fetchExpenseHeadDropdown() {
  const res = await apiClient.get("/expense-heads/dropdown");
  return unwrapList(res).map((e) => ({
    ...e,
    value: e._id || e.id,
    label: e.code ? `${e.name} (${e.code})` : e.name,
  }));
}
