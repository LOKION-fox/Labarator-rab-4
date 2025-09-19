import { useEffect, useState } from "react";

const API = "http://localhost:3001";
const getUser = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function Dashboard() {
  const u = getUser();
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      if (!u) return;
      try {
        const r = await fetch(`${API}/api/orders?userId=${u.id}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Не удалось получить заказы");
        setOrders(d);
      } catch (e) { setErr(e.message); }
    })();
  }, [u?.id]);

  if (!u) return <div style={{ padding:16 }}>Войдите в аккаунт</div>;
  if (err) return <div style={{ color:"red", padding:16 }}>Ошибка: {err}</div>;

  return (
    <div style={{ padding: 16, display:"grid", gap: 12 }}>
      <h2>Мои заказы</h2>
      {!orders.length && <div>Заказов пока нет</div>}
      {orders.map(o => (
        <div key={o.id} style={{ border:"1px solid #eee", borderRadius: 8, padding: 12 }}>
          <div><b>№{o.id}</b> — {o.status}, от {new Date(o.created_at).toLocaleString()}</div>
          <div>Доставка: {o.address} ({o.delivery_date})</div>
          <div>Сумма: {Number(o.total_rub).toFixed(2)} ₽</div>
          <div style={{ marginTop: 8 }}>
            {o.items?.map((it, i) => (
              <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr auto auto", gap:8 }}>
                <div>{it.title_snap}</div>
                <div>{it.qty} шт.</div>
                <div>{(it.qty * it.price_rub).toFixed(2)} ₽</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

