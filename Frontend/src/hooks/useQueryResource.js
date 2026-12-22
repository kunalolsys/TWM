import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../api/apiClient";

export function useQueryResource(url, params = {}, deps = []) {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 25 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const serializedParams = JSON.stringify(params || {});

  const fetchData = useCallback(async () => {
    if (!url) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const parsedParams = JSON.parse(serializedParams);
      const res = await apiClient.get(url, {
        params: parsedParams,
        signal: controller.signal,
        skipGlobalLoader: true,
        silentError: true,
      });
      const rows = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];
      setData(rows);
      if (res?.meta) {
        setMeta({
          total: Number(res.meta.total ?? rows.length),
          page: Number(res.meta.page ?? parsedParams.page ?? 1),
          limit: Number(res.meta.limit ?? parsedParams.limit ?? 25),
        });
      } else {
        setMeta({
          total: rows.length,
          page: Number(parsedParams.page || 1),
          limit: Number(parsedParams.limit || 25),
        });
      }
    } catch (err) {
      if (err?.code !== "ERR_CANCELED" && err?.name !== "CanceledError") {
        setError(err);
        setData([]);
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, serializedParams, ...deps]);

  useEffect(() => {
    fetchData();
    return () => abortRef.current?.abort();
  }, [fetchData]);

  return { data, meta, loading, error, refresh: fetchData };
}
