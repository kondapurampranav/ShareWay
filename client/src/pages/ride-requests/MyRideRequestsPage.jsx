// client/src/pages/ride-requests/MyRideRequestsPage.jsx
// Manage passenger's own ride requests AND driver's sent ride offers.

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import RideRequestCard from '../../components/cards/RideRequestCard';
import FormError from '../../components/forms/FormError';
import { useRideRequests } from '../../hooks/useRideRequests';
import * as rideRequestService from '../../services/rideRequestService';
import { RIDE_REQUEST_STATUS, RIDE_OFFER_STATUS } from '../../utils/constants';
import { formatDateTime, formatCurrency, getErrorMessage } from '../../utils/formatters';

const REQUEST_STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Open', value: RIDE_REQUEST_STATUS.OPEN },
  { label: 'Offer Received', value: RIDE_REQUEST_STATUS.OFFER_RECEIVED },
  { label: 'Confirmed', value: RIDE_REQUEST_STATUS.BOOKING_CONFIRMED },
  { label: 'Cancelled', value: RIDE_REQUEST_STATUS.CANCELLED },
];

export default function MyRideRequestsPage() {
  const [section, setSection] = useState('requests'); // 'requests' | 'offers'
  const [statusFilter, setStatusFilter] = useState('');
  const {
    rideRequests,
    loading: loadingRequests,
    error: requestError,
    fetchMyRequests,
    cancelRequest,
  } = useRideRequests();

  const [myOffers, setMyOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offerError, setOfferError] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadOffers = useCallback(async () => {
    setLoadingOffers(true);
    setOfferError(null);
    try {
      const res = await rideRequestService.listMyOffers();
      setMyOffers(res.data?.data || []);
    } catch (err) {
      setOfferError(getErrorMessage(err, 'Failed to load your ride offers.'));
    } finally {
      setLoadingOffers(false);
    }
  }, []);

  useEffect(() => {
    if (section === 'requests') {
      fetchMyRequests(statusFilter ? { status: statusFilter } : {});
    } else {
      loadOffers();
    }
  }, [section, statusFilter, fetchMyRequests, loadOffers]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setBusy(true);
      await cancelRequest(cancelTarget.id);
      setCancelTarget(null);
    } catch (err) {
      setOfferError(getErrorMessage(err, 'Failed to cancel ride request.'));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    try {
      setBusy(true);
      await rideRequestService.withdrawOffer(withdrawTarget.id);
      setWithdrawTarget(null);
      await loadOffers();
    } catch (err) {
      setOfferError(getErrorMessage(err, 'Failed to withdraw offer.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Ride Requests & Offers
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Track your passenger ride requests and any offers you have sent to other members
            </p>
          </div>
          <Link
            to="/ride-requests/new"
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
          >
            + New Ride Request
          </Link>
        </div>

        {/* Section Switcher */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSection('requests')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              section === 'requests'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🙋 My Ride Requests
          </button>
          <button
            type="button"
            onClick={() => setSection('offers')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              section === 'offers'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            💬 Offers I Sent (Driver)
          </button>
        </div>

        <FormError message={requestError || offerError} />

        {section === 'requests' ? (
          <>
            {/* Status Filter */}
            <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap gap-2">
              {REQUEST_STATUS_TABS.map((tab) => (
                <button
                  key={tab.value || 'all'}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                    statusFilter === tab.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loadingRequests ? (
              <LoadingSpinner label="Loading your ride requests..." />
            ) : rideRequests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {rideRequests.map((req) => {
                  const canCancel = [
                    RIDE_REQUEST_STATUS.OPEN,
                    RIDE_REQUEST_STATUS.OFFER_RECEIVED,
                  ].includes(req.status);
                  const pendingOfferCount = (req.rideOffers || []).filter(
                    (offer) => offer.status === RIDE_OFFER_STATUS.PENDING
                  ).length;
                  return (
                    <RideRequestCard
                      key={req.id}
                      rideRequest={req}
                      showPassenger={false}
                      actions={
                        <>
                          <Link
                            to={`/ride-requests/${req.id}`}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                              pendingOfferCount > 0
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            {pendingOfferCount > 0
                              ? `Review ${pendingOfferCount} Offer${pendingOfferCount === 1 ? '' : 's'} →`
                              : 'Offers & Matches'}
                          </Link>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(req)}
                              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                            >
                              Cancel
                            </button>
                          )}
                        </>
                      }
                    />
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
                <div className="text-4xl" aria-hidden="true">🙋</div>
                <h2 className="text-lg font-bold text-gray-900">No ride requests found</h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  Need a lift? Publish your route and desired time so drivers in your community can send you offers.
                </p>
                <Link
                  to="/ride-requests/new"
                  className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
                >
                  Create Ride Request
                </Link>
              </div>
            )}
          </>
        ) : loadingOffers ? (
          <LoadingSpinner label="Loading offers you sent..." />
        ) : myOffers.length > 0 ? (
          <div className="space-y-4">
            {myOffers.map((offer) => (
              <article
                key={offer.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={offer.status} />
                    <span className="text-sm font-bold text-indigo-700">
                      Offered {formatCurrency(offer.proposedContrib)}
                    </span>
                  </div>
                  {offer.rideRequest && (
                    <Link
                      to={`/ride-requests/${offer.rideRequest.id}`}
                      className="text-base font-bold text-gray-900 hover:text-indigo-600 block"
                    >
                      {offer.rideRequest.origin} → {offer.rideRequest.destination}
                    </Link>
                  )}
                  <p className="text-xs text-gray-500">
                    Passenger: <span className="font-semibold text-gray-700">{offer.rideRequest?.passenger?.name || 'Member'}</span>
                    {offer.rideRequest?.desiredDeparture && (
                      <> · 🕒 {formatDateTime(offer.rideRequest.desiredDeparture)}</>
                    )}
                  </p>
                  {offer.message && (
                    <p className="text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-1.5">
                      “{offer.message}”
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/ride-requests/${offer.rideRequestId}`}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                  >
                    View Request
                  </Link>
                  {offer.status === RIDE_OFFER_STATUS.PENDING && (
                    <button
                      type="button"
                      onClick={() => setWithdrawTarget(offer)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">💬</div>
            <h2 className="text-lg font-bold text-gray-900">No ride offers sent yet</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Browse open passenger requests on the Discover page to offer a seat on your trip.
            </p>
            <Link
              to="/discover"
              className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
            >
              Browse Passenger Requests
            </Link>
          </div>
        )}
      </div>

      {/* Cancel Request Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Ride Request?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Request
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {busy ? 'Cancelling...' : 'Cancel Request'}
            </button>
          </>
        }
      >
        <p>
          Cancel your ride request from{' '}
          <span className="font-semibold text-gray-900">{cancelTarget?.origin}</span> to{' '}
          <span className="font-semibold text-gray-900">{cancelTarget?.destination}</span>? Pending
          driver offers on this request will be declined.
        </p>
      </Modal>

      {/* Withdraw Offer Modal */}
      <Modal
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        title="Withdraw Ride Offer?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setWithdrawTarget(null)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Offer
            </button>
            <button
              type="button"
              onClick={handleConfirmWithdraw}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {busy ? 'Withdrawing...' : 'Withdraw Offer'}
            </button>
          </>
        }
      >
        <p>Are you sure you want to withdraw your ride offer?</p>
      </Modal>
    </AppLayout>
  );
}
