// client/src/pages/ride-requests/RideRequestDetailPage.jsx
// OWNER: Member 3 — ride request detail + offer responses.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/common/Navbar';
import * as rideRequestService from '../../services/rideRequestService';
import * as rideOfferService from '../../services/rideOfferService';
import { RIDE_REQUEST_STATUS, RIDE_OFFER_STATUS, VEHICLE_LABELS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency, timeAgo } from '../../utils/formatters';

const requestStatusStyle = {
  [RIDE_REQUEST_STATUS.OPEN]: 'bg-blue-100 text-blue-700',
  [RIDE_REQUEST_STATUS.OFFER_RECEIVED]: 'bg-amber-100 text-amber-700',
  [RIDE_REQUEST_STATUS.BOOKING_CONFIRMED]: 'bg-green-100 text-green-700',
  [RIDE_REQUEST_STATUS.CANCELLED]: 'bg-red-100 text-red-700',
  [RIDE_REQUEST_STATUS.EXPIRED]: 'bg-gray-100 text-gray-600',
};

const offerStatusStyle = {
  [RIDE_OFFER_STATUS.PENDING]: 'bg-amber-100 text-amber-700',
  [RIDE_OFFER_STATUS.ACCEPTED]: 'bg-green-100 text-green-700',
  [RIDE_OFFER_STATUS.REJECTED]: 'bg-red-100 text-red-700',
  [RIDE_OFFER_STATUS.WITHDRAWN]: 'bg-gray-100 text-gray-600',
};

export default function RideRequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rideRequestService.getById(id);
      setRequest(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ride request.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const isOwner = request?.passengerId === user?.id;

  const respond = async (offerId, status) => {
    setActing(offerId + status);
    setNotice(null);
    try {
      await rideOfferService.respond(offerId, status);
      setNotice({
        type: 'success',
        text:
          status === RIDE_OFFER_STATUS.ACCEPTED
            ? 'Offer accepted — a booking has been confirmed. Check My bookings.'
            : 'Offer declined.',
      });
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to respond to offer.' });
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to={isOwner ? '/ride-requests' : '/ride-requests/discover'}
          className="text-xs font-semibold text-gray-500 hover:text-indigo-600"
        >
          ← {isOwner ? 'My ride requests' : 'Ride requests'}
        </Link>

        {loading ? (
          <div className="mt-4 h-48 rounded-3xl bg-white border border-gray-100 animate-pulse" />
        ) : error ? (
          <div className="mt-4 bg-white rounded-3xl border border-red-100 p-8 text-center text-sm text-red-600">
            {error}
          </div>
        ) : request ? (
          <div className="mt-4 space-y-4">
            <article className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <span className="truncate">{request.origin}</span>
                    <span className="text-indigo-500">→</span>
                    <span className="truncate">{request.destination}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>🗓️ {formatDate(request.desiredDeparture)}</span>
                    <span>🕒 {formatTime(request.desiredDeparture)}</span>
                    <span>Max {formatCurrency(request.maxContribution)}</span>
                    {request.vehiclePreference && (
                      <span>{VEHICLE_LABELS[request.vehiclePreference] || request.vehiclePreference}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                      <span className="w-4 h-4 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[9px] font-bold">
                        {(request.passenger?.name || 'P').charAt(0).toUpperCase()}
                      </span>
                      {request.passenger?.name || 'Passenger'}
                    </span>
                    <span className="text-[11px] text-gray-400">posted {timeAgo(request.createdAt)}</span>
                  </div>
                  {request.notes && (
                    <p className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">{request.notes}</p>
                  )}
                </div>
                <span
                  className={`self-start px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    requestStatusStyle[request.status] || 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {request.status.replace('_', ' ')}
                </span>
              </div>
            </article>

            {notice && (
              <div
                role="status"
                className={`rounded-2xl border px-4 py-3 text-sm ${
                  notice.type === 'success'
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {notice.text}
                {notice.type === 'success' && request.status === RIDE_REQUEST_STATUS.BOOKING_CONFIRMED && (
                  <>
                    {' '}
                    <Link to="/bookings" className="font-semibold underline">
                      View booking
                    </Link>
                  </>
                )}
              </div>
            )}

            <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                Offers ({request.rideOffers?.length || 0})
              </h2>

              {!request.rideOffers?.length ? (
                <div className="text-sm text-gray-500">
                  No offers yet.
                  {!isOwner && (
                    <>
                      {' '}
                      <Link to="/ride-requests/discover" className="font-semibold text-indigo-600 hover:text-indigo-700">
                        Browse requests
                      </Link>{' '}
                      to send one.
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {request.rideOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-gray-100 rounded-xl px-3 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                          <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold">
                            {(offer.driver?.name || 'D').charAt(0).toUpperCase()}
                          </span>
                          {offer.driver?.name || 'Driver'}
                          <span className="text-xs font-medium text-gray-500">
                            · {formatCurrency(offer.proposedContrib)}
                          </span>
                        </div>
                        {offer.message && (
                          <p className="mt-1 text-xs text-gray-500">{offer.message}</p>
                        )}
                        <p className="mt-1 text-[10px] text-gray-400">{timeAgo(offer.createdAt)}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            offerStatusStyle[offer.status] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                        {isOwner && offer.status === RIDE_OFFER_STATUS.PENDING && (
                          request.status !== RIDE_REQUEST_STATUS.CANCELLED &&
                          request.status !== RIDE_REQUEST_STATUS.EXPIRED &&
                          request.status !== RIDE_REQUEST_STATUS.BOOKING_CONFIRMED
                        ) && (
                          <>
                            <button
                              type="button"
                              disabled={acting === offer.id + RIDE_OFFER_STATUS.ACCEPTED}
                              onClick={() => respond(offer.id, RIDE_OFFER_STATUS.ACCEPTED)}
                              className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-[11px] font-semibold disabled:opacity-50"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={acting === offer.id + RIDE_OFFER_STATUS.REJECTED}
                              onClick={() => respond(offer.id, RIDE_OFFER_STATUS.REJECTED)}
                              className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
}
