import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Trash2, Eye, Filter, ChevronDown, RefreshCw } from 'lucide-react';
import { documentsApi } from '../utils/api';
import { formatCurrency, formatDate, getDocTypeClass, getDocTypeLabel, getStatusClass, DOC_TYPES, DOC_STATUSES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function DocumentsList() {
  const [docs, setDocs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: '', status: '', from_date: '', to_date: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const LIMIT = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: LIMIT, offset: page * LIMIT };
      if (filters.type) params.type = filters.type;
      if (filters.status) params.status = filters.status;
      if (filters.from_date) params.from_date = filters.from_date;
      if (filters.to_date) params.to_date = filters.to_date;
      const res = await documentsApi.list(params);
      setDocs(res.documents || []);
      setTotal(res.total || 0);
    } catch (e) {
      toast.error(e.message);
    }
    setLoading(false);
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(id, e) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Delete this document? This cannot be undone.')) return;
    try {
      await documentsApi.delete(id);
      toast.success('Document deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div className="p-6 page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold section-title">Documents</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {total} total documents
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowFilters(f => !f)} className="btn-ghost text-xs">
            <Filter size={13} /> Filters
            <ChevronDown size={13} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <button onClick={load} className="btn-ghost text-xs"><RefreshCw size={13} /></button>
          <Link to="/upload" className="btn-ghost text-xs">Upload</Link>
          <Link to="/create" className="btn-primary text-xs">+ New</Link>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="card p-4 mb-4 grid grid-cols-4 gap-3 animate-slide-up">
          <div>
            <label className="label">Type</label>
            <select className="input" value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
              <option value="">All Types</option>
              {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">All Statuses</option>
              {DOC_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">From Date</label>
            <input type="date" className="input" value={filters.from_date}
              onChange={e => setFilters(f => ({ ...f, from_date: e.target.value }))} />
          </div>
          <div>
            <label className="label">To Date</label>
            <input type="date" className="input" value={filters.to_date}
              onChange={e => setFilters(f => ({ ...f, to_date: e.target.value }))} />
          </div>
          <div className="col-span-4 flex justify-end">
            <button onClick={() => setFilters({ type: '', status: '', from_date: '', to_date: '' })} className="btn-ghost text-xs">
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48" style={{ color: 'var(--text-muted)' }}>
            <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
          </div>
        ) : docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <FileText size={32} style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No documents found</p>
            <Link to="/upload" className="btn-primary text-xs">Upload First Document</Link>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Document #</th>
                <th>Type</th>
                <th>Supplier / Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Items</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {docs.map(doc => (
                <tr key={doc.id}>
                  <td>
                    <Link to={`/documents/${doc.id}`} className="flex items-center gap-2 hover:underline" style={{ color: 'var(--amber)' }}>
                      <span className="mono text-xs">{doc.invoice_number || `#${doc.id}`}</span>
                    </Link>
                  </td>
                  <td><span className={getDocTypeClass(doc.document_type)}>{getDocTypeLabel(doc.document_type)}</span></td>
                  <td>
                    <div className="text-xs">
                      {doc.supplier_name && <div className="font-medium">{doc.supplier_name}</div>}
                      {doc.customer_name && <div style={{ color: 'var(--text-muted)' }}>→ {doc.customer_name}</div>}
                      {!doc.supplier_name && !doc.customer_name && <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </div>
                  </td>
                  <td><span className="text-xs mono">{formatDate(doc.issue_date)}</span></td>
                  <td><span className="mono font-medium text-xs">{formatCurrency(doc.total)}</span></td>
                  <td><span className={getStatusClass(doc.status)}>{doc.status}</span></td>
                  <td><span className="mono text-xs" style={{ color: 'var(--text-muted)' }}>{doc.item_count || 0}</span></td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Link to={`/documents/${doc.id}`} className="btn-ghost p-1.5 text-xs">
                        <Eye size={13} />
                      </Link>
                      <button onClick={(e) => handleDelete(doc.id, e)} className="btn-danger p-1.5 text-xs border-0">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {total > LIMIT && (
        <div className="flex items-center justify-between mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <span>Showing {page * LIMIT + 1}–{Math.min((page + 1) * LIMIT, total)} of {total}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="btn-ghost text-xs">← Prev</button>
            <button onClick={() => setPage(p => p + 1)} disabled={(page + 1) * LIMIT >= total} className="btn-ghost text-xs">Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}
