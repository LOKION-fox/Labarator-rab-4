import { useCart } from "./CartC";
import { useState } from "react";

const API = "http://localhost:3001";
const getUser = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function Cart() {
  const { cart, total, patchQty, removeFromCart, clearCart, reload } = useCart();
  const [address, setAddress] = useState(getUser()?.default_address || "");
  const [date, setDate] = useState("");
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const today = new Date().toISOString().slice(0,10);

  if (!cart?.length) return (
    <div style={{ padding: 16 }}>
      <h2>Корзина</h2>
      <p>Корзина пуста</p>
    </div>
  );

  const order = async () => {
    setMsg(null); setErr(null);
    const u = getUser(); if (!u) return setErr("Сначала войдите");
    if (!address || !date) return setErr("Введите адрес и дату доставки");
    const r = await fetch(`${API}/api/orders`, {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ userId: u.id, address, delivery_date: date })
    });
    const d = await r.json().catch(()=>({}));
    if (!r.ok) return setErr(d.error || "Не удалось оформить заказ");
    setMsg(`Заказ оформлен: №${d.orderId}`);
    await reload();
  };

  const row = { display: "grid", gridTemplateColumns: "64px 1fr auto auto auto", gap: 12, alignItems: "center", borderBottom: "1px solid #eee", padding: "8px 0" };

  return (
    <div style={{ padding: 16 }}>
      <h2>Корзина</h2>
      {cart.map(i => (
        <div key={i.id} style={row}>
          {i.image && <img src={i.image} alt={i.title} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8 }} />}
          <div>
            <div style={{ fontWeight: 600 }}>{i.title}</div>
            <div style={{ opacity:.7, fontSize:12 }}>Возраст: {i.age_months} мес.</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => patchQty(i.id, Math.max(0, i.qty - 1))}>−</button>
            <div>{i.qty}</div>
            <button onClick={() => patchQty(i.id, i.qty + 1)}>+</button>
          </div>
          <div>{(i.price * i.qty).toFixed(2)} ₽</div>
          <button onClick={() => removeFromCart(i.id)}>Удалить</button>
        </div>
      ))}
      <div style={{ textAlign: "right", marginTop: 12, fontWeight: 700 }}>Итого: {Number(total).toFixed(2)} ₽</div>
      <div style={{ display:"grid", gap: 8, maxWidth: 520, marginTop: 12, marginLeft:"auto" }}>
        <label>Адрес доставки
          <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Город, улица, дом, кв." />
        </label>
        <label>Дата доставки
          <input type="date" value={date} onChange={e => setDate(e.target.value)} min={today} />
        </label>
        {err && <div style={{ color:"red" }}>{err}</div>}
        {msg && <div style={{ color:"green" }}>{msg}</div>}
        <div style={{ display:"flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={clearCart}>Очистить</button>
          <button onClick={order}>Оформить заказ</button>
        </div>
      </div>
    </div>
  );
}





