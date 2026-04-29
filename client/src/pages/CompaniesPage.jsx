import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Plus, Pencil, Trash2, X, Check, ChevronDown } from 'lucide-react';
import { companiesApi } from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import toast from 'react-hot-toast';

const emptyCompany = { name: '', address: '', phone: '', email: '', tax_id: '', type: 'both' };

const TYPE_OPTIONS = [
  { value: 'both', label: 'Supplier & Customer' },
  { value: 'supplier', label: 'Supplier only' },
  { value: 'customer', label: 'Customer only' },
];

function TypeSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = TYPE_OPTIONS.find(o => o.value === value);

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
        <span>{selected?.label}</span>
        <ChevronDown size={14} style={{ color: 'var(--text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-10 mt-1 rounded-lg overflow-hidden"
             style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
          {TYPE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2"
              style={{
                background: value === opt.value ? 'rgba(245,158,11,0.12)' : 'transparent',
                color: value === opt.value ? 'var(--amber)' : 'var(--text-primary)',
                cursor: 'pointer',
              }}
              onMouseEnter={e => { if (value !== opt.value) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              onMouseLeave={e => { if (value !== opt.value) e.currentTarget.style.background = 'transparent'; }}
            >
              {value === opt.value && <Check size={12} />}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | {id, ...}
  const [form, setForm] = useState(emptyCompany);
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try { setCompanies(await companiesApi.list()); } catch (e) { toast.error(e.message); }
    setLoading(false);
  }

  function openCreate() { setForm(emptyCompany); setModal('create'); }
  function openEdit(c) { setForm({ name: c.name, address: c.address || '', phone: c.phone || '', email: c.email || '', tax_id: c.tax_id || '', type: c.type || 'both' }); setModal(c); }

  async function handleSave() {
    if (!form.name.trim()) return toast.error('Company name required');
    setSaving(true);
    try {
      if (modal === 'create') {
        await companiesApi.create(form);
        toast.success('Company added');
      } else {
        await companiesApi.update(modal.id, form);
        toast.success('Company updated');
      }
      setModal(null);
      load();
    } catch (e) { toast.error(e.message); }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!confirm('Delete this company?')) return;
    try { await companiesApi.delete(id); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  }

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const suppliers = companies.filter(c => c.type === 'supplier' || c.type === 'both');
  const customers = companies.filter(c => c.type === 'customer' || c.type === 'both');

  return (
    <div className="p-6 page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold section-title">Companies</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {companies.length} companies · {suppliers.length} suppliers · {customers.length} customers
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary text-xs"><Plus size={13} /> Add Company</button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
        </div>
      ) : companies.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3">
          <Building2 size={36} style={{ color: 'var(--text-muted)' }} />
          <p style={{ color: 'var(--text-muted)' }}>No companies yet</p>
          <button onClick={openCreate} className="btn-primary text-xs"><Plus size={13} /> Add First Company</button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Tax ID</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {companies.map(c => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                           style={{ background: 'rgba(245,158,11,0.15)', color: 'var(--amber)' }}>
                        {c.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{c.name}</div>
                        {c.address && <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{c.address}</div>}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="badge text-xs" style={{ background: 'rgba(96,165,250,0.1)', color: '#60A5FA' }}>
                      {c.type}
                    </span>
                  </td>
                  <td className="text-sm" style={{ color: 'var(--text-secondary)' }}>{c.email || '—'}</td>
                  <td className="mono text-sm" style={{ color: 'var(--text-secondary)' }}>{c.phone || '—'}</td>
                  <td className="mono text-sm" style={{ color: 'var(--text-secondary)' }}>{c.tax_id || '—'}</td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(c)} className="btn-ghost p-1.5 text-xs"><Pencil size={12} /></button>
                      <button onClick={() => handleDelete(c.id)} className="btn-danger p-1.5 text-xs border-0"><Trash2 size={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="card w-full max-w-md p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-base">{modal === 'create' ? 'Add Company' : 'Edit Company'}</h3>
              <button onClick={() => setModal(null)} className="btn-ghost p-1.5"><X size={14} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="label">Company Name *</label>
                <input className="input" placeholder="Acme Corp" value={form.name} onChange={e => setField('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Type</label>
                <TypeSelect value={form.type} onChange={v => setField('type', v)} />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="info@company.com" value={form.email} onChange={e => setField('email', e.target.value)} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input mono" placeholder="+20 1234567890" value={form.phone} onChange={e => setField('phone', e.target.value)} />
              </div>
              <div>
                <label className="label">Address</label>
                <input className="input" placeholder="123 Street, City" value={form.address} onChange={e => setField('address', e.target.value)} />
              </div>
              <div>
                <label className="label">Tax ID / Registration #</label>
                <input className="input mono" placeholder="TAX-123456" value={form.tax_id} onChange={e => setField('tax_id', e.target.value)} />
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
