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

    // Agar login response mein hi matrix/permissions aa gayi hon to direct use karein
    if (
      inlineUser &&
      (inlineUser.effectivePermissions || inlineUser.permissions)
    ) {
      setUser(inlineUser);
      return inlineUser;
    }

    const me = await apiClient.get("/auth/me", { skipGlobalLoader: true });
    const nextUser = me?.data?.user || me?.user || inlineUser;
    setUser(nextUser);
    return nextUser;
  };

  const roleName =
    typeof user?.role === "object" ? user?.role?.name : user?.role;
  const isSuperadmin = roleName === "superadmin";

  // Supports both new matrix: can("users", "create") and legacy: can("users:create")
  const can = useCallback(
    (moduleName, action = "read") => {
      if (!moduleName) return true;
      if (!user) return false;
      if (isSuperadmin) return true;

      const matrix = user?.effectivePermissions || user?.permissions || {};
      if (matrix && typeof matrix === "object" && !Array.isArray(matrix)) {
        return Boolean(matrix?.[moduleName]?.[action]);
      }

      // Fallback agar koi legacy string array bacha ho
      if (Array.isArray(user?.effectivePerms)) {
        return (
          user.effectivePerms.includes("*") ||
          user.effectivePerms.includes(moduleName)
        );
      }

      return false;
    },
    [user, isSuperadmin],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        booting,
        loading: booting, // PermissionRoute.jsx compatibility
        isSuperadmin,
        permissions: user?.effectivePermissions || user?.permissions || {},
        login,
        logout,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
