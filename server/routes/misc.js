const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// ========== PRODUCTS ==========
router.get('/products', (req, res) => {
  const db = getDb();
  const { q } = req.query;
  const products = q
    ? db.prepare('SELECT * FROM products WHERE name LIKE ? ORDER BY name').all(`%${q}%`)
    : db.prepare('SELECT * FROM products ORDER BY name').all();
  res.json(products);
});

router.post('/products', (req, res) => {
  const db = getDb();
  const { name, description, default_price, unit } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const info = db.prepare('INSERT INTO products (name, description, default_price, unit) VALUES (?, ?, ?, ?)').run(name, description, default_price || 0, unit || 'pcs');
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid));
});

router.patch('/products/:id', (req, res) => {
  const db = getDb();
  const { name, description, default_price, unit } = req.body;
  db.prepare('UPDATE products SET name=COALESCE(?,name), description=COALESCE(?,description), default_price=COALESCE(?,default_price), unit=COALESCE(?,unit) WHERE id=?')
    .run(name, description, default_price, unit, req.params.id);
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
});

router.delete('/products/:id', (req, res) => {
  getDb().prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ========== DASHBOARD ==========
router.get('/dashboard', (req, res) => {
  const db = getDb();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;

  const totals = db.prepare(`
    SELECT 
      SUM(CASE WHEN document_type IN ('invoice','receipt') THEN total ELSE 0 END) as total_revenue,
      SUM(CASE WHEN document_type IN ('purchase_order') THEN total ELSE 0 END) as total_expenses,
      COUNT(*) as document_count,
      COUNT(DISTINCT supplier_id) as supplier_count,
      COUNT(DISTINCT customer_id) as customer_count
    FROM documents WHERE status != 'cancelled'
  `).get();

  const monthlyRevenue = db.prepare(`
    SELECT strftime('%Y-%m', issue_date) as month, 
      SUM(CASE WHEN document_type IN ('invoice','receipt') THEN total ELSE 0 END) as revenue,
      SUM(CASE WHEN document_type = 'purchase_order' THEN total ELSE 0 END) as expenses
    FROM documents 
    WHERE issue_date IS NOT NULL AND status != 'cancelled'
    GROUP BY month ORDER BY month DESC LIMIT 12
  `).all();

  const topProducts = db.prepare(`
    SELECT product_name, SUM(quantity) as total_qty, SUM(total_price) as total_value
    FROM document_items
    GROUP BY product_name ORDER BY total_value DESC LIMIT 10
  `).all();

  const topSuppliers = db.prepare(`
    SELECT c.name, COUNT(d.id) as doc_count, SUM(d.total) as total_value
    FROM documents d JOIN companies c ON d.supplier_id = c.id
    WHERE d.status != 'cancelled'
    GROUP BY c.id ORDER BY total_value DESC LIMIT 5
  `).all();

  const topCustomers = db.prepare(`
    SELECT c.name, COUNT(d.id) as doc_count, SUM(d.total) as total_value
    FROM documents d JOIN companies c ON d.customer_id = c.id
    WHERE d.status != 'cancelled'
    GROUP BY c.id ORDER BY total_value DESC LIMIT 5
  `).all();

  const docTypeBreakdown = db.prepare(`
    SELECT document_type, COUNT(*) as count, SUM(total) as total_value
    FROM documents WHERE status != 'cancelled'
    GROUP BY document_type
  `).all();

  const recentDocs = db.prepare(`
    SELECT d.*, s.name as supplier_name, c.name as customer_name
    FROM documents d
    LEFT JOIN companies s ON d.supplier_id = s.id
    LEFT JOIN companies c ON d.customer_id = c.id
    ORDER BY d.created_at DESC LIMIT 5
  `).all();

  const pendingDocs = db.prepare(`SELECT COUNT(*) as n FROM documents WHERE status = 'pending'`).get();

  res.json({
    totals,
    monthly_revenue: monthlyRevenue.reverse(),
    top_products: topProducts,
    top_suppliers: topSuppliers,
    top_customers: topCustomers,
    doc_type_breakdown: docTypeBreakdown,
    recent_documents: recentDocs,
    pending_count: pendingDocs.n,
  });
});

// ========== SETTINGS ==========
router.get('/settings', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  rows.forEach(r => { settings[r.key] = r.value; });
  res.json(settings);
});

router.post('/settings', (req, res) => {
  const db = getDb();
  const update = db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
  const updateMany = db.transaction((entries) => {
    for (const [key, value] of entries) update.run(key, value);
  });
  updateMany(Object.entries(req.body));
  res.json({ success: true });
});

module.exports = router;
