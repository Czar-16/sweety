import { useState } from 'react';
import { ChartNoAxesCombined, LayoutDashboard, ListChecks, LogOut } from 'lucide-react';
import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/auth.js';
import { datePath } from '../utils/dates.js';
import { Brand } from './Brand.jsx';

const navigation = [
  { to: '/', name: 'Overview', icon: LayoutDashboard },
  { to: '/readings', name: 'Readings', icon: ListChecks },
  { to: '/reports', name: 'Reports', icon: ChartNoAxesCombined },
];

export function AppShell() {
  const { account, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const user = account.user;
  const [parameters] = useSearchParams();
  const date = parameters.get('date');
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toUpperCase();

  async function signOut() {
    setSigningOut(true);
    setError('');
    try {
      await logout();
    } catch {
      setError('Unable to sign out. Try again.');
      setSigningOut(false);
    }
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <div className="sidebar-top">
        <Link to="/" className="brand-link" aria-label="Sweety overview"><Brand /></Link>
        <p className="brand-subtitle">Blood Glucose Tracker</p>
      </div>
      <nav className="workspace-nav" aria-label="Main navigation">
        {navigation.map(({ to, name, icon: Icon }) => (
          <NavLink end={to === '/'} key={to} to={date ? datePath(to, date) : to}>
            <Icon size={18} aria-hidden="true" /> <span>{name}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-user">
        <div className="sidebar-profile">
          <div className="avatar" aria-hidden="true">{initials}</div>
          <span className="profile-name" title={user.name}>{user.name}</span>
        </div>
        <button className="icon-button signout-button" aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={signOut}>
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
      {error && <p className="notice error-notice sidebar-error" role="alert">{error}</p>}
    </aside>
    <main id="main-content" className="app-main" tabIndex={-1}><div className="screen"><Outlet /></div></main>
  </div>;
}
