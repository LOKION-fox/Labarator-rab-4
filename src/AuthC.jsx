import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthC = createContext({ user: null, login: () => {}, logout: () => {}, setUser: () => {} });
export const useAuth = () => useContext(AuthC);

const read = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(read());

  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");
  }, [user]);

  useEffect(() => {
    const onStorage = (e) => { if (e.key === "user") setUser(read()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = (u) => setUser(u);
  const logout = () => setUser(null);

  const value = useMemo(() => ({ user, setUser, login, logout }), [user]);
  return <AuthC.Provider value={value}>{children}</AuthC.Provider>;
}
