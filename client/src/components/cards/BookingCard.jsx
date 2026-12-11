// client/src/components/cards/BookingCard.jsx
// Displays a booking summary for either passenger or driver view.

import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import PendingNegotiationNotice from '../common/PendingNegotiationNotice';
import NegotiationOutcomeNotice from '../common/NegotiationOutcomeNotice';
import { formatDateTime, formatCurrency } from '../../utils/formatters';

export default function BookingCard({ booking, role = 'passenger', actions }) {
  if (!booking) return null;

  const commute = booking.commute;
  const counterpart = role === 'driver' ? booking.passenger : commute?.driver || booking.driver;
  const counterpartLabel = role === 'driver' ? 'Passenger' : 'Driver';

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge status={booking.status} />
            {commute?.vehicleType && <Badge status={commute.vehicleType} />}
          </div>
          <div className="text-right shrink-0">
            <span className="text-lg font-bold text-indigo-700">
              {formatCurrency(booking.agreedContribution)}
            </span>
            <span className="block text-[11px] text-gray-400 font-medium">
              {booking.seatsBooked} seat{booking.seatsBooked === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div>
          <Link
            to={`/bookings/${booking.id}`}
            className="text-base font-bold text-gray-900 hover:text-indigo-600 transition flex items-center gap-2 flex-wrap"
          >
            <span>{commute?.origin || 'Origin'}</span>
            <span aria-hidden="true" className="text-indigo-500">→</span>
            <span>{commute?.destination || 'Destination'}</span>
          </Link>
          {commute?.departureTime && (
            <p className="text-xs text-gray-500 mt-1 font-medium">
              🕒 Departure: {formatDateTime(commute.departureTime)}
            </p>
          )}
        </div>

        <PendingNegotiationNotice booking={booking} />
        <NegotiationOutcomeNotice booking={booking} />
      </div>

      <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
        {counterpart ? (
          <Link
            to={`/users/${counterpart.id}`}
            className="flex items-center gap-2.5 group min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
              {counterpart.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 group-hover:text-indigo-600 truncate">
                {counterpart.name}
              </div>
              <div className="text-[11px] text-gray-400 truncate">{counterpartLabel}</div>
            </div>
          </Link>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {actions || (
            <Link
              to={`/bookings/${booking.id}`}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
            >
              Manage Booking
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
