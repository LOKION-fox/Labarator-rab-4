import { useEffect } from "react";
import { useTheme } from "./ThemeContext";

export default function GlobalStyle() {
  const { theme } = useTheme();

  useEffect(() => {
    const r = document.documentElement; 
    r.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <style>{`
      :root {
        --bg: #ffffff;
        --text: #111111;
        --card: #f7f7f7;
        --border: #e5e5e5;
        --btn-bg: #efefef;
        --btn-text: #111111;
        --link: #1f6feb;
      }
      html[data-theme="dark"] {
        --bg: #0e1116;
        --text: #e6edf3;
        --card: #151b23;
        --border: #2d333b;
        --btn-bg: #1f242d;
        --btn-text: #e6edf3;
        --link: #79c0ff;
      }
      html, body, #root { height: 100%; }
      body { margin:0; background: var(--bg); color: var(--text); }
      a { color: var(--link); text-decoration: none; }
      button, input, select, textarea {
        font: inherit; color: var(--text); background: var(--btn-bg); border: 1px solid var(--border);
        border-radius: 8px; padding: 6px 10px;
      }
      input, select, textarea { background: var(--bg); }
      .app { min-height: 100vh; display:flex; flex-direction:column; }
      .page { flex: 1; }
      .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; }
    `}</style>
  );
}




