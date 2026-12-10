// client/src/components/common/Sidebar.jsx
// Secondary vertical navigation sidebar for sectioned views.

import { Link, useLocation } from 'react-router-dom';

const DEFAULT_ITEMS = [
  { label: 'Discover Rides', path: '/discover', icon: '🔍' },
  { label: 'My Commutes', path: '/commutes', icon: '🚗' },
  { label: 'Recurring Schedules', path: '/recurring', icon: '🔁' },
  { label: 'My Ride Requests', path: '/ride-requests', icon: '🙋' },
  { label: 'My Bookings', path: '/bookings', icon: '🎟️' },
  { label: 'Notifications', path: '/notifications', icon: '🔔' },
  { label: 'Profile', path: '/profile', icon: '👤' },
  { label: 'Community', path: '/community', icon: '🏛️' },
];

export default function Sidebar({ items = DEFAULT_ITEMS, title = 'Navigation' }) {
  const location = useLocation();

  return (
    <aside className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">
        {title}
      </h2>
      <nav aria-label={title} className="space-y-1">
        {items.map((item) => {
          const isActive =
            location.pathname === item.path ||
            location.pathname.startsWith(`${item.path}/`);
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium border-l-4 transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 font-semibold border-indigo-600'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 border-transparent'
              }`}
            >
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
