const API = "http://localhost:3001";

export async function addReview({ userId, serviceId, rating, comment }) {
  const r = await fetch(`${API}/api/reviews`, {
    method: "POST",
    headers: { "Content-Type":"application/json" },
    body: JSON.stringify({ userId, serviceId, rating, comment })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Не удалось оставить отзыв");
  return d;
}

export default function ReviewsForm({ userId, serviceId, onSent }) {
  async function onSubmit(e) {
    e.preventDefault();
    const rating = Number(e.target.rating.value);
    const comment = e.target.comment.value;
    await addReview({ userId, serviceId, rating, comment });
    onSent?.();
    e.target.reset();
  }
  return (
    <form onSubmit={onSubmit} style={{ display:"grid", gap: 8 }}>
      <label>Оценка <input name="rating" type="number" min="1" max="5" defaultValue={5} /></label>
      <label>Комментарий <textarea name="comment" rows={3} /></label>
      <button type="submit">Отправить</button>
    </form>
  );
}



