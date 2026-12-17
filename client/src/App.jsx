import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/auth.js';
import { AuthPage } from './pages/AuthPage.jsx';
import { AppShell } from './components/AppShell.jsx';
import { History } from './pages/History.jsx';
import { Reports } from './pages/Reports.jsx';
import { Dashboard } from './pages/Dashboard.jsx';

function SessionBoundary({ protectedRoute = false }) {
  const { account, error, retry } = useAuth();
  if (error) return <main className="grid min-h-[70vh] place-content-center justify-items-center gap-3.5 p-6 text-center"><p role="alert">{error}</p><button className="button secondary" onClick={retry}>Try again</button></main>;
  if (account === undefined) return <main className="grid min-h-[70vh] place-content-center justify-items-center gap-3.5 p-6 text-center" role="status">Loading Sweety…</main>;
  if (protectedRoute && !account) return <Navigate to="/login" replace />;
  if (!protectedRoute && account) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function App() {
  return <Routes>
    <Route element={<SessionBoundary />}>
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
    </Route>
    <Route element={<SessionBoundary protectedRoute />}>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="readings" element={<History />} />
        <Route path="reports/:type?" element={<Reports />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
