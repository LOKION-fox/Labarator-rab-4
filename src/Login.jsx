import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthC";

const API = "http://localhost:3001";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [full_name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const { login } = useAuth();
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try {
      setLoading(true);
      if (mode === "login") {
        if (!email || !pwd) throw new Error("Введите email и пароль");
        const r = await fetch(`${API}/api/auth/login`, {
          method:"POST", headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ email, password: pwd })
        });
        const d = await r.json(); if (!r.ok) throw new Error(d.error || "Ошибка авторизации");
        login(d.user);
        nav("/");
      } else {
        if (!full_name || !email || !pwd) throw new Error("Имя, email и пароль обязательны");
        const r = await fetch(`${API}/api/auth/register`, {
          method:"POST", headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ full_name, email, password: pwd, phone })
        });
        const d = await r.json(); if (!r.ok) throw new Error(d.error || "Ошибка регистрации");
        login(d.user);
        nav("/");
      }
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };
  return (
    <div style={{ maxWidth: 420, margin: "40px auto" }}>
      <div style={{ display:"flex", gap: 12, marginBottom: 12 }}>
        <button onClick={() => setMode("login")} disabled={mode==="login"}>Вход</button>
        <button onClick={() => setMode("register")} disabled={mode==="register"}>Регистрация</button>
      </div>
      <h2>{mode === "login" ? "Вход" : "Регистрация"}</h2>
      <form onSubmit={submit} style={{ display:"grid", gap: 12 }}>
        {mode === "register" && (
          <>
            <label>Полное имя <input value={full_name} onChange={e => setName(e.target.value)} /></label>
            <label>Телефон <input value={phone} onChange={e => setPhone(e.target.value)} /></label>
          </>
        )}
        <label>Email <input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Пароль <input type="password" value={pwd} onChange={e => setPwd(e.target.value)} /></label>
        {err && <div style={{ color:"red" }}>{err}</div>}
        <button type="submit" disabled={loading}>
          {loading ? "Отправка…" : (mode === "login" ? "Войти" : "Зарегистрироваться")}
        </button>
      </form>
    </div>
  );
}


