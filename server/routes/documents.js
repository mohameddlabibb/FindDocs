const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db');
const { runOCR, parseFinancialData } = require('../ocr');

const STORAGE_BASE = path.join(__dirname, '..', 'storage');

const FOLDER_MAP = {
  invoice: 'invoices',
  receipt: 'receipts',
  purchase_order: 'purchase_orders',
  quotation: 'quotations',
};

// GET /documents — list all with optional filters
router.get('/', (req, res) => {
  const db = getDb();
  const { type, status, from_date, to_date, limit = 50, offset = 0 } = req.query;

  let query = `
    SELECT d.*, 
      s.name as supplier_name, 
      c.name as customer_name,
      COUNT(di.id) as item_count
    FROM documents d
    LEFT JOIN companies s ON d.supplier_id = s.id
    LEFT JOIN companies c ON d.customer_id = c.id
    LEFT JOIN document_items di ON d.id = di.document_id
  `;
  const conditions = [];
  const params = [];

  if (type) { conditions.push("d.document_type = ?"); params.push(type); }
  if (status) { conditions.push("d.status = ?"); params.push(status); }
  if (from_date) { conditions.push("d.issue_date >= ?"); params.push(from_date); }
  if (to_date) { conditions.push("d.issue_date <= ?"); params.push(to_date); }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' GROUP BY d.id ORDER BY d.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const docs = db.prepare(query).all(...params);
  const total = db.prepare(`SELECT COUNT(*) as n FROM documents d ${conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''}`).get(...params.slice(0, -2))?.n || 0;

  res.json({ documents: docs, total });
});

