import { useEffect, useState } from "react";
import { listAppointments, createAppointment } from "../api/appointments";

const API = "http://localhost:3001";
const getUser = () => { try { return JSON.parse(localStorage.getItem("user")||"null"); } catch { return null; } };

export default function AppointmentsList() {
  const [records, setRecords] = useState([]);
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ service_id: "", qty: 1, scheduled_at: "" });
  const [err, setErr] = useState(null);
  const u = getUser();

  useEffect(() => {
    (async () => {
      try {
        setErr(null);
        const [a, s] = await Promise.all([
          listAppointments(),
          fetch(`${API}/api/services`).then(r => r.json())
        ]);
        setRecords(a);
        setServices(s);
      } catch (e) { setErr(e.message); }
    })();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (!u) throw new Error("Войдите в аккаунт");
      if (!form.service_id || !form.scheduled_at) throw new Error("Выберите товар и дату");
      await createAppointment({
        user_id: u.id,
        service_id: Number(form.service_id),
        qty: Number(form.qty || 1),
        scheduled_at: form.scheduled_at
      });
      const a = await listAppointments();
      setRecords(a);
      setForm({ service_id: "", qty: 1, scheduled_at: "" });
    } catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ padding: 16, display:"grid", gap: 16 }}>
      <h2>Записи</h2>
      <form onSubmit={submit} style={{ display:"grid", gap: 8, maxWidth: 520 }}>
        <label>Товар
          <select value={form.service_id} onChange={e => setForm({ ...form, service_id: e.target.value })}>
            <option value="">— выберите —</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </label>
        <label>Кол-во
          <input type="number" min="1" value={form.qty} onChange={e => setForm({ ...form, qty: e.target.value })} />
        </label>
        <label>Дата
          <input type="date" value={form.scheduled_at} onChange={e => setForm({ ...form, scheduled_at: e.target.value })} />
        </label>
        {err && <div style={{ color:"red" }}>{err}</div>}
        <button type="submit">Создать</button>
      </form>

      <div style={{ display:"grid", gap: 8 }}>
        {records.map(r => (
          <div key={r.id} style={{ border:"1px solid #eee", borderRadius: 8, padding: 8 }}>
            <div>ID: {r.id} • Пользователь: {r.user_id} • Услуга: {r.service_id}</div>
            <div>Дата: {r.scheduled_at} • Кол-во: {r.qty} • Статус: {r.status}</div>
          </div>
        ))}
        {!records.length && <div>Записей пока нет</div>}
      </div>
    </div>
  );
}
