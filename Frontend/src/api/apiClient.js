import axios from "axios";
import { toast } from "sonner";

let accessToken = null;
let refreshPromise = null;
let activeBranchId = "all";
try {
  activeBranchId = localStorage.getItem("himaira_branch_id") || "all";
} catch {
  activeBranchId = "all";
}

const loadingListeners = new Set();
let activeRequests = 0;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const getAccessToken = () => accessToken;

export const setActiveBranchId = (id) => {
  activeBranchId = id || "all";
  try {
    localStorage.setItem("himaira_branch_id", activeBranchId);
  } catch {
    // ignore storage quota errors
  }
};

export const getActiveBranchId = () => activeBranchId;

export const subscribeLoading = (fn) => {
  loadingListeners.add(fn);
  return () => loadingListeners.delete(fn);
};

const emitLoading = () => {
  const busy = activeRequests > 0;
  loadingListeners.forEach((fn) => fn(busy));
};

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  if (!config.skipGlobalLoader) {
    activeRequests += 1;
    emitLoading();
  }
  config.headers = config.headers || {};
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (
    activeBranchId &&
    activeBranchId !== "all" &&
    !config.disableBranchScope
  ) {
    config.params = { ...(config.params || {}), locationId: activeBranchId };
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (!response.config?.skipGlobalLoader) {
      activeRequests = Math.max(0, activeRequests - 1);
      emitLoading();
    }
    if (response.config?.responseType === "blob") {
      return response.data;
    }
    return response.data;
  },
  async (error) => {
    const cfg = error.config || {};
    if (!cfg.skipGlobalLoader) {
      activeRequests = Math.max(0, activeRequests - 1);
      emitLoading();
    }

    if (error.code === "ERR_CANCELED" || error.name === "CanceledError") {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    if (
      status === 401 &&
      !cfg._retry &&
      !String(cfg.url || "").includes("/auth/refresh") &&
      !String(cfg.url || "").includes("/auth/login")
    ) {
      cfg._retry = true;
      refreshPromise =
        refreshPromise ||
        apiClient
          .post(
            "/auth/refresh",
            {},
            { skipGlobalLoader: true, silentError: true },
          )
          .then((r) => {
            const next = r?.data?.accessToken || r?.accessToken || null;
            setAccessToken(next);
            return next;
          })
          .finally(() => {
            refreshPromise = null;
          });

      try {
        const nextToken = await refreshPromise;
        if (nextToken) {
          cfg.headers = {
            ...(cfg.headers || {}),
            Authorization: `Bearer ${nextToken}`,
          };
          return apiClient(cfg);
        }
      } catch {
        window.dispatchEvent(new Event("auth:logout"));
      }
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Request failed";

    if (!cfg.silentError) {
      toast.error(message);
    }

    return Promise.reject({
      status,
      message,
      name: error.name,
      code: error.response?.data?.code || "API_ERROR",
    });
  },
);
