import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Package, Plus, Pencil, Trash2, X, Check, ChevronDown } from 'lucide-react';
import { productsApi } from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';

const emptyProduct = { name: '', description: '', default_price: '', unit: 'pcs' };

const UNITS = ['pcs', 'hr', 'kg', 'g', 'm', 'l', 'session', 'day', 'month', 'year', 'item', 'set'];

function UnitSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handle(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="input w-full flex items-center justify-between text-left"
        style={{ cursor: 'pointer' }}
      >
        <span>{value}</span>
        <ChevronDown size={14} style={{ color: 'var(--text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-10 mt-1 rounded-lg overflow-hidden"
             style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', maxHeight: '200px', overflowY: 'auto' }}>
          {UNITS.map(u => (
            <button
              key={u}
              type="button"
              onClick={() => { onChange(u); setOpen(false); }}
              className="w-full px-4 py-2 text-left text-sm flex items-center gap-2"
              style={{
                background: value === u ? 'rgba(245,158,11,0.12)' : 'transparent',
                color: value === u ? 'var(--amber)' : 'var(--text-primary)',
                cursor: 'pointer',
              }}
              onMouseEnter={e => { if (value !== u) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              onMouseLeave={e => { if (value !== u) e.currentTarget.style.background = 'transparent'; }}
            >
              {value === u && <Check size={12} />}
              {u}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try { setProducts(await productsApi.list()); } catch (e) { toast.error(e.message); }
    setLoading(false);
  }

  function openCreate() { setForm(emptyProduct); setModal('create'); }
  function openEdit(p) { setForm({ name: p.name, description: p.description || '', default_price: p.default_price, unit: p.unit || 'pcs' }); setModal(p); }

  async function handleSave() {
    if (!form.name.trim()) return toast.error('Product name required');
    setSaving(true);
    try {
      if (modal === 'create') { await productsApi.create(form); toast.success('Product added'); }
      else { await productsApi.update(modal.id, form); toast.success('Product updated'); }
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!confirm('Delete this product?')) return;
    try { await productsApi.delete(id); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  }

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const filtered = search ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())) : products;

  return (
    <div className="p-6 page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold section-title">Products & Services</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{products.length} items in catalog</p>
        </div>
        <button onClick={openCreate} className="btn-primary text-xs"><Plus size={13} /> Add Product</button>
      </div>

      <div className="mb-4">
        <input className="input max-w-xs" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {filtered.map(p => (
            <div key={p.id} className="card-hover p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)' }}>
                  <Package size={15} style={{ color: 'var(--amber)' }} />
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="btn-ghost p-1.5 text-xs"><Pencil size={11} /></button>
                  <button onClick={() => handleDelete(p.id)} className="btn-danger border-0 p-1.5 text-xs"><Trash2 size={11} /></button>
                </div>
              </div>
              <h3 className="font-semibold text-sm mt-2">{p.name}</h3>
              {p.description && <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{p.description}</p>}
              <div className="flex items-center justify-between mt-3">
                <span className="mono font-bold" style={{ color: 'var(--amber)' }}>{formatCurrency(p.default_price)}</span>
                <span className="badge text-xs" style={{ background: 'var(--surface-4)', color: 'var(--text-muted)' }}>per {p.unit}</span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-3 flex flex-col items-center justify-center h-32 gap-2" style={{ color: 'var(--text-muted)' }}>
              <Package size={32} />
              <p className="text-sm">No products found</p>
            </div>
          )}
        </div>
      )}

      {modal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="card w-full max-w-md p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-base">{modal === 'create' ? 'Add Product' : 'Edit Product'}</h3>
              <button onClick={() => setModal(null)} className="btn-ghost p-1.5"><X size={14} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Product / Service Name *</label>
                <input className="input" placeholder="Web Development" value={form.name} onChange={e => setField('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input resize-none" rows={2} placeholder="Brief description…" value={form.description} onChange={e => setField('description', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Default Price</label>
                  <input type="number" min="0" step="0.01" className="input mono" placeholder="0.00" value={form.default_price} onChange={e => setField('default_price', e.target.value)} />
                </div>
                <div>
                  <label className="label">Unit</label>
                  <UnitSelect value={form.unit} onChange={v => setField('unit', v)} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
                {saving ? 'Saving…' : <><Check size={14} /> Save</>}
              </button>
              <button onClick={() => setModal(null)} className="btn-ghost flex-1 justify-center">Cancel</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
