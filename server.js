const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Pool } = require("pg");

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function getOrCreateOpenCart(userId) {
  const r = await pool.query(
    `SELECT id FROM carts WHERE user_id=$1 AND status='open' ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  if (r.rows[0]) return r.rows[0].id;
  const ins = await pool.query(
    `INSERT INTO carts(user_id,status) VALUES($1,'open') RETURNING id`,
    [userId]
  );
  return ins.rows[0].id;
}

async function readCart(userId) {
  const cartId = await getOrCreateOpenCart(userId);
  const items = await pool.query(
    `SELECT s.id, s.title, s.image_url AS image, s.age_months, ci.qty, ci.price_rub
     FROM cart_items ci
     JOIN services s ON s.id=ci.service_id
     WHERE ci.cart_id=$1
     ORDER BY s.title`,
    [cartId]
  );
  const totals = await pool.query(
    `SELECT COALESCE(SUM(qty),0) AS items_count,
            COALESCE(SUM(qty*price_rub),0)::numeric(14,2) AS total
     FROM cart_items WHERE cart_id=$1`,
    [cartId]
  );
  return {
    cartId,
    items: items.rows.map((r) => ({
      id: r.id,
      title: r.title,
      image: r.image,
      age_months: Number(r.age_months),
      qty: Number(r.qty),
      price: Number(r.price_rub),
    })),
    itemsCount: Number(totals.rows[0].items_count),
    total: Number(totals.rows[0].total),
  };
}

app.get("/api/test", (_req, res) => res.json({ ok: true }));
app.get("/api/test-db", async (_req, res) => {
  const r = await pool.query("SELECT NOW() now");
  res.json({ ok: true, now: r.rows[0].now });
});

// --- auth ---
app.post("/api/auth/register", async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body || {};
    if (!full_name || !email || !password)
      return res.status(400).json({ error: "Имя, email и пароль обязательны" });

    const q = `INSERT INTO users(full_name,email,password_hash,phone,role)
               VALUES($1,$2,crypt($3, gen_salt('bf')),$4,'user')
               ON CONFLICT (email) DO NOTHING
               RETURNING id, full_name, email, role, phone, default_address`;
    const r = await pool.query(q, [full_name, email, password, phone || null]);
    if (!r.rows[0]) return res.status(409).json({ error: "Email уже зарегистрирован" });
    res.json({ user: r.rows[0] });
  } catch {
    res.status(500).json({ error: "Ошибка регистрации" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Введите email и пароль" });

    const q = `SELECT id, full_name, email, role, phone, default_address,
                     (crypt($2,password_hash)=password_hash) AS ok
               FROM users WHERE email=$1 LIMIT 1`;
    const r = await pool.query(q, [email, password]);
    const u = r.rows[0];
    if (!u || !u.ok) return res.status(401).json({ error: "Неверный email или пароль" });
    delete u.ok;
    res.json({ user: u });
  } catch {
    res.status(500).json({ error: "Ошибка авторизации" });
  }
});

// --- catalog ---
app.get("/api/services", async (_req, res) => {
  try {
    const q = `
      SELECT s.id, s.title, s.description, s.age_months, s.price_rub, s.image_url,
             c.name AS category,
             COALESCE(AVG(r.rating),0)::numeric(3,2) AS rating_avg,
             COUNT(r.id) AS rating_count
      FROM services s
      LEFT JOIN categories c ON c.id=s.category_id
      LEFT JOIN reviews r ON r.service_id=s.id
      WHERE s.is_active = TRUE
      GROUP BY s.id, c.name
      ORDER BY c.name NULLS LAST, s.title`;
    const r = await pool.query(q);
    res.json(r.rows);
  } catch {
    res.status(500).json({ error: "Не удалось получить каталог" });
  }
});

app.get("/api/services/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const s = await pool.query(
      `SELECT s.id, s.title, s.description, s.age_months, s.price_rub, s.image_url,
              c.name AS category
       FROM services s LEFT JOIN categories c ON c.id=s.category_id
       WHERE s.id=$1`,
      [id]
    );
    if (!s.rows[0]) return res.status(404).json({ error: "Товар не найден" });

    const reviews = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name
       FROM reviews r JOIN users u ON u.id=r.user_id
       WHERE r.service_id=$1
       ORDER BY r.created_at DESC`,
      [id]
    );
    res.json({ service: s.rows[0], reviews: reviews.rows });
  } catch {
    res.status(500).json({ error: "Ошибка получения товара" });
  }
});

