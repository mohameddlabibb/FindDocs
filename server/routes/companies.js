const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// GET /companies
router.get('/', (req, res) => {
  const db = getDb();
  const { type, q } = req.query;
  let query = 'SELECT * FROM companies';
  const params = [];
  const conditions = [];
  if (type) { conditions.push('type = ?'); params.push(type); }
  if (q) { conditions.push('name LIKE ?'); params.push(`%${q}%`); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY name';
  res.json(db.prepare(query).all(...params));
});

// GET /companies/:id
router.get('/:id', (req, res) => {
  const db = getDb();
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'Not found' });

  const asSupplier = db.prepare('SELECT COUNT(*) as n, SUM(total) as total FROM documents WHERE supplier_id = ?').get(req.params.id);
  const asCustomer = db.prepare('SELECT COUNT(*) as n, SUM(total) as total FROM documents WHERE customer_id = ?').get(req.params.id);
  res.json({ ...company, as_supplier: asSupplier, as_customer: asCustomer });
});

// POST /companies
router.post('/', (req, res) => {
  const db = getDb();
  const { name, address, phone, email, tax_id, type = 'both' } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const info = db.prepare('INSERT INTO companies (name, address, phone, email, tax_id, type) VALUES (?, ?, ?, ?, ?, ?)').run(name, address, phone, email, tax_id, type);
  res.json(db.prepare('SELECT * FROM companies WHERE id = ?').get(info.lastInsertRowid));
});

// PATCH /companies/:id
router.patch('/:id', (req, res) => {
  const db = getDb();
  const { name, address, phone, email, tax_id, type } = req.body;
  db.prepare('UPDATE companies SET name=COALESCE(?,name), address=COALESCE(?,address), phone=COALESCE(?,phone), email=COALESCE(?,email), tax_id=COALESCE(?,tax_id), type=COALESCE(?,type) WHERE id=?')
    .run(name, address, phone, email, tax_id, type, req.params.id);
  res.json(db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id));
});

// DELETE /companies/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM companies WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
