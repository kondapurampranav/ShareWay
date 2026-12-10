// client/src/components/cards/CommuteCard.jsx
// Displays a scheduled/active commute summary with driver info and action slot.

import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import { formatDateTime, formatCurrency } from '../../utils/formatters';

export default function CommuteCard({ commute, actions, showDriver = true }) {
  if (!commute) return null;

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Top Row: Status + Vehicle + Contribution */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge status={commute.status} />
            <Badge status={commute.vehicleType} />
          </div>
          <div className="text-right shrink-0">
            <span className="text-lg font-bold text-indigo-700">
              {formatCurrency(commute.contributionPerSeat)}
            </span>
            <span className="block text-[11px] text-gray-400 font-medium">per seat</span>
          </div>
        </div>

        {/* Route */}
        <div>
          <Link
            to={`/commutes/${commute.id}`}
            className="text-base font-bold text-gray-900 hover:text-indigo-600 transition flex items-center gap-2 flex-wrap"
          >
            <span>{commute.origin}</span>
            <span aria-hidden="true" className="text-indigo-500">→</span>
            <span>{commute.destination}</span>
          </Link>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            🕒 {formatDateTime(commute.departureTime)}
          </p>
        </div>

        {/* Meta: Seats + Notes */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100 font-medium">
            💺 {commute.availableSeats}/{commute.totalSeats} seats open
          </span>
          {commute.bookings && (
            <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100 font-medium">
              🎟️ {commute.bookings.length} booking{commute.bookings.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {commute.notes && (
          <p className="text-xs text-gray-500 bg-gray-50/80 rounded-xl px-3 py-2 line-clamp-2">
            {commute.notes}
          </p>
        )}
      </div>

      {/* Footer: Driver + Actions */}
      <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
        {showDriver && commute.driver ? (
          <Link
            to={`/users/${commute.driver.id}`}
            className="flex items-center gap-2.5 group min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
              {commute.driver.name?.charAt(0)?.toUpperCase() || 'D'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 group-hover:text-indigo-600 truncate">
                {commute.driver.name}
              </div>
              <div className="text-[11px] text-gray-400 truncate">Driver</div>
            </div>
          </Link>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {actions || (
            <Link
              to={`/commutes/${commute.id}`}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
            >
              View Details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
