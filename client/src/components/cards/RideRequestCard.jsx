// client/src/components/cards/RideRequestCard.jsx
// Displays a passenger ride request with desired departure, budget, and action slot.

import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import { RIDE_OFFER_STATUS } from '../../utils/constants';
import { formatDateTime, formatCurrency } from '../../utils/formatters';

export default function RideRequestCard({ rideRequest, actions, showPassenger = true }) {
  if (!rideRequest) return null;

  const offerCount = rideRequest.rideOffers?.length || 0;
  const pendingOffers = (rideRequest.rideOffers || []).filter(
    (offer) => offer.status === RIDE_OFFER_STATUS.PENDING
  );
  const latestPendingOffer = pendingOffers[0];

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge status={rideRequest.status} />
            {rideRequest.vehiclePreference && (
              <Badge status={rideRequest.vehiclePreference} />
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="text-lg font-bold text-emerald-700">
              {formatCurrency(rideRequest.maxContribution)}
            </span>
            <span className="block text-[11px] text-gray-400 font-medium">max budget</span>
          </div>
        </div>

        <div>
          <Link
            to={`/ride-requests/${rideRequest.id}`}
            className="text-base font-bold text-gray-900 hover:text-indigo-600 transition flex items-center gap-2 flex-wrap"
          >
            <span>{rideRequest.origin}</span>
            <span aria-hidden="true" className="text-indigo-500">→</span>
            <span>{rideRequest.destination}</span>
          </Link>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            🕒 Desired: {formatDateTime(rideRequest.desiredDeparture)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100 font-medium">
            💬 {offerCount} offer{offerCount === 1 ? '' : 's'}
          </span>
        </div>

        {!showPassenger && pendingOffers.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            <div className="font-bold">
              💬 {pendingOffers.length} driver offer
              {pendingOffers.length === 1 ? '' : 's'} awaiting your response
            </div>
            {latestPendingOffer?.driver?.name && (
              <div className="mt-0.5">
                Latest: {latestPendingOffer.driver.name} offered{' '}
                {formatCurrency(latestPendingOffer.proposedContrib)} ·{' '}
                <Link
                  to={`/ride-requests/${rideRequest.id}`}
                  className="font-bold underline hover:text-amber-950"
                >
                  Review →
                </Link>
              </div>
            )}
          </div>
        )}

        {rideRequest.notes && (
          <p className="text-xs text-gray-500 bg-gray-50/80 rounded-xl px-3 py-2 line-clamp-2">
            {rideRequest.notes}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
        {showPassenger && rideRequest.passenger ? (
          <Link
            to={`/users/${rideRequest.passenger.id}`}
            className="flex items-center gap-2.5 group min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
              {rideRequest.passenger.name?.charAt(0)?.toUpperCase() || 'P'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 group-hover:text-indigo-600 truncate">
                {rideRequest.passenger.name}
              </div>
              <div className="text-[11px] text-gray-400 truncate">Passenger</div>
            </div>
          </Link>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {actions || (
            <Link
              to={`/ride-requests/${rideRequest.id}`}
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