// GET /documents/search
router.get('/search', (req, res) => {
  const db = getDb();
  const { q, type, supplier, customer, invoice_number, min_total, max_total, from_date, to_date } = req.query;

  let query = `
    SELECT d.*, s.name as supplier_name, c.name as customer_name
    FROM documents d
    LEFT JOIN companies s ON d.supplier_id = s.id
    LEFT JOIN companies c ON d.customer_id = c.id
    LEFT JOIN document_items di ON d.id = di.document_id
  `;
  const conditions = [];
  const params = [];

  if (type) { conditions.push("d.document_type = ?"); params.push(type); }
  if (invoice_number) { conditions.push("d.invoice_number LIKE ?"); params.push(`%${invoice_number}%`); }
  if (min_total) { conditions.push("d.total >= ?"); params.push(parseFloat(min_total)); }
  if (max_total) { conditions.push("d.total <= ?"); params.push(parseFloat(max_total)); }
  if (from_date) { conditions.push("d.issue_date >= ?"); params.push(from_date); }
  if (to_date) { conditions.push("d.issue_date <= ?"); params.push(to_date); }
  if (supplier) { conditions.push("s.name LIKE ?"); params.push(`%${supplier}%`); }
  if (customer) { conditions.push("c.name LIKE ?"); params.push(`%${customer}%`); }

  if (q) {
    conditions.push(`(
      d.invoice_number LIKE ? OR 
      s.name LIKE ? OR 
      c.name LIKE ? OR 
      di.product_name LIKE ? OR
      d.notes LIKE ?
    )`);
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' GROUP BY d.id ORDER BY d.created_at DESC LIMIT 100';

  const docs = db.prepare(query).all(...params);
  res.json({ documents: docs, count: docs.length });
});

// GET /documents/:id — full details with items
router.get('/:id', (req, res) => {
  const db = getDb();
  const doc = db.prepare(`
    SELECT d.*, s.name as supplier_name, c.name as customer_name,
      s.address as supplier_address, s.email as supplier_email, s.phone as supplier_phone,
      c.address as customer_address, c.email as customer_email, c.phone as customer_phone
    FROM documents d
    LEFT JOIN companies s ON d.supplier_id = s.id
    LEFT JOIN companies c ON d.customer_id = c.id
    WHERE d.id = ?
  `).get(req.params.id);

  if (!doc) return res.status(404).json({ error: 'Document not found' });

  const items = db.prepare('SELECT * FROM document_items WHERE document_id = ? ORDER BY id').all(doc.id);
  const ocrLog = db.prepare('SELECT * FROM ocr_logs WHERE document_id = ? ORDER BY created_at DESC LIMIT 1').get(doc.id);

  res.json({ ...doc, items, ocr_log: ocrLog });
});

// POST /documents/upload — OCR pipeline
router.post('/upload', async (req, res) => {
  if (!req.files || !req.files.document) {
    return res.status(400).json({ error: 'No document file uploaded' });
  }

  const file = req.files.document;
  const docType = req.body.document_type || 'invoice';
  const folder = FOLDER_MAP[docType] || 'invoices';
  const ext = path.extname(file.name).toLowerCase();
  const filename = `${docType}_${Date.now()}_${uuidv4().slice(0,8)}${ext}`;
  const destDir = path.join(STORAGE_BASE, folder);
  const destPath = path.join(destDir, filename);
  const relPath = `storage/${folder}/${filename}`;

  // Ensure directory
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

  try {
    await file.mv(destPath);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to save file: ' + err.message });
  }

  const db = getDb();

  // Insert document record
  const docInsert = db.prepare(`
    INSERT INTO documents (file_path, document_type, invoice_number, issue_date, status)
    VALUES (?, ?, ?, ?, 'pending')
  `);
  const info = docInsert.run(relPath, docType, req.body.invoice_number || null, req.body.issue_date || null);
  const docId = info.lastInsertRowid;

  // Run OCR in background (for PDF, skip OCR)
  let ocrResult = { text: '', success: false };
  const startTime = Date.now();

  if (ext !== '.pdf') {
    try {
      ocrResult = await runOCR(destPath);
    } catch (e) {
      ocrResult = { text: '', success: false, error: e.message };
    }
  } else {
    // For PDFs, try pdf-parse
    try {
      const pdfParse = require('pdf-parse');
      const dataBuffer = fs.readFileSync(destPath);
      const pdfData = await pdfParse(dataBuffer);
      ocrResult = { text: pdfData.text, success: true };
    } catch (e) {
      ocrResult = { text: '', success: false };
    }
  }

  // Parse structured data
  let parsed = {};
  if (ocrResult.text) {
    parsed = parseFinancialData(ocrResult.text);
  }

  // Update document with parsed data
  if (Object.keys(parsed).length > 0) {
    db.prepare(`
      UPDATE documents SET
        invoice_number = COALESCE(?, invoice_number),
        issue_date = COALESCE(?, issue_date),
        subtotal = COALESCE(?, subtotal),
        tax = COALESCE(?, tax),
        total = COALESCE(?, total)
      WHERE id = ?
    `).run(
      parsed.invoice_number, parsed.issue_date,
      parsed.subtotal, parsed.tax_amount, parsed.grand_total,
      docId
    );

    // Insert line items
    if (parsed.line_items && parsed.line_items.length > 0) {
      const itemInsert = db.prepare(`
        INSERT INTO document_items (document_id, product_name, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const item of parsed.line_items) {
        itemInsert.run(docId, item.product_name, item.quantity, item.unit_price, item.total_price);
      }
    }
  }

  // Save OCR log
  db.prepare(`
    INSERT INTO ocr_logs (document_id, raw_text, parsed_success, processing_time_ms)
    VALUES (?, ?, ?, ?)
  `).run(docId, ocrResult.text, ocrResult.success ? 1 : 0, Date.now() - startTime);

  // Update search index
  const keywords = [
    parsed.invoice_number, parsed.supplier_name, parsed.customer_name,
    ...(parsed.line_items || []).map(i => i.product_name)
  ].filter(Boolean).join(' ');

  db.prepare('INSERT OR REPLACE INTO search_index (document_id, keywords) VALUES (?, ?)').run(docId, keywords);

  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
  res.json({ success: true, document: doc, ocr: { success: ocrResult.success, parsed } });
});

// POST /documents/manual — create document manually
router.post('/manual', (req, res) => {
  const db = getDb();
  const {
    document_type, invoice_number, issue_date, due_date,
    supplier_id, customer_id, items = [], notes,
    tax_rate = 0, discount = 0, status = 'draft'
  } = req.body;

  // Calculate totals
  const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);
  const discountAmt = discount;
  const tax = (subtotal - discountAmt) * (parseFloat(tax_rate) / 100);
  const total = subtotal - discountAmt + tax;

  const info = db.prepare(`
    INSERT INTO documents 
      (document_type, invoice_number, issue_date, due_date, supplier_id, customer_id, 
       subtotal, tax, discount, total, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(document_type, invoice_number, issue_date, due_date, supplier_id || null, customer_id || null,
         subtotal, tax, discountAmt, total, notes, status);

  const docId = info.lastInsertRowid;

  // Insert items
  const itemInsert = db.prepare(`
    INSERT INTO document_items (document_id, product_id, product_name, description, quantity, unit_price, total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const item of items) {
    const itemTotal = item.quantity * item.unit_price;
    itemInsert.run(docId, item.product_id || null, item.product_name, item.description || null,
                   item.quantity, item.unit_price, itemTotal);
  }

  // Build search index
  const keywords = [invoice_number, ...items.map(i => i.product_name)].filter(Boolean).join(' ');
  db.prepare('INSERT OR REPLACE INTO search_index (document_id, keywords) VALUES (?, ?)').run(docId, keywords);

  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
  const docItems = db.prepare('SELECT * FROM document_items WHERE document_id = ?').all(docId);

  res.json({ success: true, document: { ...doc, items: docItems } });
});

// PATCH /documents/:id — update document
router.patch('/:id', (req, res) => {
  const db = getDb();
  const { id } = req.params;
  const {
    invoice_number, issue_date, due_date, supplier_id, customer_id,
    items, notes, tax_rate, discount, status
  } = req.body;

  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  let subtotal = doc.subtotal;
  let tax = doc.tax;
  let total = doc.total;

  if (items) {
    subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);
    const discAmt = discount !== undefined ? discount : doc.discount;
    const taxR = tax_rate !== undefined ? tax_rate : 0;
    tax = (subtotal - discAmt) * (parseFloat(taxR) / 100);
    total = subtotal - discAmt + tax;

    // Rebuild items
    db.prepare('DELETE FROM document_items WHERE document_id = ?').run(id);
    const itemInsert = db.prepare(`
      INSERT INTO document_items (document_id, product_id, product_name, description, quantity, unit_price, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of items) {
      itemInsert.run(id, item.product_id || null, item.product_name, item.description || null,
                     item.quantity, item.unit_price, item.quantity * item.unit_price);
    }
  }

  db.prepare(`
    UPDATE documents SET
      invoice_number = COALESCE(?, invoice_number),
      issue_date = COALESCE(?, issue_date),
      due_date = COALESCE(?, due_date),
      supplier_id = ?,
      customer_id = ?,
      subtotal = ?, tax = ?, total = ?,
      notes = COALESCE(?, notes),
      status = COALESCE(?, status)
    WHERE id = ?
  `).run(invoice_number, issue_date, due_date,
         supplier_id || doc.supplier_id, customer_id || doc.customer_id,
         subtotal, tax, total, notes, status, id);

  const updated = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  const updatedItems = db.prepare('SELECT * FROM document_items WHERE document_id = ?').all(id);
  res.json({ success: true, document: { ...updated, items: updatedItems } });
});

// DELETE /documents/:id
router.delete('/:id', (req, res) => {
  const db = getDb();
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  // Delete physical file
  if (doc.file_path) {
    const fullPath = path.join(__dirname, '..', doc.file_path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }

  db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /documents/:id/file — serve the file
router.get('/:id/file', (req, res) => {
  const db = getDb();
  const doc = db.prepare('SELECT file_path FROM documents WHERE id = ?').get(req.params.id);
  if (!doc || !doc.file_path) return res.status(404).json({ error: 'No file' });

  const fullPath = path.join(__dirname, '..', doc.file_path);
  if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'File not found on disk' });

  res.sendFile(fullPath);
});

module.exports = router;
