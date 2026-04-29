import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import DocumentsList from './pages/DocumentsList';
import DocumentDetail from './pages/DocumentDetail';
import UploadPage from './pages/UploadPage';
import CreateDocument from './pages/CreateDocument';
import SearchPage from './pages/SearchPage';
import CompaniesPage from './pages/CompaniesPage';
import ProductsPage from './pages/ProductsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-y-auto" style={{ background: 'var(--surface-0)' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/documents" element={<DocumentsList />} />
            <Route path="/documents/:id" element={<DocumentDetail />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/create" element={<CreateDocument />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--surface-3)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontSize: '13px',
            borderRadius: '10px',
          },
          success: { iconTheme: { primary: '#34D399', secondary: 'var(--surface-0)' } },
          error: { iconTheme: { primary: '#F87171', secondary: 'var(--surface-0)' } },
        }}
      />
    </BrowserRouter>
  );
}
