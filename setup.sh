#!/bin/bash
set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   FindDocs — Setup & Installation        ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "✗ Node.js not found. Install from https://nodejs.org"
  exit 1
fi
NODE_VER=$(node -v)
echo "✓ Node.js $NODE_VER"

# Check Tesseract
if command -v tesseract &> /dev/null; then
  TESS_VER=$(tesseract --version 2>&1 | head -1)
  echo "✓ $TESS_VER"
else
  echo "⚠ Tesseract OCR not found."
  echo "  Install with:"
  echo "    macOS:  brew install tesseract tesseract-lang"
  echo "    Ubuntu: sudo apt-get install tesseract-ocr tesseract-ocr-ara"
  echo "    Windows: https://github.com/UB-Mannheim/tesseract/wiki"
  echo "  OCR features will be disabled without it."
fi

echo ""
echo "Installing server dependencies…"
cd server && npm install
echo "✓ Server dependencies installed"

echo ""
echo "Installing client dependencies…"
cd ../client && npm install
echo "✓ Client dependencies installed"

echo ""
echo "Creating storage directories…"
mkdir -p ../server/storage/invoices
mkdir -p ../server/storage/receipts
mkdir -p ../server/storage/purchase_orders
mkdir -p ../server/storage/quotations
echo "✓ Storage directories ready"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   Setup Complete!                        ║"
echo "╠══════════════════════════════════════════╣"
echo "║                                          ║"
echo "║  Start the server:                       ║"
echo "║    cd server && npm start                ║"
echo "║                                          ║"
echo "║  Start the frontend (new terminal):      ║"
echo "║    cd client && npm run dev              ║"
echo "║                                          ║"
echo "║  Open: http://localhost:5173             ║"
echo "║                                          ║"
echo "╚══════════════════════════════════════════╝"
