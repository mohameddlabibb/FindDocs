import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, FileText, Upload, PlusSquare, 
  Search, Building2, Package, Settings, ChevronRight,
  Zap
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { divider: true, label: 'Documents' },
  { to: '/documents', icon: FileText, label: 'All Documents' },
  { to: '/upload', icon: Upload, label: 'Upload & OCR' },
  { to: '/create', icon: PlusSquare, label: 'Create Document' },
  { to: '/search', icon: Search, label: 'Smart Search' },
  { divider: true, label: 'Data' },
  { to: '/companies', icon: Building2, label: 'Companies' },
  { to: '/products', icon: Package, label: 'Products' },
  { divider: true },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 flex flex-col border-r" style={{ 
      background: 'var(--surface-1)', 
      borderColor: 'var(--border)',
      height: '100vh',
      position: 'sticky',
      top: 0,
    }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
             style={{ background: 'var(--amber)', color: 'var(--surface-0)' }}>
          FD
        </div>
        <div>
          <div className="font-semibold text-sm" style={{ fontFamily: 'Playfair Display, serif' }}>FindDocs</div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Financial System</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {navItems.map((item, i) => {
          if (item.divider) return (
            <div key={i} className="pt-4 pb-1.5 px-2">
              {item.label && (
                <span className="text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
                  {item.label}
                </span>
              )}
            </div>
          );

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 group ${
                  isActive
                    ? 'text-white font-medium'
                    : 'hover:text-white'
                }`
              }
              style={({ isActive }) => ({
                background: isActive ? 'rgba(245,158,11,0.15)' : 'transparent',
                color: isActive ? 'white' : 'var(--text-secondary)',
                borderLeft: isActive ? '2px solid var(--amber)' : '2px solid transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  <item.icon size={15} style={{ color: isActive ? 'var(--amber)' : 'inherit' }} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight size={12} className="ml-auto" style={{ color: 'var(--amber)' }} />}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* OCR Status indicator */}
      <div className="px-4 py-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Zap size={12} style={{ color: 'var(--amber)' }} />
          <span>Fully offline · v1.0</span>
        </div>
      </div>
    </aside>
  );
}
