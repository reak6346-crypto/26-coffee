const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ភ្ជាប់ទៅ SQLite database
const db = new sqlite3.Database('./coffee_shop.db', (err) => {
  if (err) console.error('DB Error:', err.message);
  else console.log('Connected to SQLite database.');
});

// បង្កើតតារាង
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS menu (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nameKm TEXT NOT NULL,
      nameEn TEXT NOT NULL,
      price REAL NOT NULL,
      icon TEXT,
      category TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      items TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discPct REAL NOT NULL,
      total REAL NOT NULL,
      method TEXT NOT NULL
    )
  `);
});

// --- MENU API ---
app.get('/api/menu', (req, res) => {
  db.all('SELECT * FROM menu ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/menu', (req, res) => {
  const { nameKm, nameEn, price, icon, category } = req.body;
  db.run(
    'INSERT INTO menu (nameKm, nameEn, price, icon, category) VALUES (?, ?, ?, ?, ?)',
    [nameKm, nameEn, price, icon || '☕', category],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, nameKm, nameEn, price, icon: icon || '☕', category });
    }
  );
});

app.put('/api/menu/:id', (req, res) => {
  const { nameKm, nameEn, price, icon, category } = req.body;
  db.run(
    'UPDATE menu SET nameKm=?, nameEn=?, price=?, icon=?, category=? WHERE id=?',
    [nameKm, nameEn, price, icon, category, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

app.delete('/api/menu/:id', (req, res) => {
  db.run('DELETE FROM menu WHERE id=?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

// --- ORDERS API ---
app.get('/api/orders', (req, res) => {
  db.all('SELECT * FROM orders ORDER BY rowid DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const parsed = rows.map(r => ({ ...r, items: JSON.parse(r.items) }));
    res.json(parsed);
  });
});

app.post('/api/orders', (req, res) => {
  const { id, date, items, subtotal, discPct, total, method } = req.body;
  db.run(
    'INSERT INTO orders (id, date, items, subtotal, discPct, total, method) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, date, JSON.stringify(items), subtotal, discPct, total, method],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id });
    }
  );
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));