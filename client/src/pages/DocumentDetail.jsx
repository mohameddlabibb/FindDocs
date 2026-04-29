import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Printer, Trash2, Edit3, FileText, ExternalLink, CheckCircle } from 'lucide-react';
import { documentsApi, companiesApi } from '../utils/api';
import { formatCurrency, formatDate, getDocTypeClass, getDocTypeLabel, getStatusClass, DOC_STATUSES } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    documentsApi.get(id)
      .then(d => { setDoc(d); setLoading(false); })
      .catch(() => { toast.error('Document not found'); navigate('/documents'); });
  }, [id]);

  async function handleDelete() {
    if (!confirm('Delete this document permanently?')) return;
    try {
      await documentsApi.delete(id);
      toast.success('Deleted');
      navigate('/documents');
    } catch (e) { toast.error(e.message); }
  }

  async function handleStatusChange(status) {
    setUpdatingStatus(true);
    try {
      const updated = await documentsApi.update(id, { status });
      setDoc(d => ({ ...d, status: updated.document.status }));
      toast.success(`Status updated to ${status}`);
    } catch (e) { toast.error(e.message); }
    setUpdatingStatus(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
    </div>
  );

  if (!doc) return null;

  const subtotal = doc.items?.reduce((s, it) => s + it.total_price, 0) || doc.subtotal || 0;

  return (
    <div className="p-6 max-w-4xl page-enter">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2">
          <ArrowLeft size={16} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold section-title mono">{doc.invoice_number || `Document #${doc.id}`}</h1>
            <span className={getDocTypeClass(doc.document_type)}>{getDocTypeLabel(doc.document_type)}</span>
            <span className={getStatusClass(doc.status)}>{doc.status}</span>
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Created {formatDate(doc.created_at)}
          </p>
        </div>
        <div className="flex gap-2">
          {doc.file_path && (
            <a href={documentsApi.fileUrl(id)} target="_blank" rel="noopener" className="btn-ghost text-xs">
              <ExternalLink size={13} /> View File
            </a>
          )}
          <Link to={`/create?edit=${id}`} className="btn-ghost text-xs">
            <Edit3 size={13} /> Edit
          </Link>
          <button onClick={handleDelete} className="btn-danger text-xs">
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Main document */}
        <div className="col-span-2 space-y-4">
          {/* Parties */}
          <div className="card p-5 grid grid-cols-2 gap-6">
            <div>
              <p className="label">From (Supplier)</p>
              {doc.supplier_name ? (
                <>
                  <p className="font-semibold">{doc.supplier_name}</p>
                  {doc.supplier_address && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{doc.supplier_address}</p>}
                  {doc.supplier_email && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{doc.supplier_email}</p>}
                </>
              ) : <p style={{ color: 'var(--text-muted)' }} className="text-sm">—</p>}
            </div>
            <div>
              <p className="label">To (Customer)</p>
              {doc.customer_name ? (
                <>
                  <p className="font-semibold">{doc.customer_name}</p>
                  {doc.customer_address && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{doc.customer_address}</p>}
                  {doc.customer_email && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{doc.customer_email}</p>}
                </>
              ) : <p style={{ color: 'var(--text-muted)' }} className="text-sm">—</p>}
            </div>
          </div>

          {/* Line items */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-semibold text-sm">Line Items</h3>
            </div>
            {doc.items && doc.items.length > 0 ? (
              <>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product / Service</th>
                      <th className="text-right">Qty</th>
                      <th className="text-right">Unit Price</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.items.map((item, i) => (
                      <tr key={i}>
                        <td>
                          <div className="font-medium text-sm">{item.product_name}</div>
                          {item.description && <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.description}</div>}
                        </td>
                        <td className="text-right mono text-sm">{item.quantity}</td>
                        <td className="text-right mono text-sm">{formatCurrency(item.unit_price)}</td>
                        <td className="text-right mono font-medium text-sm">{formatCurrency(item.total_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* Totals */}
                <div className="px-5 py-4 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex justify-end gap-12 text-sm">
                    <div className="space-y-1.5 text-right" style={{ color: 'var(--text-secondary)' }}>
                      <div>Subtotal</div>
                      {doc.discount > 0 && <div>Discount</div>}
                      <div>Tax</div>
                      <div className="font-bold text-base pt-1" style={{ color: 'var(--text-primary)' }}>Grand Total</div>
                    </div>
                    <div className="space-y-1.5 text-right mono">
                      <div>{formatCurrency(subtotal)}</div>
                      {doc.discount > 0 && <div style={{ color: '#34D399' }}>−{formatCurrency(doc.discount)}</div>}
                      <div>{formatCurrency(doc.tax)}</div>
                      <div className="font-bold text-base pt-1" style={{ color: 'var(--amber)' }}>{formatCurrency(doc.total)}</div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-24" style={{ color: 'var(--text-muted)' }}>
                <p className="text-sm">No line items</p>
              </div>
            )}
          </div>

          {/* OCR Data */}
          {doc.ocr_log && (
            <div className="card p-5">
              <h3 className="font-semibold text-sm mb-3">OCR Log</h3>
              <div className="flex items-center gap-2 mb-3">
                <span className={doc.ocr_log.parsed_success ? 'status-paid' : 'status-cancelled'}>
                  {doc.ocr_log.parsed_success ? 'Parsed successfully' : 'Parse failed'}
                </span>
                <span className="text-xs mono" style={{ color: 'var(--text-muted)' }}>
                  {doc.ocr_log.processing_time_ms}ms
                </span>
              </div>
              {doc.ocr_log.raw_text && (
                <details className="text-xs">
                  <summary className="cursor-pointer" style={{ color: 'var(--text-muted)' }}>View raw OCR text</summary>
                  <pre className="mt-2 p-3 rounded-lg overflow-x-auto text-xs leading-relaxed"
                       style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                    {doc.ocr_log.raw_text}
                  </pre>
                </details>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Document Info */}
          <div className="card p-5 space-y-3">
            <h3 className="font-semibold text-sm">Details</h3>
            <InfoRow label="Invoice #" value={doc.invoice_number} mono />
            <InfoRow label="Issue Date" value={formatDate(doc.issue_date)} />
            {doc.due_date && <InfoRow label="Due Date" value={formatDate(doc.due_date)} />}
            <InfoRow label="Type" value={getDocTypeLabel(doc.document_type)} />
          </div>

          {/* Status Control */}
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Update Status</h3>
            <div className="space-y-2">
              {DOC_STATUSES.map(s => (
                <button key={s.value}
                  onClick={() => handleStatusChange(s.value)}
                  disabled={updatingStatus || doc.status === s.value}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center justify-between"
                  style={{
                    background: doc.status === s.value ? 'rgba(245,158,11,0.1)' : 'var(--surface-3)',
                    border: `1px solid ${doc.status === s.value ? 'var(--border-accent)' : 'var(--border)'}`,
                    color: doc.status === s.value ? 'var(--amber)' : 'var(--text-secondary)',
                  }}
                >
                  {s.label}
                  {doc.status === s.value && <CheckCircle size={14} style={{ color: 'var(--amber)' }} />}
                </button>
              ))}
            </div>
          </div>

          {/* File Preview */}
          {doc.file_path && (
            <div className="card p-5">
              <h3 className="font-semibold text-sm mb-3">Attached File</h3>
              <a href={documentsApi.fileUrl(id)} target="_blank" rel="noopener"
                className="flex items-center gap-2 p-3 rounded-lg text-sm transition-colors"
                style={{ background: 'var(--surface-3)', color: 'var(--text-secondary)' }}>
                <FileText size={16} style={{ color: 'var(--amber)' }} />
                <span className="flex-1 truncate mono text-xs">{doc.file_path.split('/').pop()}</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}

          {/* Notes */}
          {doc.notes && (
            <div className="card p-5">
              <h3 className="font-semibold text-sm mb-2">Notes</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{doc.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div className="flex justify-between text-sm">
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className={mono ? 'mono' : ''}>{value || '—'}</span>
    </div>
  );
}
