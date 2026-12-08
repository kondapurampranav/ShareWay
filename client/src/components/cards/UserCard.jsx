// client/src/components/cards/UserCard.jsx
// Displays a user profile card with rating summary and optional actions.

import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import StarRating from '../common/StarRating';

export default function UserCard({
  user,
  subtitle,
  averageRating,
  ratingCount,
  actions,
}) {
  if (!user) return null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center shrink-0">
          {user.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/users/${user.id}`}
              className="text-sm font-bold text-gray-900 hover:text-indigo-600 transition truncate"
            >
              {user.name}
            </Link>
            {user.role && <Badge status={user.role} />}
          </div>
          {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
          {averageRating !== undefined && (
            <StarRating
              readOnly
              size="sm"
              value={averageRating || 0}
              showValue
              count={ratingCount}
            />
          )}
        </div>
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
