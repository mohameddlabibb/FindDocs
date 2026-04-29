require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.resolve(__dirname, process.env.DB_PATH || './findocs.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    -- Companies table (used for both suppliers and customers)
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      email TEXT,
      tax_id TEXT,
      type TEXT DEFAULT 'both',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Products / services catalog
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      default_price REAL DEFAULT 0,
      unit TEXT DEFAULT 'pcs',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Main documents table
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_path TEXT,
      document_type TEXT NOT NULL CHECK(document_type IN ('invoice','receipt','purchase_order','quotation')),
      supplier_id INTEGER REFERENCES companies(id),
      customer_id INTEGER REFERENCES companies(id),
      invoice_number TEXT,
      issue_date DATE,
      due_date DATE,
      subtotal REAL DEFAULT 0,
      tax REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      total REAL DEFAULT 0,
      status TEXT DEFAULT 'draft' CHECK(status IN ('draft','pending','paid','cancelled')),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Line items for each document
    CREATE TABLE IF NOT EXISTS document_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      product_name TEXT NOT NULL,
      description TEXT,
      quantity REAL DEFAULT 1,
      unit_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0
    );

    -- OCR processing logs
    CREATE TABLE IF NOT EXISTS ocr_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
      raw_text TEXT,
      parsed_success INTEGER DEFAULT 0,
      parse_errors TEXT,
      processing_time_ms INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Full-text search index
    CREATE TABLE IF NOT EXISTS search_index (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER UNIQUE REFERENCES documents(id) ON DELETE CASCADE,
      keywords TEXT
    );

    -- Document templates
    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      layout JSON,
      header_html TEXT,
      footer_html TEXT,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Settings / company profile
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Seed default settings
    INSERT OR IGNORE INTO settings (key, value) VALUES
      ('company_name', 'My Company'),
      ('company_address', ''),
      ('company_phone', ''),
      ('company_email', ''),
      ('company_tax_id', ''),
      ('default_tax_rate', '14'),
      ('currency', 'EGP'),
      ('invoice_prefix', 'INV'),
      ('po_prefix', 'PO'),
      ('quote_prefix', 'QT');

    -- Seed some sample products
    INSERT OR IGNORE INTO products (id, name, description, default_price, unit) VALUES
      (1, 'Web Development Service', 'Frontend/Backend development per hour', 250, 'hr'),
      (2, 'Graphic Design', 'Logo, branding, visual design', 150, 'hr'),
      (3, 'Consulting Session', 'Business strategy consulting', 500, 'session'),
      (4, 'Software License', 'Annual software subscription', 1200, 'year');
  `);
}

module.exports = { getDb };
