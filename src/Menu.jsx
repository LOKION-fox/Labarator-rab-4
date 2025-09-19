import { Link } from "react-router-dom";
import { useAuth } from "./AuthC";
import { useTheme } from "./ThemeContext";

export default function Menu() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <nav
      style={{
        display: "flex",
        gap: 12,
        padding: 12,
        borderBottom: "1px solid var(--border)",
        alignItems: "center",
        background: "var(--card)",
        color: "var(--text)",
      }}
    >
      <Link to="/">Каталог</Link>
      {user && <Link to="/dashboard">Мои заказы</Link>}
      {user && <Link to="/about">Профиль</Link>}
      <Link to="/cart">Корзина</Link>

      <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
        <button onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}>
          Тема: {theme === "light" ? "☀️" : "🌙"}
        </button>
        {!user ? (
          <Link to="/login">Войти/Регистрация</Link>
        ) : (
          <>
            <span style={{ marginRight: 8 }}>👤 {user.full_name}</span>
            <button onClick={logout}>Выйти</button>
          </>
        )}
      </div>
    </nav>
  );
}



















