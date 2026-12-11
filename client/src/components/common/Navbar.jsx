// client/src/components/common/Navbar.jsx
// Shared top navigation for authenticated member pages.

import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

const navClass = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-xs font-semibold transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === ROLES.COMMUNITY_ADMIN || user?.role === ROLES.PLATFORM_ADMIN;

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link to="/discover" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-sm shadow-indigo-200">
              🚗
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-gray-900">ShareWay</span>
              <span className="block text-[10px] font-medium text-gray-400">Verified campus rides</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/discover" className={navClass}>Find rides</NavLink>
            <NavLink to="/ride-requests/discover" className={navClass}>Ride requests</NavLink>
            <NavLink to="/ride-requests" end className={navClass}>My requests</NavLink>
            <NavLink to="/bookings" className={navClass}>My bookings</NavLink>
            <NavLink to="/commutes" className={navClass}>My commutes</NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link to="/admin" className="hidden sm:inline text-xs font-medium text-gray-600 hover:text-indigo-600 px-2 py-1.5">
              Admin →
            </Link>
          )}
          <Link to="/profile" className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition">
            <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block text-xs font-semibold text-gray-700 max-w-[120px] truncate">{user?.name}</span>
          </Link>
          <button type="button" onClick={handleSignOut} className="px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition">
            Sign out
          </button>
        </div>
      </div>
      {/* mobile nav */}
      <div className="md:hidden border-t border-gray-100 px-4 py-2 flex gap-1 overflow-x-auto">
        <NavLink to="/discover" className={navClass}>Find rides</NavLink>
        <NavLink to="/ride-requests/discover" className={navClass}>Ride requests</NavLink>
        <NavLink to="/ride-requests" end className={navClass}>My requests</NavLink>
        <NavLink to="/bookings" className={navClass}>My bookings</NavLink>
        <NavLink to="/commutes" className={navClass}>My commutes</NavLink>
      </div>
    </header>
  );
}
