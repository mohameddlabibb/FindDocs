const tesseract = require('node-tesseract-ocr');
const path = require('path');

const OCR_CONFIG = {
  lang: 'eng+ara',
  oem: 1,
  psm: 3,
};

/**
 * Run Tesseract OCR on an image file
 */
async function runOCR(filePath) {
  const start = Date.now();
  try {
    const text = await tesseract.recognize(filePath, OCR_CONFIG);
    return { text, processingTime: Date.now() - start, success: true };
  } catch (err) {
    // Fallback: try English only
    try {
      const text = await tesseract.recognize(filePath, { lang: 'eng', oem: 1, psm: 3 });
      return { text, processingTime: Date.now() - start, success: true };
    } catch (err2) {
      return { text: '', processingTime: Date.now() - start, success: false, error: err2.message };
    }
  }
}

/**
 * Parse structured financial data from raw OCR text
 */
function parseFinancialData(text) {
  const result = {
    invoice_number: null,
    issue_date: null,
    due_date: null,
    supplier_name: null,
    customer_name: null,
    subtotal: null,
    tax_amount: null,
    grand_total: null,
    line_items: [],
  };

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // Invoice number patterns
  const invoicePatterns = [
    /invoice\s*#?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /inv\s*#?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /receipt\s*#?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /order\s*#?\s*:?\s*([A-Z0-9\-\/]+)/i,
    /فاتورة\s*رقم\s*:?\s*([A-Z0-9\-\/]+)/i,
  ];
  for (const pat of invoicePatterns) {
    const m = text.match(pat);
    if (m) { result.invoice_number = m[1].trim(); break; }
  }

  // Date patterns
  const datePatterns = [
    /(?:date|issued?|تاريخ)\s*:?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
    /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/,
    /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/,
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})/i,
  ];
  for (const pat of datePatterns) {
    const m = text.match(pat);
    if (m) {
      result.issue_date = normalizeDate(m[1]);
      break;
    }
  }

  // Total patterns
  const totalPatterns = [
    /(?:grand\s*total|total\s*amount|amount\s*due|إجمالي)\s*:?\s*[\$£€]?\s*([\d,]+\.?\d*)/i,
    /(?:total)\s*:?\s*[\$£€]?\s*([\d,]+\.?\d*)/i,
  ];
  for (const pat of totalPatterns) {
    const m = text.match(pat);
    if (m) { result.grand_total = parseFloat(m[1].replace(/,/g, '')); break; }
  }

  // Subtotal
  const subtotalMatch = text.match(/(?:subtotal|sub\s*total|قبل الضريبة)\s*:?\s*[\$£€]?\s*([\d,]+\.?\d*)/i);
  if (subtotalMatch) result.subtotal = parseFloat(subtotalMatch[1].replace(/,/g, ''));

  // Tax
  const taxMatch = text.match(/(?:tax|vat|ضريبة|ض\.ق\.م)\s*:?\s*[\$£€]?\s*([\d,]+\.?\d*)/i);
  if (taxMatch) result.tax_amount = parseFloat(taxMatch[1].replace(/,/g, ''));

  // Company names (look for lines before/after "To:", "From:", "Bill To:", etc.)
  const billToMatch = text.match(/(?:bill\s*to|to|customer|عميل)\s*:?\s*\n?\s*([^\n]{3,50})/i);
  if (billToMatch) result.customer_name = billToMatch[1].trim();

  const fromMatch = text.match(/(?:from|supplier|vendor|مورد)\s*:?\s*\n?\s*([^\n]{3,50})/i);
  if (fromMatch) result.supplier_name = fromMatch[1].trim();

  // Extract line items (rows with qty x price = total pattern)
  const itemPattern = /([A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF\s]{2,30})\s+([\d,]+\.?\d*)\s+[\$£€]?\s*([\d,]+\.?\d*)\s+[\$£€]?\s*([\d,]+\.?\d*)/g;
  let itemMatch;
  while ((itemMatch = itemPattern.exec(text)) !== null) {
    const qty = parseFloat(itemMatch[2].replace(/,/g, ''));
    const unitPrice = parseFloat(itemMatch[3].replace(/,/g, ''));
    const total = parseFloat(itemMatch[4].replace(/,/g, ''));
    if (qty > 0 && unitPrice > 0) {
      result.line_items.push({
        product_name: itemMatch[1].trim(),
        quantity: qty,
        unit_price: unitPrice,
        total_price: total || qty * unitPrice,
      });
    }
  }

  return result;
}

function normalizeDate(dateStr) {
  if (!dateStr) return null;
  // Try to parse and normalize to YYYY-MM-DD
  const cleaned = dateStr.replace(/\./g, '/').replace(/-/g, '/');
  const parts = cleaned.split('/');
  if (parts.length === 3) {
    let [a, b, c] = parts;
    // If year is 4 digits and is the first part: YYYY/MM/DD
    if (a.length === 4) return `${a}-${b.padStart(2,'0')}-${c.padStart(2,'0')}`;
    // Otherwise assume DD/MM/YYYY
    if (c.length === 4) return `${c}-${b.padStart(2,'0')}-${a.padStart(2,'0')}`;
    // 2-digit year
    if (c.length === 2) return `20${c}-${b.padStart(2,'0')}-${a.padStart(2,'0')}`;
  }
  return dateStr;
}

module.exports = { runOCR, parseFinancialData };
