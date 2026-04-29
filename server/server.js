require('dotenv').config();

const express = require('express');
const cors = require('cors');
const fileUpload = require('express-fileupload');
const path = require('path');
const fs = require('fs');

const { getDb } = require('./db');
const documentsRouter = require('./routes/documents');
const companiesRouter = require('./routes/companies');
const miscRouter = require('./routes/misc');

const app = express();
const PORT = process.env.PORT || 5001;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',').map(o => o.trim());

// Ensure storage directories exist
const storageBase = path.resolve(__dirname, process.env.STORAGE_PATH || './storage');
['invoices', 'receipts', 'quotations', 'purchase_orders'].forEach(d => {
  const dir = path.join(storageBase, d);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Middleware
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  useTempFiles: false,
}));

// Static file serving for uploaded documents
app.use('/storage', express.static(path.join(__dirname, 'storage')));

// Initialize DB on startup
try {
  getDb();
  console.log('✓ Database initialized');
} catch (err) {
  console.error('✗ Database error:', err.message);
}

// API Routes
app.use('/api/documents', documentsRouter);
app.use('/api/companies', companiesRouter);
app.use('/api', miscRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║        FindDocs Server Running         ║
╠════════════════════════════════════════╣
║  API:      http://localhost:${PORT}      ║
║  Frontend: http://localhost:5173        ║
╚════════════════════════════════════════╝
  `);
});
