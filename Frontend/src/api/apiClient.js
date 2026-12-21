import axios from "axios";
import { toast } from "sonner";

let accessToken = null;
let refreshPromise = null;
const loadingListeners = new Set();
let activeRequests = 0;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const subscribeLoading = (listener) => {
  loadingListeners.add(listener);
  return () => loadingListeners.delete(listener);
};

const emitLoading = () => {
  const busy = activeRequests > 0;
  loadingListeners.forEach((fn) => fn(busy));
};

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  if (!config.skipGlobalLoader) {
    activeRequests += 1;
    emitLoading();
  }
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (!response.config.skipGlobalLoader) {
      activeRequests = Math.max(0, activeRequests - 1);
      emitLoading();
    }
    return response.data;
  },
  async (error) => {
    const cfg = error.config || {};
    if (!cfg.skipGlobalLoader) {
      activeRequests = Math.max(0, activeRequests - 1);
      emitLoading();
    }

    const status = error.response?.status;
    if (status === 401 && !cfg._retry && !cfg.url?.includes("/auth/refresh")) {
      cfg._retry = true;
      refreshPromise =
        refreshPromise ||
        apiClient
          .post("/auth/refresh", {}, { skipGlobalLoader: true, silentError: true })
          .then((r) => {
            setAccessToken(r.data.accessToken);
            return r.data.accessToken;
          })
          .finally(() => {
            refreshPromise = null;
          });
      try {
        const nextToken = await refreshPromise;
        cfg.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(cfg);
      } catch {
        window.dispatchEvent(new Event("auth:logout"));
      }
    }

    const message = error.response?.data?.message || error.message || "Request failed";
    if (!cfg.silentError) toast.error(message);
    return Promise.reject({ status, message, code: error.response?.data?.code || "API_ERROR" });
  }
);
