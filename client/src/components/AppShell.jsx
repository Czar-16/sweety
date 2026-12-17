import { useState } from 'react';
import { ChartNoAxesCombined, LayoutDashboard, ListChecks, LogOut, UsersRound } from 'lucide-react';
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
  const doctor = user.role === 'doctor';
  const home = doctor ? '/doctor' : '/';
  const links = doctor ? [{ to: home, name: 'Patients', icon: UsersRound }] : navigation;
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

  return <div className="grid min-h-svh grid-cols-[230px_minmax(0,1fr)] max-[1090px]:grid-cols-[184px_minmax(0,1fr)] max-[820px]:grid-cols-1">
    <a className="fixed top-2 left-2 z-20 -translate-y-[160%] rounded-lg bg-white px-4 py-3 focus:translate-y-0" href="#main-content">Skip to content</a>
    <aside className="sticky top-0 flex h-svh self-start flex-col overflow-y-auto border-r border-edge bg-white px-[17px] pt-[23px] pb-[18px] max-[820px]:static max-[820px]:grid max-[820px]:h-auto max-[820px]:overflow-visible max-[820px]:grid-cols-[1fr_auto] max-[820px]:items-center max-[820px]:gap-1.5 max-[820px]:border-r-0 max-[820px]:border-b max-[820px]:py-2">
      <div className="px-3.5 pt-1 pb-6 max-[820px]:p-0">
        <Link to={home} className="inline-flex rounded-lg no-underline" aria-label={doctor ? 'Sweety patients' : 'Sweety overview'}><Brand /></Link>
        <p className="mt-2 text-xs text-muted max-[820px]:hidden">Blood Glucose Tracker</p>
      </div>
      <nav className="grid gap-1.5 max-[820px]:col-span-full max-[820px]:grid-cols-3 max-[820px]:gap-1" aria-label="Main navigation">
        {links.map(({ to, name, icon: Icon }) => (
          <NavLink className="flex min-h-11 items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-bold text-muted no-underline hover:bg-mint hover:text-deep aria-[current=page]:bg-mint aria-[current=page]:text-deep max-[820px]:justify-center max-[820px]:gap-1 max-[820px]:px-1 max-[820px]:text-xs" end={to === '/'} key={to} to={date ? datePath(to, date) : to}>
            <Icon size={18} aria-hidden="true" /> <span>{name}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex items-center justify-between gap-1 border-t border-edge pt-3 max-[820px]:col-start-2 max-[820px]:row-start-1 max-[820px]:m-0 max-[820px]:border-0 max-[820px]:p-0">
        <div className="flex min-w-0 items-center gap-2">
          <div className="grid size-[34px] shrink-0 place-items-center rounded-full bg-[#e2f0e8] text-xs font-extrabold text-teal" aria-hidden="true">{initials}</div>
          <span className="truncate text-[.81rem] font-bold text-ink max-[820px]:hidden" title={user.name}>{user.name}</span>
        </div>
        <button className="icon-button" aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={signOut}>
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
      {error && <p className="notice error-notice mt-1 max-[820px]:col-span-full" role="alert">{error}</p>}
    </aside>
    <main id="main-content" className="min-w-0" tabIndex={-1}><div className="mx-auto max-w-[1320px] p-[clamp(21px,4vw,52px)] max-[1090px]:p-6 max-[650px]:px-4 max-[650px]:py-5"><Outlet /></div></main>
  </div>;
}
