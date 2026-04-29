import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Link } from 'react-router-dom';
import { Upload, FileText, Image, X, CheckCircle, AlertCircle, Loader, Eye } from 'lucide-react';
import { documentsApi } from '../utils/api';
import { DOC_TYPES, generateDocNumber, todayISO } from '../utils/helpers';
import toast from 'react-hot-toast';

const STAGES = [
  { id: 'saving', label: 'Saving file to storage…' },
  { id: 'ocr', label: 'Running Tesseract OCR…' },
  { id: 'parsing', label: 'Parsing financial data…' },
  { id: 'storing', label: 'Storing in database…' },
  { id: 'done', label: 'Complete!' },
];

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState('invoice');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback(accepted => {
    if (accepted[0]) { setFile(accepted[0]); setResult(null); setError(null); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/png': [], 'image/jpeg': [], 'application/pdf': [] },
    maxSize: 50 * 1024 * 1024,
    maxFiles: 1,
  });

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setStage('saving');
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('document', file);
    formData.append('document_type', docType);
    formData.append('issue_date', todayISO());
    formData.append('invoice_number', generateDocNumber(DOC_TYPES.find(t => t.value === docType)?.label?.slice(0, 3).toUpperCase() || 'DOC'));

    // Simulate stage progression
    const stageTimer = setInterval(() => {
      setStage(prev => {
        const idx = STAGES.findIndex(s => s.id === prev);
        if (idx < STAGES.length - 2) return STAGES[idx + 1].id;
        return prev;
      });
    }, 1500);

    try {
      const res = await documentsApi.upload(formData, p => setProgress(p));
      clearInterval(stageTimer);
      setStage('done');
      setResult(res);
      toast.success('Document uploaded and processed!');
    } catch (e) {
      clearInterval(stageTimer);
      setError(e.message);
      setStage(null);
      toast.error(e.message);
    }
    setUploading(false);
  }

  function reset() {
    setFile(null); setResult(null); setError(null); setStage(null); setProgress(0);
  }

  return (
    <div className="p-6 max-w-2xl page-enter">
      <div className="mb-6">
        <h1 className="text-2xl font-bold section-title">Upload & OCR</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Upload a scanned invoice, receipt, or purchase order. OCR runs offline via Tesseract.
        </p>
      </div>

      {/* Upload zone */}
      {!result && (
        <div className="space-y-4">
          <div>
            <label className="label">Document Type</label>
            <div className="grid grid-cols-4 gap-2">
              {DOC_TYPES.map(t => (
                <button key={t.value} onClick={() => setDocType(t.value)}
                  className="px-3 py-2 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: docType === t.value ? 'rgba(245,158,11,0.15)' : 'var(--surface-2)',
                    border: `1px solid ${docType === t.value ? 'var(--border-accent)' : 'var(--border)'}`,
                    color: docType === t.value ? 'var(--amber)' : 'var(--text-secondary)',
                  }}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Document File</label>
            <div {...getRootProps()} className="rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-all"
              style={{
                borderColor: isDragActive ? 'var(--amber)' : file ? 'rgba(52,211,153,0.4)' : 'var(--border)',
                background: isDragActive ? 'rgba(245,158,11,0.05)' : file ? 'rgba(52,211,153,0.04)' : 'var(--surface-2)',
              }}>
              <input {...getInputProps()} />
              {file ? (
                <div className="flex flex-col items-center gap-3">
                  {file.type.includes('pdf') ? <FileText size={36} style={{ color: '#34D399' }} /> : <Image size={36} style={{ color: '#34D399' }} />}
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {(file.size / 1024).toFixed(1)} KB · {file.type}
                    </p>
                  </div>
                  <button onClick={e => { e.stopPropagation(); setFile(null); }}
                    className="flex items-center gap-1 text-xs" style={{ color: '#F87171' }}>
                    <X size={12} /> Remove
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <Upload size={36} style={{ color: 'var(--text-muted)' }} />
                  <div>
                    <p className="font-medium">{isDragActive ? 'Drop it here!' : 'Drag & drop your document'}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      PNG, JPG, or PDF · Max 50MB
                    </p>
                  </div>
                  <span className="btn-ghost text-xs">Browse Files</span>
                </div>
              )}
            </div>
          </div>

          {file && !uploading && (
            <button onClick={handleUpload} className="btn-primary w-full justify-center py-3">
              <Upload size={16} /> Process Document with OCR
            </button>
          )}

          {/* Progress */}
          {uploading && (
            <div className="card p-5 space-y-4 animate-slide-up">
              <div className="flex items-center gap-3">
                <Loader size={18} className="animate-spin" style={{ color: 'var(--amber)' }} />
                <span className="text-sm font-medium">Processing…</span>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-4)' }}>
                <div className="h-full rounded-full transition-all duration-300"
                     style={{ width: `${progress}%`, background: 'var(--amber)' }} />
              </div>

              {/* Stages */}
              <div className="space-y-2">
                {STAGES.map((s, i) => {
                  const currentIdx = STAGES.findIndex(st => st.id === stage);
                  const isDone = i < currentIdx || stage === 'done';
                  const isCurrent = s.id === stage && stage !== 'done';
                  return (
                    <div key={s.id} className="flex items-center gap-3 text-sm">
                      {isDone ? (
                        <CheckCircle size={14} style={{ color: '#34D399' }} />
                      ) : isCurrent ? (
                        <Loader size={14} className="animate-spin" style={{ color: 'var(--amber)' }} />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full border" style={{ borderColor: 'var(--border)' }} />
                      )}
                      <span style={{ color: isDone ? '#34D399' : isCurrent ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="card p-4 flex items-start gap-3 animate-slide-up"
                 style={{ borderColor: 'rgba(248,113,113,0.3)', background: 'rgba(248,113,113,0.05)' }}>
              <AlertCircle size={18} style={{ color: '#F87171' }} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm" style={{ color: '#F87171' }}>Upload failed</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{error}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Success result */}
      {result && (
        <div className="space-y-4 animate-slide-up">
          <div className="card p-6 text-center"
               style={{ borderColor: 'rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.04)' }}>
            <CheckCircle size={40} className="mx-auto mb-3" style={{ color: '#34D399' }} />
            <h3 className="font-bold text-lg">Document Processed!</h3>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              OCR {result.ocr?.success ? 'succeeded' : 'did not extract text'}
            </p>
          </div>

          {/* Parsed data preview */}
          {result.ocr?.parsed && Object.keys(result.ocr.parsed).some(k => result.ocr.parsed[k]) && (
            <div className="card p-5">
              <h3 className="font-semibold text-sm mb-3">Extracted Data</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {result.ocr.parsed.invoice_number && (
                  <ParsedField label="Invoice #" value={result.ocr.parsed.invoice_number} />
                )}
                {result.ocr.parsed.issue_date && (
                  <ParsedField label="Date" value={result.ocr.parsed.issue_date} />
                )}
                {result.ocr.parsed.supplier_name && (
                  <ParsedField label="Supplier" value={result.ocr.parsed.supplier_name} />
                )}
                {result.ocr.parsed.customer_name && (
                  <ParsedField label="Customer" value={result.ocr.parsed.customer_name} />
                )}
                {result.ocr.parsed.grand_total != null && (
                  <ParsedField label="Grand Total" value={result.ocr.parsed.grand_total} mono />
                )}
                {result.ocr.parsed.tax_amount != null && (
                  <ParsedField label="Tax" value={result.ocr.parsed.tax_amount} mono />
                )}
                {result.ocr.parsed.line_items?.length > 0 && (
                  <div className="col-span-2">
                    <p className="label">Line Items ({result.ocr.parsed.line_items.length})</p>
                    {result.ocr.parsed.line_items.map((item, i) => (
                      <div key={i} className="flex justify-between text-xs py-1 border-b" style={{ borderColor: 'var(--border)' }}>
                        <span>{item.product_name}</span>
                        <span className="mono">{item.quantity} × {item.unit_price} = {item.total_price}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Link to={`/documents/${result.document?.id}`} className="btn-primary flex-1 justify-center">
              <Eye size={14} /> View Document
            </Link>
            <button onClick={reset} className="btn-ghost flex-1 justify-center">
              Upload Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ParsedField({ label, value, mono }) {
  return (
    <div className="p-3 rounded-lg" style={{ background: 'var(--surface-3)' }}>
      <p className="label">{label}</p>
      <p className={`font-medium ${mono ? 'mono' : ''}`}>{value}</p>
    </div>
  );
}
