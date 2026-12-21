import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiClient, setAccessToken } from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout", {}, { skipGlobalLoader: true, silentError: true });
    } catch {
      // ignore network errors on logout
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onLogout = () => {
      setAccessToken(null);
      setUser(null);
    };
    window.addEventListener("auth:logout", onLogout);

    apiClient
      .post("/auth/refresh", {}, { skipGlobalLoader: true, silentError: true })
      .then((res) => {
        setAccessToken(res.data.accessToken);
        return apiClient.get("/auth/me", { skipGlobalLoader: true, silentError: true });
      })
      .then((me) => setUser(me.data.user))
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setBooting(false));

    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const login = async (credentials) => {
    const res = await apiClient.post("/auth/login", credentials);
    setAccessToken(res.data.accessToken);
    const me = await apiClient.get("/auth/me", { skipGlobalLoader: true });
    setUser(me.data.user);
    return me.data.user;
  };

  const can = (perm) => {
    const perms = user?.effectivePerms || [];
    return !perm || perms.includes("*") || perms.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, booting, login, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
