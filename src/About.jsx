import { useEffect, useState } from "react";
import { useAuth } from "./AuthC";

const API = "http://localhost:3001";

export default function About() {
  const { user, setUser } = useAuth();
  const [p, setP] = useState(null);
  const [err, setErr] = useState(null);
  const [ok, setOk] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        setLoading(true);
        setErr(null);
        const r = await fetch(`${API}/api/profile?userId=${user.id}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Профиль недоступен");
        setP(d);
      } catch (e) {
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.id]);

  const save = async (e) => {
    e.preventDefault();
    if (!user) return;
    setErr(null);
    setOk(null);
    try {
      const r = await fetch(`${API}/api/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          full_name: p.full_name,
          phone: p.phone,
          default_address: p.default_address,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Не удалось обновить профиль");
      setP(d);
      setUser(d); 
      setOk("Сохранено");
    } catch (e) {
      setErr(e.message);
    }
  };

  const changePwd = async (e) => {
    e.preventDefault();
    if (!user) return;
    setErr(null);
    setOk(null);
    const old_password = e.target.old.value.trim();
    const new_password = e.target.new.value.trim();
    if (!old_password || !new_password) return setErr("Заполните оба пароля");
    try {
      const r = await fetch(`${API}/api/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, old_password, new_password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Не удалось изменить пароль");
      setP(d);
      setUser(d);
      setOk("Пароль изменён");
      e.target.reset();
    } catch (e) {
      setErr(e.message);
    }
  };

  if (!user) return <div style={{ padding: 16 }}>Войдите в аккаунт</div>;
  if (loading) return <div style={{ padding: 16 }}>Загрузка…</div>;

  return (
    <div style={{ padding: 16, display: "grid", gap: 16, maxWidth: 560 }}>
      <h2>Профиль</h2>
      <form onSubmit={save} style={{ display: "grid", gap: 12 }}>
        <label>Полное имя<input value={p?.full_name || ""} onChange={(e) => setP({ ...p, full_name: e.target.value })} /> </label>
        <label>
          Телефон
          <input
            value={p?.phone || ""}
            onChange={(e) => setP({ ...p, phone: e.target.value })}
          />
        </label>
        <label>
          Адрес по умолчанию
          <input
            value={p?.default_address || ""}
            onChange={(e) => setP({ ...p, default_address: e.target.value })}
          />
        </label>
        {err && <div style={{ color: "red" }}>{err}</div>}
        {ok && <div style={{ color: "green" }}>{ok}</div>}
        <button type="submit">Сохранить</button>
      </form>

      <form onSubmit={changePwd} style={{ display: "grid", gap: 12 }}>
        <h3>Смена пароля</h3>
        <label>
          Текущий пароль
          <input type="password" name="old" />
        </label>
        <label>
          Новый пароль
          <input type="password" name="new" />
        </label>
        <button type="submit">Изменить пароль</button>
      </form>
    </div>
  );
}


