import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Stop the page behind the drawer from scrolling on phones.
  useEffect(() => {
    document.body.classList.toggle('no-scroll', menuOpen);
    return () => document.body.classList.remove('no-scroll');
  }, [menuOpen]);

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/tickets', label: isAdmin ? 'All Tickets' : 'My Tickets', icon: 'ticket', end: true },
    { to: '/tickets/new', label: 'New Ticket', icon: 'plus' },
    { to: '/notifications', label: 'Notifications', icon: 'bell' },
    ...(isAdmin ? [{ to: '/users', label: 'Users', icon: 'users' }] : []),
  ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Icon name="ticket" size={18} />
          </span>
          <span className="brand-name">Helpdesk</span>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="nav-link">
              <Icon name={link.icon} />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/profile" className="sidebar-user">
            <Avatar name={user.name} size={34} />
            <div className="sidebar-user-info">
              <strong>{user.name}</strong>
              <span>{isAdmin ? 'Support Admin' : user.email}</span>
            </div>
          </NavLink>
          <button type="button" className="nav-link logout-btn" onClick={handleLogout}>
            <Icon name="logout" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-toggle"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" />
          </button>
          <span className="topbar-brand">Helpdesk</span>
          <div className="topbar-actions">
            <NotificationBell />
            <NavLink to="/profile" className="topbar-avatar" aria-label="Profile">
              <Avatar name={user.name} size={32} />
            </NavLink>
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
