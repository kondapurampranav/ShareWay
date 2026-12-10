// client/src/pages/ride-requests/RideRequestDetailPage.jsx
// View ride request details, matching commutes, incoming driver offers, or submit a driver offer.

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import CommuteCard from '../../components/cards/CommuteCard';
import UserCard from '../../components/cards/UserCard';
import InputField from '../../components/forms/InputField';
import SelectField from '../../components/forms/SelectField';
import FormError from '../../components/forms/FormError';
import * as rideRequestService from '../../services/rideRequestService';
import * as commuteService from '../../services/commuteService';
import * as ratingService from '../../services/ratingService';
import { RIDE_REQUEST_STATUS, RIDE_OFFER_STATUS, COMMUTE_STATUS } from '../../utils/constants';
import { formatDateTime, formatCurrency, getErrorMessage } from '../../utils/formatters';

export default function RideRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [rideRequest, setRideRequest] = useState(null);
  const [offers, setOffers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [driverCommutes, setDriverCommutes] = useState([]);
  const [passengerRating, setPassengerRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Driver offer form
  const [proposedContrib, setProposedContrib] = useState('');
  const [linkedCommuteId, setLinkedCommuteId] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState(null);

  // Action states
  const [busyOfferId, setBusyOfferId] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, offersRes] = await Promise.all([
        rideRequestService.getById(id),
        rideRequestService.getOffersForRequest(id).catch(() => ({ data: { data: [] } })),
      ]);

      const reqData = reqRes.data?.data;
      setRideRequest(reqData);
      setOffers(offersRes.data?.data || []);
      setProposedContrib(String(Number(reqData?.maxContribution ?? 0)));

      if (reqData?.passengerId) {
        ratingService
          .getUserRatings(reqData.passengerId)
          .then((r) => setPassengerRating(r.data?.data || null))
          .catch(() => {});
      }

      if (reqData && user) {
        if (reqData.passengerId === user.id) {
          const matchRes = await rideRequestService.getMatches(id).catch(() => null);
          setMatches(matchRes?.data?.data?.matches || []);
        } else {
          const myCommutesRes = await commuteService
            .list({ status: COMMUTE_STATUS.SCHEDULED })
            .catch(() => null);
          const available = (myCommutesRes?.data?.data || []).filter((c) => c.availableSeats > 0);
          setDriverCommutes(available);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load ride request details.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isOwner = Boolean(rideRequest && user && rideRequest.passengerId === user.id);
  const isActive =
    rideRequest &&
    [RIDE_REQUEST_STATUS.OPEN, RIDE_REQUEST_STATUS.OFFER_RECEIVED].includes(rideRequest.status);

  const myPendingOffer = !isOwner
    ? offers.find((o) => o.driverId === user?.id && o.status === RIDE_OFFER_STATUS.PENDING)
    : null;

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    setOfferError(null);
    const amount = Number(proposedContrib);
    if (Number.isNaN(amount) || amount < 0) {
      setOfferError('Please enter a valid non-negative contribution amount.');
      return;
    }

    try {
      setOfferSubmitting(true);
      await rideRequestService.createOffer(id, {
        proposedContrib: amount,
        commuteId: linkedCommuteId || undefined,
        message: offerMessage.trim() || undefined,
      });
      setOfferMessage('');
      await loadData();
    } catch (err) {
      setOfferError(getErrorMessage(err, 'Failed to submit ride offer.'));
    } finally {
      setOfferSubmitting(false);
    }
  };

  const handleRespondOffer = async (offerId, status) => {
    try {
      setBusyOfferId(offerId);
      setError(null);
      const res = await rideRequestService.respondToOffer(offerId, status);
      const result = res.data?.data;
      if (status === RIDE_OFFER_STATUS.ACCEPTED && result?.booking?.id) {
        navigate(`/bookings/${result.booking.id}`);
        return;
      }
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to respond to offer.'));
    } finally {
      setBusyOfferId(null);
    }
  };

  const handleWithdrawOffer = async (offerId) => {
    try {
      setBusyOfferId(offerId);
      await rideRequestService.withdrawOffer(offerId);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to withdraw offer.'));
    } finally {
      setBusyOfferId(null);
    }
  };

  const handleCancelRequest = async () => {
    try {
      setCancelling(true);
      await rideRequestService.cancel(id);
      setShowCancelModal(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel ride request.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <LoadingSpinner label="Loading ride request..." />
      </AppLayout>
    );
  }

  if (!rideRequest) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <FormError message={error || 'Ride request not found.'} />
        <div className="mt-4">
          <Link to="/ride-requests" className="text-sm font-semibold text-indigo-600 hover:underline">
            ← Back to Ride Requests
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout maxWidth="max-w-4xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={isOwner ? '/ride-requests' : '/discover'}
            className="text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
          >
            ← Back to {isOwner ? 'My Ride Requests' : 'Discover'}
          </Link>

          {isOwner && isActive && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
            >
              Cancel Ride Request
            </button>
          )}
        </div>

        <FormError message={error} />

        {/* Summary Card */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge status={rideRequest.status} />
                {rideRequest.vehiclePreference && (
                  <Badge status={rideRequest.vehiclePreference} />
                )}
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2 flex-wrap">
                <span>{rideRequest.origin}</span>
                <span aria-hidden="true" className="text-indigo-500">→</span>
                <span>{rideRequest.destination}</span>
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                🕒 Desired Departure: {formatDateTime(rideRequest.desiredDeparture)}
              </p>
            </div>

            <div className="sm:text-right bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3 shrink-0">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block">
                Max Budget
              </span>
              <span className="text-2xl font-bold text-emerald-800">
                {formatCurrency(rideRequest.maxContribution)}
              </span>
            </div>
          </div>

          {rideRequest.notes && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Passenger Notes
              </span>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{rideRequest.notes}</p>
            </div>
          )}
        </section>

        {/* Passenger Card */}
        {rideRequest.passenger && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
              Passenger
            </h2>
            <UserCard
              user={rideRequest.passenger}
              subtitle={rideRequest.passenger.email}
              averageRating={passengerRating?.averageScore ?? undefined}
              ratingCount={passengerRating?.totalRatings}
              actions={
                !isOwner && (
                  <Link
                    to={`/report/${rideRequest.passenger.id}`}
                    className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                  >
                    Report User
                  </Link>
                )
              }
            />
          </section>
        )}

        {/* Driver Offer Submission Form (for non-owner drivers) */}
        {!isOwner && isActive && new Date(rideRequest.desiredDeparture) > new Date() && (
          <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Offer This Ride</h2>
            <p className="text-xs text-gray-500 mb-5">
              Propose your contribution amount and optionally link one of your scheduled commutes.
            </p>

            {myPendingOffer ? (
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-indigo-950">
                    You have a pending offer of {formatCurrency(myPendingOffer.proposedContrib)}.
                  </p>
                  {myPendingOffer.message && (
                    <p className="text-xs text-indigo-700 mt-0.5">“{myPendingOffer.message}”</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busyOfferId === myPendingOffer.id}
                  onClick={() => handleWithdrawOffer(myPendingOffer.id)}
                  className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition"
                >
                  Withdraw Offer
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitOffer} className="space-y-4">
                <FormError message={offerError} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    label="Proposed Contribution (₹)"
                    name="proposedContrib"
                    type="number"
                    min={0}
                    step="1"
                    value={proposedContrib}
                    onChange={(e) => setProposedContrib(e.target.value)}
                    required
                  />
                  <SelectField
                    label="Link Scheduled Commute (Optional)"
                    name="linkedCommuteId"
                    value={linkedCommuteId}
                    onChange={(e) => setLinkedCommuteId(e.target.value)}
                    placeholder="Create standalone ride on accept"
                    options={driverCommutes.map((c) => ({
                      value: c.id,
                      label: `${c.origin} → ${c.destination} (${formatDateTime(c.departureTime)})`,
                    }))}
                  />
                </div>
                <InputField
                  label="Message to Passenger (Optional)"
                  name="offerMessage"
                  multiline
                  rows={2}
                  value={offerMessage}
                  onChange={(e) => setOfferMessage(e.target.value)}
                  placeholder="Share pickup details or vehicle info..."
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={offerSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
                  >
                    {offerSubmitting ? 'Submitting Offer...' : 'Send Ride Offer'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Incoming Offers (Visible to Owner or Driver's own offers) */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">
              {isOwner ? `Incoming Driver Offers (${offers.length})` : `Your Offers (${offers.length})`}
            </h2>
          </div>

          {offers.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status={offer.status} />
                      <span className="text-base font-bold text-indigo-700">
                        {formatCurrency(offer.proposedContrib)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      Driver: {offer.driver?.name || 'Community Member'}
                    </p>
                    {offer.message && (
                      <p className="text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-1.5">
                        “{offer.message}”
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOwner && offer.status === RIDE_OFFER_STATUS.PENDING && (
                      <>
                        <button
                          type="button"
                          disabled={busyOfferId === offer.id}
                          onClick={() => handleRespondOffer(offer.id, RIDE_OFFER_STATUS.ACCEPTED)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-60"
                        >
                          Accept & Confirm Booking
                        </button>
                        <button
                          type="button"
                          disabled={busyOfferId === offer.id}
                          onClick={() => handleRespondOffer(offer.id, RIDE_OFFER_STATUS.REJECTED)}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {!isOwner && offer.status === RIDE_OFFER_STATUS.PENDING && (
                      <button
                        type="button"
                        disabled={busyOfferId === offer.id}
                        onClick={() => handleWithdrawOffer(offer.id)}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-gray-400">
              No offers on this ride request yet.
            </div>
          )}
        </section>

        {/* Matching Community Commutes (Passenger Owner View) */}
        {isOwner && (
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Matching Community Commutes ({matches.length})
              </h2>
              <p className="text-xs text-gray-500">
                Scheduled drives along a similar route that currently have seats available
              </p>
            </div>

            {matches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {matches.map((c) => (
                  <CommuteCard
                    key={c.id}
                    commute={c}
                    actions={
                      <Link
                        to={`/commutes/${c.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                      >
                        View & Book Seat
                      </Link>
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-sm text-gray-400">
                No matching scheduled commutes found yet. Check back or wait for driver offers!
              </div>
            )}
          </section>
        )}
      </div>

      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Ride Request?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCancelModal(false)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Request
            </button>
            <button
              type="button"
              onClick={handleCancelRequest}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Request'}
            </button>
          </>
        }
      >
        <p>
          Are you sure you want to cancel this ride request? All pending offers will be automatically
          rejected.
        </p>
      </Modal>
    </AppLayout>
  );
}
