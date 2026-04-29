# FindDocs — Offline Financial Document Management System

A fully offline financial document management and accounting system for small and medium businesses. Replaces traditional accountants by providing document storage, OCR extraction, smart search, and financial analytics — all running locally with no cloud services.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + TailwindCSS |
| Backend | Node.js + Express.js |
| Database | SQLite (via better-sqlite3) |
| OCR | Tesseract OCR (offline, via node-tesseract-ocr) |
| File Storage | Local filesystem (`/server/storage/`) |

---

## Prerequisites

1. **Node.js** v18+ — https://nodejs.org
2. **Tesseract OCR** — install for your OS:

   **macOS:**
   ```bash
   brew install tesseract
   # For Arabic support:
   brew install tesseract-lang
   ```

   **Ubuntu/Debian:**
   ```bash
   sudo apt-get install tesseract-ocr
   sudo apt-get install tesseract-ocr-ara   # Arabic support
   ```

   **Windows:**
   Download from: https://github.com/UB-Mannheim/tesseract/wiki
   Add to PATH after install.

---

## Installation

```bash
# 1. Clone or extract the project
cd findocs

# 2. Install all dependencies (root + server + client)
npm run install:all

# Or manually:
cd server && npm install
cd ../client && npm install
```

---

## Running the System

You need **two terminal windows**:

**Terminal 1 — Backend Server:**
```bash
cd findocs/server
npm start
# Server runs at: http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd findocs/client
npm run dev
# App runs at: http://localhost:5173
```

Or run both together from root:
```bash
cd findocs
npm install   # installs concurrently
npm start     # runs both simultaneously
```

Open **http://localhost:5173** in your browser.

---

## Features

### 1. Document Upload + OCR Pipeline
- Upload PNG, JPG, or PDF files
- Tesseract OCR runs locally (offline) on upload
- Extracts: invoice number, dates, supplier/customer names, line items, totals, tax
- PDF text extraction via pdf-parse
- Arabic + English OCR support

### 2. Manual Document Creation
- Create invoices, quotations, purchase orders, receipts manually
- Add line items with auto-calculated totals
- Configurable tax rate and discount
- Link to existing companies and products

### 3. Smart Search
- Full-text keyword search across all documents
- Filter by: type, date range, supplier, customer, invoice number, price range
- Real-time debounced search

### 4. Financial Dashboard
- Total revenue and expenses
- Monthly revenue vs expenses chart
- Document type breakdown (pie chart)
- Top products by value
- Top suppliers
- Recent documents

### 5. Companies Directory
- Manage suppliers and customers
- Full contact details (name, address, email, phone, tax ID)

### 6. Product Catalog
- Reusable products/services with default prices
- Auto-filled when creating documents

### 7. Settings
- Company profile (name, address, tax ID)
- Default tax rate (default: 14% Egypt VAT)
- Currency selection
- Document number prefixes

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload document + run OCR |
| GET | `/api/documents` | List all documents (with filters) |
| GET | `/api/documents/search` | Smart search |
| POST | `/api/documents/manual` | Create document manually |
| GET | `/api/documents/:id` | Get full document details |
| PATCH | `/api/documents/:id` | Update document |
| DELETE | `/api/documents/:id` | Delete document |
| GET | `/api/documents/:id/file` | Serve uploaded file |
| GET | `/api/companies` | List companies |
| POST | `/api/companies` | Create company |
| PATCH | `/api/companies/:id` | Update company |
| DELETE | `/api/companies/:id` | Delete company |
| GET | `/api/products` | List products |
| POST | `/api/products` | Create product |
| GET | `/api/dashboard` | Dashboard analytics |
| GET | `/api/settings` | Get settings |
| POST | `/api/settings` | Save settings |

---

## Database Schema

Located at: `server/findocs.db` (auto-created on first run)

```
companies       — suppliers and customers
documents       — all financial documents
document_items  — line items per document
products        — product/service catalog
ocr_logs        — OCR processing history
search_index    — full-text search index
templates       — document templates (future)
settings        — key-value configuration
```

---

## File Storage Structure

```
server/storage/
├── invoices/
│   └── invoice_1704067200000_a1b2c3d4.jpg
├── receipts/
├── purchase_orders/
└── quotations/
```

---

## Future Extensions (Architecture Ready)

- [ ] AI financial insights (Claude API integration)
- [ ] Automatic expense categorization
- [ ] Tax report generator (PDF export)
- [ ] Bank statement import / reconciliation
- [ ] Multi-user with role permissions
- [ ] Email invoice delivery
- [ ] Recurring invoices / subscriptions
- [ ] Barcode / QR code scanning
- [ ] Multi-currency support
- [ ] Budget tracking

---

## Project Structure

```
findocs/
├── package.json              # Root scripts (concurrently)
├── server/
│   ├── server.js             # Express entry point
│   ├── db.js                 # SQLite schema + initialization
│   ├── ocr.js                # Tesseract OCR + parser
│   ├── package.json
│   ├── findocs.db            # Auto-created SQLite database
│   ├── storage/              # Uploaded files
│   └── routes/
│       ├── documents.js      # Document CRUD + OCR pipeline
│       ├── companies.js      # Companies CRUD
│       └── misc.js           # Products, dashboard, settings
└── client/
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── utils/
        │   ├── api.js        # Axios API client
        │   └── helpers.js    # Formatting utilities
        ├── components/
        │   └── Sidebar.jsx
        └── pages/
            ├── Dashboard.jsx
            ├── DocumentsList.jsx
            ├── DocumentDetail.jsx
            ├── UploadPage.jsx
            ├── CreateDocument.jsx
            ├── SearchPage.jsx
            ├── CompaniesPage.jsx
            ├── ProductsPage.jsx
            └── SettingsPage.jsx
```

---

## Troubleshooting

**OCR not working?**
- Verify Tesseract is installed: `tesseract --version`
- Ensure it's in your PATH
- For Arabic docs, install language pack: `tesseract-ocr-ara`

**Database errors?**
- Delete `server/findocs.db` and restart to reinitialize

**Port conflicts?**
- Backend port: set `PORT=5001` env variable
- Frontend port: edit `client/vite.config.js`

**File upload fails?**
- Check `server/storage/` directories exist (auto-created)
- Max file size: 50MB
