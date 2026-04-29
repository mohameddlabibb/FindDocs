import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, Save, Calculator } from 'lucide-react';
import { documentsApi, companiesApi, productsApi } from '../utils/api';
import { DOC_TYPES, DOC_STATUSES, generateDocNumber, todayISO, formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';

const emptyItem = () => ({ product_id: '', product_name: '', description: '', quantity: 1, unit_price: 0, total_price: 0 });

export default function CreateDocument() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const [companies, setCompanies] = useState([]);
  const [products, setProducts] = useState([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    document_type: 'invoice',
    invoice_number: generateDocNumber('INV'),
    issue_date: todayISO(),
    due_date: '',
    supplier_id: '',
    customer_id: '',
    notes: '',
    status: 'draft',
    tax_rate: 14,
    discount: 0,
  });
  const [items, setItems] = useState([emptyItem()]);

  useEffect(() => {
    companiesApi.list().then(setCompanies).catch(() => {});
    productsApi.list().then(setProducts).catch(() => {});

    if (editId) {
      documentsApi.get(editId).then(doc => {
        setForm({
          document_type: doc.document_type,
          invoice_number: doc.invoice_number || '',
          issue_date: doc.issue_date || todayISO(),
          due_date: doc.due_date || '',
          supplier_id: doc.supplier_id || '',
          customer_id: doc.customer_id || '',
          notes: doc.notes || '',
          status: doc.status || 'draft',
          tax_rate: doc.subtotal > 0 ? ((doc.tax / (doc.subtotal - doc.discount)) * 100).toFixed(0) : 14,
          discount: doc.discount || 0,
        });
        setItems(doc.items?.length ? doc.items.map(i => ({
          product_id: i.product_id || '',
          product_name: i.product_name,
          description: i.description || '',
          quantity: i.quantity,
          unit_price: i.unit_price,
          total_price: i.total_price,
        })) : [emptyItem()]);
      }).catch(() => toast.error('Failed to load document'));
    }
  }, [editId]);

  // Auto-number when type changes
  useEffect(() => {
    if (!editId) {
      const prefix = { invoice: 'INV', receipt: 'REC', purchase_order: 'PO', quotation: 'QT' }[form.document_type] || 'DOC';
      setForm(f => ({ ...f, invoice_number: generateDocNumber(prefix) }));
    }
  }, [form.document_type]);

  function setField(key, val) { setForm(f => ({ ...f, [key]: val })); }

  function updateItem(i, key, val) {
    setItems(items => {
      const next = [...items];
      next[i] = { ...next[i], [key]: val };
      if (key === 'quantity' || key === 'unit_price') {
        next[i].total_price = (parseFloat(next[i].quantity) || 0) * (parseFloat(next[i].unit_price) || 0);
      }
      return next;
    });
  }

  function fillFromProduct(i, productId) {
    const p = products.find(p => String(p.id) === String(productId));
    if (p) {
      const qty = items[i].quantity || 1;
      setItems(items => {
        const next = [...items];
        next[i] = { ...next[i], product_id: p.id, product_name: p.name, description: p.description || '', unit_price: p.default_price, total_price: qty * p.default_price };
        return next;
      });
    }
  }

  function addItem() { setItems(it => [...it, emptyItem()]); }
  function removeItem(i) { setItems(it => it.filter((_, idx) => idx !== i)); }

  // Calculated totals
  const subtotal = items.reduce((s, it) => s + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0), 0);
  const discountAmt = parseFloat(form.discount) || 0;
  const taxAmt = (subtotal - discountAmt) * (parseFloat(form.tax_rate) || 0) / 100;
  const grandTotal = subtotal - discountAmt + taxAmt;

  async function handleSubmit() {
    if (!items.some(it => it.product_name?.trim())) return toast.error('Add at least one item');
    setSaving(true);
    const payload = {
      ...form,
      supplier_id: form.supplier_id || null,
      customer_id: form.customer_id || null,
      items: items.filter(it => it.product_name?.trim()).map(it => ({
        ...it,
        quantity: parseFloat(it.quantity) || 1,
        unit_price: parseFloat(it.unit_price) || 0,
      })),
    };
    try {
      let res;
      if (editId) {
        res = await documentsApi.update(editId, payload);
        toast.success('Document updated!');
      } else {
        res = await documentsApi.create(payload);
        toast.success('Document created!');
      }
      navigate(`/documents/${res.document.id}`);
    } catch (e) {
      toast.error(e.message);
    }
    setSaving(false);
  }

  return (
    <div className="p-6 max-w-4xl page-enter">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2"><ArrowLeft size={16} /></button>
        <h1 className="text-2xl font-bold section-title">{editId ? 'Edit Document' : 'New Document'}</h1>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Main form */}
        <div className="col-span-2 space-y-4">
          {/* Type & Number */}
          <div className="card p-5 grid grid-cols-2 gap-4">
            <div>
              <label className="label">Document Type</label>
              <select className="input" value={form.document_type} onChange={e => setField('document_type', e.target.value)}>
                {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Document Number</label>
              <input className="input mono" value={form.invoice_number} onChange={e => setField('invoice_number', e.target.value)} placeholder="INV-2026-001" />
            </div>
            <div>
              <label className="label">Issue Date</label>
              <input type="date" className="input" value={form.issue_date} onChange={e => setField('issue_date', e.target.value)} />
            </div>
            <div>
              <label className="label">Due Date (optional)</label>
              <input type="date" className="input" value={form.due_date} onChange={e => setField('due_date', e.target.value)} />
            </div>
          </div>

          {/* Parties */}
          <div className="card p-5 grid grid-cols-2 gap-4">
            <div>
              <label className="label">Supplier</label>
              <select className="input" value={form.supplier_id} onChange={e => setField('supplier_id', e.target.value)}>
                <option value="">Select supplier…</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <Link to="/companies" className="text-xs mt-1 inline-block" style={{ color: 'var(--amber)' }}>+ Add company</Link>
            </div>
            <div>
              <label className="label">Customer</label>
              <select className="input" value={form.customer_id} onChange={e => setField('customer_id', e.target.value)}>
                <option value="">Select customer…</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Line items */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-semibold text-sm">Line Items</h3>
              <button onClick={addItem} className="btn-ghost text-xs"><Plus size={13} /> Add Item</button>
            </div>
            <div className="p-3 space-y-2">
              {/* Header */}
              <div className="grid gap-2 px-2 pb-1 text-xs font-medium" style={{ color: 'var(--text-muted)', gridTemplateColumns: '2fr 2fr 1fr 1.2fr 1.2fr 0.3fr' }}>
                <span>Product</span><span>Description</span><span>Qty</span><span>Unit Price</span><span>Total</span><span></span>
              </div>
              {items.map((item, i) => (
                <div key={i} className="grid gap-2 items-center" style={{ gridTemplateColumns: '2fr 2fr 1fr 1.2fr 1.2fr 0.3fr' }}>
                  <div>
                    <select className="input text-xs py-1.5" value={item.product_id}
                      onChange={e => { updateItem(i, 'product_id', e.target.value); fillFromProduct(i, e.target.value); }}>
                      <option value="">Custom…</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    {!item.product_id && (
                      <input className="input text-xs py-1.5 mt-1" placeholder="Product name" value={item.product_name}
                        onChange={e => updateItem(i, 'product_name', e.target.value)} />
                    )}
                  </div>
                  <input className="input text-xs py-1.5" placeholder="Description…" value={item.description}
                    onChange={e => updateItem(i, 'description', e.target.value)} />
                  <input className="input text-xs py-1.5 mono" type="number" min="0" step="0.5" value={item.quantity}
                    onChange={e => updateItem(i, 'quantity', e.target.value)} />
                  <input className="input text-xs py-1.5 mono" type="number" min="0" step="0.01" value={item.unit_price}
                    onChange={e => updateItem(i, 'unit_price', e.target.value)} />
                  <div className="px-2 py-1.5 rounded-lg text-xs mono font-medium text-right"
                       style={{ background: 'var(--surface-3)', color: 'var(--amber)' }}>
                    {formatCurrency(item.total_price)}
                  </div>
                  <button onClick={() => removeItem(i)} className="p-1 rounded" style={{ color: '#F87171' }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <button onClick={addItem} className="w-full mt-2 py-2 rounded-lg text-xs border-dashed border-2 transition-colors"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                + Add line item
              </button>
            </div>

            {/* Totals */}
            <div className="px-5 py-4 border-t" style={{ borderColor: 'var(--border)', background: 'var(--surface-3)' }}>
              <div className="flex justify-end gap-8 text-sm">
                <div className="space-y-2 text-right" style={{ color: 'var(--text-secondary)' }}>
                  <div>Subtotal</div>
                  <div>Discount</div>
                  <div>Tax ({form.tax_rate}%)</div>
                  <div className="font-bold text-base pt-1" style={{ color: 'var(--text-primary)' }}>Total</div>
                </div>
                <div className="space-y-2 text-right mono">
                  <div>{formatCurrency(subtotal)}</div>
                  <div style={{ color: '#34D399' }}>−{formatCurrency(discountAmt)}</div>
                  <div>{formatCurrency(taxAmt)}</div>
                  <div className="font-bold text-base pt-1" style={{ color: 'var(--amber)' }}>{formatCurrency(grandTotal)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card p-5">
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={3} placeholder="Additional notes…"
              value={form.notes} onChange={e => setField('notes', e.target.value)} />
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Calculator size={14} style={{ color: 'var(--amber)' }} /> Pricing
            </h3>
            <div className="space-y-3">
              <div>
                <label className="label">Tax Rate (%)</label>
                <input type="number" min="0" max="100" step="1" className="input mono"
                  value={form.tax_rate} onChange={e => setField('tax_rate', e.target.value)} />
              </div>
              <div>
                <label className="label">Discount (amount)</label>
                <input type="number" min="0" step="0.01" className="input mono"
                  value={form.discount} onChange={e => setField('discount', e.target.value)} />
              </div>
            </div>
            <div className="mt-4 p-3 rounded-lg" style={{ background: 'var(--surface-3)' }}>
              <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                <span>Grand Total</span>
              </div>
              <div className="text-2xl font-bold mono" style={{ color: 'var(--amber)' }}>
                {formatCurrency(grandTotal)}
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Status</h3>
            <select className="input" value={form.status} onChange={e => setField('status', e.target.value)}>
              {DOC_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          <button onClick={handleSubmit} disabled={saving} className="btn-primary w-full justify-center py-3">
            {saving ? (
              <><span className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: 'rgba(0,0,0,0.3)', borderTopColor: 'black' }} /> Saving…</>
            ) : (
              <><Save size={15} /> {editId ? 'Update Document' : 'Create Document'}</>
            )}
          </button>

          <Link to="/documents" className="btn-ghost w-full justify-center text-xs">Cancel</Link>
        </div>
      </div>
    </div>
  );
}
