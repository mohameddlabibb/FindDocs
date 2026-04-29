import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { 
  TrendingUp, TrendingDown, FileText, Building2, 
  Clock, CheckCircle, AlertCircle, ArrowRight, Upload
} from 'lucide-react';
import { dashboardApi } from '../utils/api';
import { formatCurrency, formatDate, getDocTypeClass, getDocTypeLabel } from '../utils/helpers';

const COLORS = ['#F59E0B', '#60A5FA', '#34D399', '#A78BFA', '#FB923C'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card px-3 py-2 text-xs">
      <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.get().then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64" style={{ color: 'var(--text-muted)' }}>
      <div className="text-center">
        <div className="w-8 h-8 border-2 rounded-full animate-spin mx-auto mb-3" 
             style={{ borderColor: 'var(--border)', borderTopColor: 'var(--amber)' }} />
        <p className="text-sm">Loading dashboard…</p>
      </div>
    </div>
  );

  if (!data) return (
    <div className="p-8 text-center" style={{ color: 'var(--text-muted)' }}>
      <AlertCircle className="mx-auto mb-3" size={32} />
      <p>Could not load dashboard. Is the server running?</p>
      <Link to="/upload" className="btn-primary mt-4 inline-flex">Upload First Document</Link>
    </div>
  );

  const { totals = {}, monthly_revenue = [], top_products = [], top_suppliers = [],
          top_customers = [], doc_type_breakdown = [], recent_documents = [], pending_count = 0 } = data;

  const revenueVsExpense = [
    { name: 'Revenue', value: totals.total_revenue || 0 },
    { name: 'Expenses', value: totals.total_expenses || 0 },
  ];

  return (
    <div className="p-6 space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold section-title">Financial Overview</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            All figures in your local database
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/upload" className="btn-ghost text-xs">
            <Upload size={14} /> Upload Document
          </Link>
          <Link to="/create" className="btn-primary text-xs">
            + New Document
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(totals.total_revenue)}
          icon={TrendingUp}
          iconColor="#34D399"
          sub={`${totals.document_count || 0} documents total`}
        />
        <KpiCard
          label="Total Expenses"
          value={formatCurrency(totals.total_expenses)}
          icon={TrendingDown}
          iconColor="#F87171"
          sub={`${totals.supplier_count || 0} suppliers`}
        />
        <KpiCard
          label="Documents"
          value={totals.document_count || 0}
          icon={FileText}
          iconColor="#60A5FA"
          sub={`${pending_count} pending`}
          monoValue
        />
        <KpiCard
          label="Clients / Suppliers"
          value={(totals.customer_count || 0) + (totals.supplier_count || 0)}
          icon={Building2}
          iconColor="#A78BFA"
          sub="total companies"
          monoValue
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Monthly Revenue vs Expenses */}
        <div className="card p-5 col-span-2">
          <h3 className="font-semibold text-sm mb-4">Monthly Revenue vs Expenses</h3>
          {monthly_revenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthly_revenue}>
                <defs>
                  <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F87171" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#F87171" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#F59E0B" fill="url(#gRev)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#F87171" fill="url(#gExp)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyChart msg="No monthly data yet" />}
        </div>

        {/* Document type breakdown */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4">Document Types</h3>
          {doc_type_breakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={doc_type_breakdown} dataKey="count" nameKey="document_type" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3}>
                    {doc_type_breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, getDocTypeLabel(n)]} contentStyle={{ background: 'var(--surface-3)', border: '1px solid var(--border)', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-3">
                {doc_type_breakdown.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span style={{ color: 'var(--text-secondary)' }}>{getDocTypeLabel(item.document_type)}</span>
                    </div>
                    <span className="mono font-medium">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <EmptyChart msg="No documents yet" />}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Top Products */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4">Top Products</h3>
          {top_products.length > 0 ? (
            <div className="space-y-2">
              {top_products.slice(0, 6).map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs mono w-4" style={{ color: 'var(--text-muted)' }}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{p.product_name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Qty: {p.total_qty}</div>
                  </div>
                  <span className="text-xs mono" style={{ color: 'var(--amber)' }}>
                    {formatCurrency(p.total_value)}
                  </span>
                </div>
              ))}
            </div>
          ) : <EmptyState icon="📦" msg="No products yet" />}
        </div>

        {/* Top Suppliers */}
        <div className="card p-5">
          <h3 className="font-semibold text-sm mb-4">Top Suppliers</h3>
          {top_suppliers.length > 0 ? (
            <div className="space-y-2">
              {top_suppliers.map((s, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                       style={{ background: `${COLORS[i % COLORS.length]}20`, color: COLORS[i % COLORS.length] }}>
                    {s.name?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{s.name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.doc_count} docs</div>
                  </div>
                  <span className="text-xs mono">{formatCurrency(s.total_value)}</span>
                </div>
              ))}
            </div>
          ) : <EmptyState icon="🏢" msg="No suppliers yet" />}
        </div>

        {/* Recent Documents */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Recent Documents</h3>
            <Link to="/documents" className="text-xs flex items-center gap-1" style={{ color: 'var(--amber)' }}>
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {recent_documents.length > 0 ? (
            <div className="space-y-2">
              {recent_documents.map(doc => (
                <Link key={doc.id} to={`/documents/${doc.id}`}
                  className="flex items-center gap-3 p-2 rounded-lg transition-colors"
                  style={{ background: 'var(--surface-3)' }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate mono">
                      {doc.invoice_number || `#${doc.id}`}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {doc.supplier_name || doc.customer_name || getDocTypeLabel(doc.document_type)}
                    </div>
                  </div>
                  <span className="text-xs mono" style={{ color: 'var(--amber)' }}>
                    {formatCurrency(doc.total)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 gap-3">
              <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>No documents yet</p>
              <Link to="/upload" className="btn-primary text-xs">
                <Upload size={12} /> Upload Now
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, iconColor, sub, monoValue }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium tracking-wide uppercase" style={{ color: 'var(--text-muted)' }}>{label}</p>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${iconColor}15` }}>
          <Icon size={14} style={{ color: iconColor }} />
        </div>
      </div>
      <p className={`text-xl font-bold ${monoValue ? 'mono' : ''}`}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
    </div>
  );
}

function EmptyChart({ msg }) {
  return (
    <div className="flex items-center justify-center h-40" style={{ color: 'var(--text-muted)' }}>
      <p className="text-xs">{msg}</p>
    </div>
  );
}

function EmptyState({ icon, msg }) {
  return (
    <div className="flex flex-col items-center justify-center h-32 gap-2" style={{ color: 'var(--text-muted)' }}>
      <span className="text-2xl">{icon}</span>
      <p className="text-xs">{msg}</p>
    </div>
  );
}
