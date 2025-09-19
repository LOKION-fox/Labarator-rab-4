const API = "http://localhost:3001";

export async function listAppointments() {
  const r = await fetch(`${API}/api/appointments`);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Не удалось получить записи");
  return d;
}

export async function getAppointment(id) {
  const r = await fetch(`${API}/api/appointments/${id}`);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Не удалось получить запись");
  return d;
}

export async function createAppointment({ user_id, service_id, qty = 1, scheduled_at, status }) {
  const r = await fetch(`${API}/api/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id, service_id, qty, scheduled_at, status })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Не удалось создать запись");
  return d;
}
