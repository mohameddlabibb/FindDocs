export function formatCurrency(amount, currency = 'EGP') {
  if (amount == null || isNaN(amount)) return `${currency} 0.00`;
  return `${currency} ${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export function generateDocNumber(prefix = 'INV') {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `${prefix}-${year}${month}-${seq}`;
}

export const DOC_TYPES = [
  { value: 'invoice', label: 'Invoice', color: 'type-invoice' },
  { value: 'receipt', label: 'Receipt', color: 'type-receipt' },
  { value: 'purchase_order', label: 'Purchase Order', color: 'type-purchase_order' },
  { value: 'quotation', label: 'Quotation', color: 'type-quotation' },
];

export const DOC_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function getDocTypeLabel(type) {
  return DOC_TYPES.find(t => t.value === type)?.label || type;
}

export function getDocTypeClass(type) {
  return DOC_TYPES.find(t => t.value === type)?.color || 'badge';
}

export function getStatusClass(status) {
  return `status-${status}` || 'badge';
}

export function clx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
