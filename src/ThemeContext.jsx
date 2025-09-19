import { createContext, useContext, useMemo, useState, useEffect } from "react";

const ThemeC = createContext({ theme: "light", setTheme: () => {} });
export const useTheme = () => useContext(ThemeC);

export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  useEffect(() => { localStorage.setItem("theme", theme); }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeC.Provider value={value}>{children}</ThemeC.Provider>;
}



