import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, ExternalLink } from 'lucide-react';
import { documentsApi } from '../utils/api';
import { formatCurrency, formatDate, getDocTypeClass, getDocTypeLabel, getStatusClass, DOC_TYPES, debounce } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ type: '', supplier: '', customer: '', invoice_number: '', min_total: '', max_total: '', from_date: '', to_date: '' });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (q, f) => {
    setLoading(true);
    try {
      const params = {};
      if (q) params.q = q;
      Object.entries(f).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await documentsApi.search(params);
      setResults(res.documents || []);
    } catch (e) {
      toast.error(e.message);
    }
    setLoading(false);
    setSearched(true);
  }, []);

  const debouncedSearch = useCallback(debounce((q, f) => doSearch(q, f), 400), [doSearch]);

  function handleQueryChange(e) {
    setQuery(e.target.value);
    debouncedSearch(e.target.value, filters);
  }

  function handleFilterChange(key, val) {
    const next = { ...filters, [key]: val };
    setFilters(next);
    debouncedSearch(query, next);
  }

  function handleSubmit(e) {
    e.preventDefault();
    doSearch(query, filters);
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="p-6 max-w-5xl page-enter">
      <div className="mb-6">
        <h1 className="text-2xl font-bold section-title">Smart Search</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Search by keyword, supplier, date, amount, or any combination
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Main keyword input */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            className="input pl-11 pr-4 py-3 text-base"
            placeholder="Search invoices, suppliers, products, amounts…"
            value={query}
            onChange={handleQueryChange}
            autoFocus
          />
        </div>

        {/* Filter grid */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <SlidersHorizontal size={13} style={{ color: 'var(--amber)' }} />
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Advanced Filters</span>
            {hasFilters && (
              <button type="button" onClick={() => { setFilters({ type: '', supplier: '', customer: '', invoice_number: '', min_total: '', max_total: '', from_date: '', to_date: '' }); setResults(null); setSearched(false); }}
                className="text-xs ml-auto" style={{ color: '#F87171' }}>Clear all</button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="input" value={filters.type} onChange={e => handleFilterChange('type', e.target.value)}>
                <option value="">All Types</option>
                {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Invoice #</label>
              <input className="input mono" placeholder="INV-2026…" value={filters.invoice_number}
                onChange={e => handleFilterChange('invoice_number', e.target.value)} />
            </div>
            <div>
              <label className="label">Supplier Name</label>
              <input className="input" placeholder="Supplier…" value={filters.supplier}
                onChange={e => handleFilterChange('supplier', e.target.value)} />
            </div>
            <div>
              <label className="label">Customer Name</label>
              <input className="input" placeholder="Customer…" value={filters.customer}
                onChange={e => handleFilterChange('customer', e.target.value)} />
            </div>
            <div>
              <label className="label">From Date</label>
              <input type="date" className="input" value={filters.from_date}
                onChange={e => handleFilterChange('from_date', e.target.value)} />
            </div>
            <div>
              <label className="label">To Date</label>
              <input type="date" className="input" value={filters.to_date}
                onChange={e => handleFilterChange('to_date', e.target.value)} />
            </div>
            <div>
              <label className="label">Min Total</label>
              <input type="number" min="0" step="0.01" className="input mono" placeholder="0.00" value={filters.min_total}
                onChange={e => handleFilterChange('min_total', e.target.value)} />
            </div>
            <div>
              <label className="label">Max Total</label>
              <input type="number" min="0" step="0.01" className="input mono" placeholder="999999" value={filters.max_total}
                onChange={e => handleFilterChange('max_total', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end mt-3">
            <button type="submit" className="btn-primary text-xs">
              <Search size={13} /> Search
            </button>
          </div>
        </div>
      </form>

      {/* Results */}
      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
          </div>
        ) : results === null && !searched ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2" style={{ color: 'var(--text-muted)' }}>
            <Search size={40} />
            <p className="text-sm">Enter a search term or apply filters above</p>
          </div>
        ) : results?.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-2" style={{ color: 'var(--text-muted)' }}>
            <p className="text-base font-medium">No results found</p>
            <p className="text-sm">Try different keywords or adjust your filters</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Found <span className="font-bold" style={{ color: 'white' }}>{results.length}</span> documents
              </p>
            </div>
            <div className="card overflow-hidden">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Document #</th>
                    <th>Type</th>
                    <th>Supplier</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(doc => (
                    <tr key={doc.id}>
                      <td><span className="mono text-xs" style={{ color: 'var(--amber)' }}>{doc.invoice_number || `#${doc.id}`}</span></td>
                      <td><span className={getDocTypeClass(doc.document_type)}>{getDocTypeLabel(doc.document_type)}</span></td>
                      <td className="text-sm">{doc.supplier_name || '—'}</td>
                      <td className="text-sm">{doc.customer_name || '—'}</td>
                      <td><span className="mono text-xs">{formatDate(doc.issue_date)}</span></td>
                      <td><span className="mono font-medium text-xs">{formatCurrency(doc.total)}</span></td>
                      <td><span className={getStatusClass(doc.status)}>{doc.status}</span></td>
                      <td>
                        <Link to={`/documents/${doc.id}`} className="btn-ghost p-1.5 text-xs">
                          <ExternalLink size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
