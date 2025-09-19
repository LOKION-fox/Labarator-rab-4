import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { addReview } from "./reviews"; 

const API = "http://localhost:3001";
const getUser = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function Product() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const user = getUser();

  const reload = async () => {
    const r = await fetch(`${API}/api/services/${id}`);
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Не удалось получить товар");
    setData(d);
  };

  useEffect(() => {
    (async () => { try { await reload(); } catch (e) { setErr(e.message); } })();
  }, [id]);

  const addToCart = async () => {
    if (!user) return alert("Сначала войдите");
    const r = await fetch(`${API}/api/cart/items`, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ userId: user.id, serviceId: data.service.id, qty: 1 })
    });
    if (!r.ok) alert("Не удалось добавить");
    else alert("Добавлено в корзину");
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return alert("Сначала войдите");
    try {
      await addReview({ userId: user.id, serviceId: data.service.id, rating: Number(rating), comment });
      await reload();
      setComment(""); setRating(5);
    } catch (e) { alert(e.message || "Ошибка отзыва"); }
  };

  if (err) return <div style={{ color:"red" }}>Ошибка: {err}</div>;
  if (!data) return <div>Загрузка…</div>;

  const { service, reviews } = data;

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16 }}>
        {service.image_url && <img src={service.image_url} alt={service.title} style={{ width: 280, borderRadius: 12 }} />}
        <div>
          <h2>{service.title}</h2>
          <div>Категория: {service.category || "—"}</div>
          <div>Возраст: {service.age_months} мес.</div>
          <div>Цена: {Number(service.price_rub).toFixed(2)} ₽</div>
          <p style={{ opacity: .85 }}>{service.description}</p>
          <button onClick={addToCart}>В корзину</button>
        </div>
      </div>

      <h3>Отзывы</h3>
      {(!reviews || reviews.length === 0) && <div>Пока нет отзывов</div>}
      <div style={{ display:"grid", gap: 8 }}>
        {reviews?.map(r => (
          <div key={r.id} style={{ border:"1px solid #eee", padding: 12, borderRadius: 8 }}>
            <div style={{ fontWeight: 600 }}>{r.full_name}</div>
            <div>Оценка: {r.rating}</div>
            <div style={{ opacity: .85 }}>{r.comment || "—"}</div>
          </div>
        ))}
      </div>

      {user ? (
        <form onSubmit={submitReview} style={{ display:"grid", gap: 8, maxWidth: 480 }}>
          <h4>Оставить отзыв</h4>
          <label>Оценка
            <input type="number" min="1" max="5" value={rating} onChange={e => setRating(e.target.value)} />
          </label>
          <label>Комментарий
            <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} />
          </label>
          <button type="submit">Отправить</button>
        </form>
      ) : (
        <div>Чтобы оставить отзыв, войдите в аккаунт.</div>
      )}
    </div>
  );
}
