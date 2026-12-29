import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem("taskflow_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.me();
      setUser(data);
    } catch {
      localStorage.removeItem("taskflow_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    const token = data.access_token || data.token;
    if (!token) {
      throw new Error("Login succeeded, but no access token was returned by the backend.");
    }
    localStorage.setItem("taskflow_token", token);
    if (data.user) {
      setUser(data.user);
    } else {
      await fetchCurrentUser();
    }
    return data;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    const token = data.access_token || data.token;
    if (token) {
      localStorage.setItem("taskflow_token", token);
      if (data.user) {
        setUser(data.user);
      } else {
        await fetchCurrentUser();
      }
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem("taskflow_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
