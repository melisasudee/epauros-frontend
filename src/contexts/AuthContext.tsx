import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import { clearToken, decodeToken, getToken, setToken } from "../lib/auth";

export type Role = "ADMIN" | "MEMBER" | "UNKNOWN";

export type User = {
  id?: number;
  name?: string;
  email?: string;
  role?: Role;
};

type AuthContextValue = {
  token: string | null;
  user: User | null;
  role: Role;
  loading: boolean;
  login: (email: string, password: string) => Promise<Role>;
  register: (name: string, email: string, password: string) => Promise<Role>;
  logout: () => void;
  refresh: () => Promise<Role>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function roleFromPayload(payload: Record<string, any> | null): Role {
  const raw = payload?.role ?? payload?.roles ?? payload?.userRole;
  if (Array.isArray(raw)) {
    return raw.includes("ADMIN") ? "ADMIN" : raw.length ? "MEMBER" : "UNKNOWN";
  }
  if (raw === "ADMIN") return "ADMIN";
  if (raw === "MEMBER" || raw === "DEVELOPER" || raw === "PROJECT_MANAGER") return "MEMBER";
  return "UNKNOWN";
}

function normalizeRole(role?: string | null): Role {
  if (role === "ADMIN") return "ADMIN";
  if (role === "MEMBER" || role === "DEVELOPER" || role === "PROJECT_MANAGER") return "MEMBER";
  return "UNKNOWN";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>("UNKNOWN");
  const [loading, setLoading] = useState(true);

  async function refresh(): Promise<Role> {
    const stored = getToken();
    if (!stored) {
      setUser(null);
      setRole("UNKNOWN");
      setTokenState(null);
      setLoading(false);
      return "UNKNOWN";
    }

    setLoading(true);
    const payload = decodeToken(stored);
    const tokenRole = roleFromPayload(payload);

    try {
      const res = await api.get("/users/me");
      const nextRole = normalizeRole(res.data?.role) ?? tokenRole;
      setUser(res.data ?? null);
      setRole(nextRole);
      setTokenState(stored);
      return nextRole;
    } catch {
      const fallbackUser: User | null = payload
        ? { id: payload.sub ?? payload.id, email: payload.email, name: payload.name, role: tokenRole }
        : null;
      setUser(fallbackUser);
      setRole(tokenRole);
      setTokenState(stored);
      return tokenRole;
    } finally {
      setLoading(false);
    }
  }

  async function login(email: string, password: string) {
    const res = await api.post("/auth/login", { email, password });
    const newToken = res.data?.access_token ?? res.data?.token;
    if (!newToken) throw new Error("Missing access token");
    setToken(newToken);
    setTokenState(newToken);
    return await refresh();
  }

  async function register(name: string, email: string, password: string) {
    const res = await api.post("/auth/register", { name, email, password });
    const newToken = res.data?.access_token ?? res.data?.token;
    if (!newToken) throw new Error("Missing access token");
    setToken(newToken);
    setTokenState(newToken);
    return await refresh();
  }

  function logout() {
    clearToken();
    setTokenState(null);
    setUser(null);
    setRole("UNKNOWN");
  }

  useEffect(() => {
    refresh();
  }, []);

  const value = useMemo(
    () => ({ token, user, role, loading, login, register, logout, refresh }),
    [token, user, role, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