// --- reviews ---
app.post("/api/reviews", async (req, res) => {
  try {
    const { userId, serviceId, rating, comment } = req.body || {};
    if (!userId || !serviceId || !rating)
      return res.status(400).json({ error: "userId, serviceId, rating обязательны" });

    const q = `INSERT INTO reviews(user_id,service_id,rating,comment)
               VALUES($1,$2,$3,$4)
               RETURNING id, user_id, service_id, rating, comment, created_at`;
    const r = await pool.query(q, [userId, serviceId, rating, comment || null]);
    res.json(r.rows[0]);
  } catch {
    res.status(500).json({ error: "Не удалось оставить отзыв" });
  }
});

// --- cart ---
app.get("/api/cart", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "userId обязателен" });
    const cart = await readCart(userId);
    res.json(cart);
  } catch {
    res.status(500).json({ error: "Не удалось получить корзину" });
  }
});

app.post("/api/cart/items", async (req, res) => {
  try {
    const { userId, serviceId, qty } = req.body || {};
    if (!userId || !serviceId) return res.status(400).json({ error: "userId и serviceId обязательны" });

    const q = Math.max(parseInt(qty || 1, 10), 1);
    const cartId = await getOrCreateOpenCart(userId);

    const upd = await pool.query(
      `UPDATE cart_items SET qty = qty + $3
       WHERE cart_id=$1 AND service_id=$2`,
      [cartId, serviceId, q]
    );
    if (upd.rowCount === 0) {
      await pool.query(
        `INSERT INTO cart_items(cart_id,service_id,qty,price_rub)
         SELECT $1,$2,$3,s.price_rub FROM services s WHERE s.id=$2`,
        [cartId, serviceId, q]
      );
    }
    const cart = await readCart(userId);
    res.json(cart);
  } catch {
    res.status(500).json({ error: "Не удалось добавить в корзину" });
  }
});

app.patch("/api/cart/items", async (req, res) => {
  try {
    const { userId, serviceId, qty } = req.body || {};
    if (!userId || !serviceId || qty == null)
      return res.status(400).json({ error: "userId, serviceId, qty обязательны" });

    const cartId = await getOrCreateOpenCart(userId);
    if (Number(qty) <= 0) {
      await pool.query(`DELETE FROM cart_items WHERE cart_id=$1 AND service_id=$2`, [cartId, serviceId]);
    } else {
      await pool.query(`UPDATE cart_items SET qty=$3 WHERE cart_id=$1 AND service_id=$2`, [cartId, serviceId, qty]);
    }
    const cart = await readCart(userId);
    res.json(cart);
  } catch {
    res.status(500).json({ error: "Не удалось изменить позицию" });
  }
});

app.delete("/api/cart/items/:serviceId", async (req, res) => {
  try {
    const { userId } = req.query;
    const { serviceId } = req.params;
    if (!userId || !serviceId) return res.status(400).json({ error: "userId и serviceId обязательны" });

    const cartId = await getOrCreateOpenCart(userId);
    await pool.query(`DELETE FROM cart_items WHERE cart_id=$1 AND service_id=$2`, [cartId, serviceId]);
    const cart = await readCart(userId);
    res.json(cart);
  } catch {
    res.status(500).json({ error: "Не удалось удалить позицию" });
  }
});

app.delete("/api/cart/clear", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    const cartId = await getOrCreateOpenCart(userId);
    await pool.query(`DELETE FROM cart_items WHERE cart_id=$1`, [cartId]);
    const cart = await readCart(userId);
    res.json(cart);
  } catch {
    res.status(500).json({ error: "Не удалось очистить корзину" });
  }
});

