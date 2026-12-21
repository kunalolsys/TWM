import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../api/apiClient";

export function useQueryResource(url, params = {}, deps = []) {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 25 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (!url) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get(url, { params, signal: controller.signal, skipGlobalLoader: true });
      setData(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      if (err.name !== "CanceledError") setError(err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, JSON.stringify(params), ...deps]);

  useEffect(() => {
    fetchData();
    return () => abortRef.current?.abort();
  }, [fetchData]);

  return { data, meta, loading, error, refresh: fetchData };
}
