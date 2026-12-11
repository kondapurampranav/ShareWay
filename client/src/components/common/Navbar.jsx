// client/src/components/common/Navbar.jsx
// Responsive primary navigation bar with current-page indicator and mobile drawer.

import { useState, useId } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';
import NotificationBell from './NotificationBell';

const NAV_LINKS = [
  { label: 'Discover', path: '/discover' },
  { label: 'My Commutes', path: '/commutes' },
  { label: 'Recurring', path: '/recurring' },
  { label: 'Ride Requests', path: '/ride-requests' },
  { label: 'Bookings', path: '/bookings' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuId = useId();

  const isAdmin =
    user?.role === ROLES.COMMUNITY_ADMIN || user?.role === ROLES.PLATFORM_ADMIN;

  const isActivePath = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link
              to="/discover"
              className="flex items-center gap-2.5 text-gray-900 hover:opacity-90 transition shrink-0"
            >
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-sm"
              >
                🚗
              </span>
              <span className="font-bold text-lg tracking-tight">ShareWay</span>
            </Link>

            {/* Primary desktop navigation */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((item) => {
                const active = isActivePath(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    aria-current={active ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium transition border-b-2 ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 font-semibold border-indigo-600'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 border-transparent'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/admin"
                  aria-current={isActivePath('/admin') ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium transition border-b-2 ${
                    isActivePath('/admin')
                      ? 'bg-purple-50 text-purple-700 font-semibold border-purple-600'
                      : 'text-purple-700 hover:bg-purple-50/70 border-transparent'
                  }`}
                >
                  Admin
                </Link>
              )}
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            {user && (
              <>
                <NotificationBell />

                <Link
                  to="/profile"
                  aria-current={isActivePath('/profile') ? 'page' : undefined}
                  className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    isActivePath('/profile')
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                >
                  Sign Out
                </button>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
            >
              <svg
                aria-hidden="true"
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {mobileOpen ? (
                  <>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </>
                ) : (
                  <>
                    <path d="M4 6h16" />
                    <path d="M4 12h16" />
                    <path d="M4 18h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown navigation */}
        {mobileOpen && (
          <nav
            id={mobileMenuId}
            aria-label="Mobile Navigation"
            className="lg:hidden pb-4 pt-2 border-t border-gray-100 space-y-1"
          >
            {NAV_LINKS.map((item) => {
              const active = isActivePath(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium border-l-4 transition ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 font-semibold border-indigo-600'
                      : 'text-gray-700 hover:bg-gray-50 border-transparent'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              aria-current={isActivePath('/profile') ? 'page' : undefined}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium border-l-4 transition ${
                isActivePath('/profile')
                  ? 'bg-indigo-50 text-indigo-700 font-semibold border-indigo-600'
                  : 'text-gray-700 hover:bg-gray-50 border-transparent'
              }`}
            >
              Profile & Community
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                aria-current={isActivePath('/admin') ? 'page' : undefined}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-purple-700 hover:bg-purple-50 border-l-4 border-transparent"
              >
                Admin Portal
              </Link>
            )}
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
              >
                Sign Out
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