// --- orders ---
app.post("/api/orders", async (req, res) => {
  const client = await pool.connect();
  try {
    const { userId, address, delivery_date } = req.body || {};
    if (!userId || !address || !delivery_date)
      return res.status(400).json({ error: "userId, address, delivery_date обязательны" });

    const today = new Date(); today.setHours(0,0,0,0);
    const d = new Date(delivery_date); d.setHours(0,0,0,0);
    if (d < today) return res.status(400).json({ error: "Дата доставки не может быть в прошлом" });

    await client.query("BEGIN");
    const cartId = await getOrCreateOpenCart(userId);
    const has = await client.query(`SELECT COUNT(*)::int AS c FROM cart_items WHERE cart_id=$1`, [cartId]);
    if (has.rows[0].c === 0) { await client.query("ROLLBACK"); return res.status(400).json({ error: "Корзина пуста" }); }

    const ord = await client.query(
      `INSERT INTO orders(user_id,address,delivery_date,status,total_rub)
       VALUES($1,$2,$3,'new',0) RETURNING id`,
      [userId, address, delivery_date]
    );
    const orderId = ord.rows[0].id;

    await client.query(
      `INSERT INTO order_items(order_id,service_id,title_snap,age_months,price_rub,qty)
       SELECT $1, s.id, s.title, s.age_months, ci.price_rub, ci.qty
       FROM cart_items ci JOIN services s ON s.id=ci.service_id
       WHERE ci.cart_id=$2`,
      [orderId, cartId]
    );

    await client.query(
      `UPDATE orders SET total_rub = (
        SELECT COALESCE(SUM(oi.qty*oi.price_rub),0)::numeric(14,2)
        FROM order_items oi WHERE oi.order_id=$1
      ) WHERE id=$1`,
      [orderId]
    );

    await client.query(`UPDATE carts SET status='ordered' WHERE id=$1`, [cartId]);
    await client.query("COMMIT");
    res.json({ orderId });
  } catch {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "Не удалось оформить заказ" });
  } finally {
    client.release();
  }
});

app.get("/api/orders", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    const orders = await pool.query(
      `SELECT id, address, delivery_date, status, total_rub, created_at
       FROM orders WHERE user_id=$1 ORDER BY created_at DESC`,
      [userId]
    );
    const ids = orders.rows.map((o) => o.id);
    let items = [];
    if (ids.length) {
      const r = await pool.query(
        `SELECT order_id, service_id, title_snap, age_months, price_rub, qty
         FROM order_items WHERE order_id = ANY($1::bigint[])`,
        [ids]
      );
      items = r.rows;
    }
    const by = {};
    orders.rows.forEach((o) => (by[o.id] = { ...o, items: [] }));
    items.forEach((i) => by[i.order_id]?.items.push(i));
    res.json(Object.values(by));
  } catch {
    res.status(500).json({ error: "Не удалось получить заказы" });
  }
});

// --- profile ---
app.get("/api/profile", async (req, res) => {
  try {
    const { userId } = req.query;
    const r = await pool.query(
      `SELECT id, full_name, email, phone, default_address, role FROM users WHERE id=$1`,
      [userId]
    );
    if (!r.rows[0]) return res.status(404).json({ error: "Пользователь не найден" });
    res.json(r.rows[0]);
  } catch {
    res.status(500).json({ error: "Ошибка профиля" });
  }
});

app.patch("/api/profile", async (req, res) => {
  try {
    const { userId, full_name, phone, default_address, old_password, new_password } = req.body || {};
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    if (new_password) {
      const r = await pool.query(
        `SELECT (crypt($2,password_hash)=password_hash) AS ok FROM users WHERE id=$1`,
        [userId, old_password || ""]
      );
      if (!r.rows[0] || !r.rows[0].ok) return res.status(400).json({ error: "Неверный текущий пароль" });
      await pool.query(
        `UPDATE users SET password_hash=crypt($2, gen_salt('bf')) WHERE id=$1`,
        [userId, new_password]
      );
    }

    const upd = await pool.query(
      `UPDATE users
       SET full_name=COALESCE($2,full_name),
           phone=COALESCE($3,phone),
           default_address=COALESCE($4,default_address)
       WHERE id=$1
       RETURNING id, full_name, email, phone, default_address, role`,
      [userId, full_name || null, phone || null, default_address || null]
    );
    res.json(upd.rows[0]);
  } catch {
    res.status(500).json({ error: "Не удалось обновить профиль" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API http://localhost:${PORT}`));
