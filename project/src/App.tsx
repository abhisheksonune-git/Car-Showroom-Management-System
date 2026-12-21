import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CarsPage from './pages/CarsPage';
import CustomersPage from './pages/CustomersPage';
import SalesPage from './pages/SalesPage';

type Page = 'dashboard' | 'cars' | 'customers' | 'sales';

function AppInner() {
  const { session, loading } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading AutoElite...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  const pageMap: Record<Page, JSX.Element> = {
    dashboard: <DashboardPage />,
    cars: <CarsPage />,
    customers: <CustomersPage />,
    sales: <SalesPage />,
  };

  return (
    <Layout currentPage={page} onNavigate={setPage}>
      {pageMap[page]}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
