import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/auth.js';
import { AuthPage } from './pages/AuthPage.jsx';

function SessionBoundary({ protectedRoute = false }) {
  const { account, error, retry } = useAuth();
  if (error) return <main className="center-state"><p role="alert">{error}</p><button className="button secondary" onClick={retry}>Try again</button></main>;
  if (account === undefined) return <main className="center-state" role="status">Loading Sweety…</main>;
  if (protectedRoute && !account) return <Navigate to="/login" replace />;
  if (!protectedRoute && account) return <Navigate to="/" replace />;
  return <Outlet />;
}

function Welcome() {
  const { account, logout } = useAuth();
  return <main className="center-state"><h1>Welcome, {account.user.name}</h1><button className="button secondary" onClick={logout}>Sign out</button></main>;
}

export function App() {
  return <Routes>
    <Route element={<SessionBoundary />}>
      <Route path="/login" element={<AuthPage key="login" />} />
      <Route path="/register" element={<AuthPage key="register" register />} />
    </Route>
    <Route element={<SessionBoundary protectedRoute />}>
      <Route index element={<Welcome />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
