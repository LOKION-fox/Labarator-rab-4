import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

const API = "http://localhost:3001";
const getUser = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function Home() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const navigate = useNavigate();
  const user = getUser();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const r = await fetch(`${API}/api/services`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Каталог недоступен");
        setList(d);
      } catch (e) { setErr(e.message); }
      finally { setLoading(false); }
    })();
  }, []);

  const addToCart = async (s) => {
    if (!user) return navigate("/login");
    const r = await fetch(`${API}/api/cart/items`, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ userId: user.id, serviceId: s.id, qty: 1 })
    });
    if (!r.ok) alert("Ошибка добавления в корзину");
    else navigate("/cart");
  };

  if (loading) return <div>Загрузка…</div>;
  if (err) return <div style={{ color: "red" }}>Ошибка: {err}</div>;

  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 };
  const card = { border: "1px solid #ddd", borderRadius: 12, padding: 12, display: "flex", gap: 8, flexDirection: "column" };
  const img = { width: "100%", height: 160, objectFit: "cover", borderRadius: 8 };

  return (
    <div style={{ padding: 16 }}>
      <h1>Магазин животных</h1>
      <div style={grid}>
        {list.map(x => (
          <div key={x.id} style={card}>
            {x.image_url && <img src={x.image_url} alt={x.title} style={img} />}
            <Link to={`/product/${x.id}`} style={{ fontWeight: 700 }}>{x.title}</Link>
            <div>Категория: {x.category || "—"}</div>
            <div>Возраст: {x.age_months} мес.</div>
            <div>Цена: {Number(x.price_rub).toFixed(2)} ₽</div>
            <div>Рейтинг: {Number(x.rating_avg).toFixed(2)} ({x.rating_count})</div>
            <button onClick={() => addToCart(x)}>В корзину</button>
          </div>
        ))}
      </div>
    </div>
  );
}


