import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function handleLogout() {
      setUser(null);
    }
    window.addEventListener("logout", handleLogout);

    if (localStorage.getItem("token")) {
      apiFetch("/auth/me")
        .then((data) => setUser(data))
        .catch(() => setUser(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => window.removeEventListener("logout", handleLogout);
  }, []);

  async function login(values) {
    const data = await apiFetch("/auth/login", { method: "POST", body: values });
    localStorage.setItem("token", data.token);
    setUser(data.user);
  }

  async function register(values) {
    const data = await apiFetch("/auth/register", { method: "POST", body: values });
    localStorage.setItem("token", data.token);
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  const isAdmin = user?.role === "ADMIN";

  return (
    <AuthContext.Provider value={{ user, setUser, loading, isAdmin, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
