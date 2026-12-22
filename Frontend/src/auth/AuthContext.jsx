import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { apiClient, setAccessToken } from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const logout = useCallback(async () => {
    try {
      await apiClient.post(
        "/auth/logout",
        {},
        { skipGlobalLoader: true, silentError: true },
      );
    } catch {
      // ignore network error on logout
    }
    setAccessToken(null);
    setUser(null);
  }, []);
  const refreshedRef = useRef(false);
  useEffect(() => {
    const onLogout = () => {
      setAccessToken(null);
      setUser(null);
    };
    window.addEventListener("auth:logout", onLogout);

    if (refreshedRef.current)
      return () => window.removeEventListener("auth:logout", onLogout);
    refreshedRef.current = true;

    apiClient
      .post("/auth/refresh", {}, { skipGlobalLoader: true, silentError: true })
      .then((res) => {
        const token = res?.data?.accessToken || res?.accessToken || null;
        if (!token) throw new Error("No session");
        setAccessToken(token);
        return apiClient.get("/auth/me", {
          skipGlobalLoader: true,
          silentError: true,
        });
      })
      .then((me) => {
        setUser(me?.data?.user || me?.user || null);
      })
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setBooting(false));

    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const login = async (credentials) => {
    const res = await apiClient.post("/auth/login", credentials);
    const token = res?.data?.accessToken || res?.accessToken || null;
    setAccessToken(token);
    const inlineUser = res?.data?.user || res?.user || null;
    if (inlineUser && Array.isArray(inlineUser.effectivePerms)) {
      setUser(inlineUser);
      return inlineUser;
    }
    const me = await apiClient.get("/auth/me", { skipGlobalLoader: true });
    const nextUser = me?.data?.user || me?.user || inlineUser;
    setUser(nextUser);
    return nextUser;
  };

  const can = useCallback(
    (perm) => {
      if (!perm) return true;
      if (user?.role === "superadmin" || user?.role === "admin") return true;
      const perms = Array.isArray(user?.effectivePerms)
        ? user.effectivePerms
        : [];
      return perms.includes("*") || perms.includes(perm);
    },
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, booting, login, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
