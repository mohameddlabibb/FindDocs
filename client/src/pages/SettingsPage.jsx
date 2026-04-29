import { useState, useEffect } from 'react';
import { Settings, Save, Database, HardDrive } from 'lucide-react';
import { settingsApi } from '../utils/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsApi.get().then(s => { setSettings(s); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const set = (k, v) => setSettings(s => ({ ...s, [k]: v }));

  async function handleSave() {
    setSaving(true);
    try {
      await settingsApi.save(settings);
      toast.success('Settings saved!');
    } catch (e) { toast.error(e.message); }
    setSaving(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
    </div>
  );

  const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED', 'KWD'];

  return (
    <div className="p-6 max-w-2xl page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold section-title">Settings</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Company profile and system preferences</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : <><Save size={14} /> Save Changes</>}
        </button>
      </div>

      <div className="space-y-4">
        {/* Company Profile */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <Settings size={14} style={{ color: 'var(--amber)' }} /> Company Profile
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Company Name</label>
              <input className="input" value={settings.company_name || ''} onChange={e => set('company_name', e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="label">Address</label>
              <input className="input" placeholder="123 Street, City, Country" value={settings.company_address || ''} onChange={e => set('company_address', e.target.value)} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input mono" value={settings.company_phone || ''} onChange={e => set('company_phone', e.target.value)} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={settings.company_email || ''} onChange={e => set('company_email', e.target.value)} />
            </div>
            <div>
              <label className="label">Tax Registration ID</label>
              <input className="input mono" value={settings.company_tax_id || ''} onChange={e => set('company_tax_id', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Financial Defaults */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4">Financial Defaults</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Default Tax Rate (%)</label>
              <input type="number" min="0" max="100" className="input mono" value={settings.default_tax_rate || '14'}
                onChange={e => set('default_tax_rate', e.target.value)} />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Egypt standard VAT: 14%</p>
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="input" value={settings.currency || 'EGP'} onChange={e => set('currency', e.target.value)}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Document Numbering */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4">Document Number Prefixes</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Invoice Prefix</label>
              <input className="input mono uppercase" value={settings.invoice_prefix || 'INV'} onChange={e => set('invoice_prefix', e.target.value.toUpperCase())} />
            </div>
            <div>
              <label className="label">Purchase Order Prefix</label>
              <input className="input mono uppercase" value={settings.po_prefix || 'PO'} onChange={e => set('po_prefix', e.target.value.toUpperCase())} />
            </div>
            <div>
              <label className="label">Quotation Prefix</label>
              <input className="input mono uppercase" value={settings.quote_prefix || 'QT'} onChange={e => set('quote_prefix', e.target.value.toUpperCase())} />
            </div>
          </div>
          <div className="mt-3 p-3 rounded-lg text-xs" style={{ background: 'var(--surface-3)', color: 'var(--text-muted)' }}>
            Example: <span className="mono" style={{ color: 'var(--text-primary)' }}>{settings.invoice_prefix || 'INV'}-202601-4521</span>
          </div>
        </div>

        {/* System Info */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <HardDrive size={14} style={{ color: 'var(--amber)' }} /> System Information
          </h3>
          <div className="space-y-3 text-sm">
            <InfoRow label="Database" value="SQLite (local file)" />
            <InfoRow label="Storage" value="Local filesystem /storage/" />
            <InfoRow label="OCR Engine" value="Tesseract OCR (offline)" />
            <InfoRow label="Backend" value="Node.js + Express — http://localhost:5001" />
            <InfoRow label="Frontend" value="React + Vite — http://localhost:5173" />
            <InfoRow label="Version" value="FindDocs v1.0.0" />
          </div>
          <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: 'rgba(52,211,153,0.08)', borderLeft: '3px solid #34D399' }}>
            <p style={{ color: '#34D399' }}>✓ Running fully offline — no cloud services, no internet required</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="mono text-xs" style={{ color: 'var(--text-secondary)' }}>{value}</span>
    </div>
  );
}
