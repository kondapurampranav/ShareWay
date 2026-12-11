// client/src/pages/commutes/CommuteDetailPage.jsx
// Detailed view of a commute: passengers can request seats, drivers can manage seat requests & bookings.

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import UserCard from '../../components/cards/UserCard';
import PendingNegotiationNotice from '../../components/common/PendingNegotiationNotice';
import NegotiationOutcomeNotice from '../../components/common/NegotiationOutcomeNotice';
import InputField from '../../components/forms/InputField';
import SelectField from '../../components/forms/SelectField';
import FormError from '../../components/forms/FormError';
import * as commuteService from '../../services/commuteService';
import * as bookingService from '../../services/bookingService';
import * as ratingService from '../../services/ratingService';
import { COMMUTE_STATUS, BOOKING_STATUS } from '../../utils/constants';
import { getPendingProposal } from '../../utils/bookingProposals';
import { formatDateTime, formatCurrency, getErrorMessage } from '../../utils/formatters';

export default function CommuteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [commute, setCommute] = useState(null);
  const [driverRatings, setDriverRatings] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Passenger booking form state
  const [seatsBooked, setSeatsBooked] = useState('1');
  const [proposedContribution, setProposedContribution] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);

  // Driver management state
  const [actionBusyId, setActionBusyId] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.getById(id);
      const data = res.data?.data;
      setCommute(data);
      setProposedContribution(String(Number(data?.contributionPerSeat ?? 0)));

      if (data?.driverId) {
        ratingService
          .getUserRatings(data.driverId)
          .then((r) => setDriverRatings(r.data?.data || null))
          .catch(() => {});
      }

      if (data && user && data.driverId === user.id) {
        const bRes = await commuteService.getBookings(id).catch(() => null);
        setBookings(bRes?.data?.data || data.bookings || []);
      } else {
        setBookings(data?.bookings || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load commute details.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isDriver = Boolean(commute && user && commute.driverId === user.id);
  const isFuture = commute ? new Date(commute.departureTime) > new Date() : false;
  const canBook =
    Boolean(commute) &&
    !isDriver &&
    commute.status === COMMUTE_STATUS.SCHEDULED &&
    commute.availableSeats > 0 &&
    isFuture;

  const myExistingBooking = !isDriver
    ? (commute?.bookings || []).find(
        (b) =>
          b.passengerId === user?.id &&
          [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(b.status)
      )
    : null;

  const handleBookSeat = async (e) => {
    e.preventDefault();
    setBookingError(null);
    const seats = Number(seatsBooked) || 1;
    const contrib =
      proposedContribution !== '' ? Number(proposedContribution) : Number(commute.contributionPerSeat);

    if (seats < 1 || seats > commute.availableSeats) {
      setBookingError(`Please select between 1 and ${commute.availableSeats} seats.`);
      return;
    }

    try {
      setBookingSubmitting(true);
      const res = await bookingService.create(commute.id, {
        seatsBooked: seats,
        agreedContribution: contrib,
      });
      const created = res.data?.data;
      navigate(created?.id ? `/bookings/${created.id}` : '/bookings');
    } catch (err) {
      setBookingError(getErrorMessage(err, 'Unable to submit seat request.'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      setActionBusyId(bookingId);
      setError(null);
      await bookingService.updateStatus(bookingId, status);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update booking status.'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    try {
      setActionBusyId(bookingId);
      setError(null);
      await bookingService.complete(bookingId);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to complete booking.'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelCommute = async () => {
    try {
      setCancelling(true);
      await commuteService.cancel(commute.id);
      setShowCancelModal(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel commute.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <LoadingSpinner label="Loading commute details..." />
      </AppLayout>
    );
  }

  if (!commute) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <FormError message={error || 'Commute not found.'} />
        <div className="mt-4">
          <Link to="/discover" className="text-sm font-semibold text-indigo-600 hover:underline">
            ← Back to Discover
          </Link>
        </div>
      </AppLayout>
    );
  }

  const seatOptions = Array.from({ length: Math.max(1, commute.availableSeats) }, (_, idx) => ({
    value: String(idx + 1),
    label: `${idx + 1} seat${idx === 0 ? '' : 's'}`,
  }));

  return (
    <AppLayout maxWidth="max-w-4xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={isDriver ? '/commutes' : '/discover'}
            className="text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
          >
            ← Back to {isDriver ? 'My Commutes' : 'Discover'}
          </Link>

          {isDriver && commute.status === COMMUTE_STATUS.SCHEDULED && (
            <div className="flex items-center gap-2">
              <Link
                to={`/commutes/${commute.id}/edit`}
                className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition"
              >
                Edit Commute
              </Link>
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
              >
                Cancel Commute
              </button>
            </div>
          )}
        </div>

        <FormError message={error} />

        {/* Commute Summary Card */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge status={commute.status} />
                <Badge status={commute.vehicleType} />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2 flex-wrap">
                <span>{commute.origin}</span>
                <span aria-hidden="true" className="text-indigo-500">→</span>
                <span>{commute.destination}</span>
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                🕒 Departure: {formatDateTime(commute.departureTime)}
              </p>
            </div>

            <div className="sm:text-right bg-indigo-50/70 border border-indigo-100 rounded-2xl px-5 py-3 shrink-0">
              <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider block">
                Contribution
              </span>
              <span className="text-2xl font-bold text-indigo-800">
                {formatCurrency(commute.contributionPerSeat)}
              </span>
              <span className="text-xs text-indigo-600 block">per seat</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                Available Seats
              </span>
              <span className="text-base font-bold text-gray-900">
                {commute.availableSeats} / {commute.totalSeats} open
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                Vehicle
              </span>
              <span className="text-base font-bold text-gray-900">{commute.vehicleType}</span>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                Status
              </span>
              <span className="text-base font-bold text-gray-900">{commute.status}</span>
            </div>
          </div>

          {commute.notes && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Driver Notes
              </span>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{commute.notes}</p>
            </div>
          )}
        </section>

        {/* Driver Card */}
        {commute.driver && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
              Driver
            </h2>
            <UserCard
              user={commute.driver}
              subtitle={commute.driver.email}
              averageRating={driverRatings?.averageScore ?? undefined}
              ratingCount={driverRatings?.totalRatings}
              actions={
                !isDriver && (
                  <Link
                    to={`/report/${commute.driver.id}`}
                    className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                  >
                    Report User
                  </Link>
                )
              }
            />
          </section>
        )}

        {/* Passenger Seat Booking Box */}
        {!isDriver && (
          <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Book a Seat</h2>
            <p className="text-xs text-gray-500 mb-5">
              Request seats on this commute or propose your preferred per-seat contribution.
            </p>

            {myExistingBooking ? (
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-indigo-950">
                    You already have a {myExistingBooking.status} booking on this commute.
                  </p>
                  <p className="text-xs text-indigo-700 mt-0.5">
                    Seats: {myExistingBooking.seatsBooked} · Contribution:{' '}
                    {formatCurrency(myExistingBooking.agreedContribution)}
                  </p>
                </div>
                <Link
                  to={`/bookings/${myExistingBooking.id}`}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition text-center"
                >
                  View Booking →
                </Link>
              </div>
            ) : canBook ? (
              <form onSubmit={handleBookSeat} className="space-y-4">
                <FormError message={bookingError} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectField
                    label="Seats Requested"
                    name="seatsBooked"
                    value={seatsBooked}
                    onChange={(e) => setSeatsBooked(e.target.value)}
                    options={seatOptions}
                    required
                  />
                  <InputField
                    label="Contribution Per Seat (₹)"
                    name="proposedContribution"
                    type="number"
                    min={0}
                    step="1"
                    value={proposedContribution}
                    onChange={(e) => setProposedContribution(e.target.value)}
                    hint={`Listed rate: ${formatCurrency(commute.contributionPerSeat)}`}
                    required
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-gray-500">
                    Booking contribution:{' '}
                    <span className="font-bold text-gray-900">
                      {formatCurrency(Number(proposedContribution || 0))}
                    </span>
                  </p>
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
                  >
                    {bookingSubmitting ? 'Sending Request...' : 'Request Seat'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-600">
                {commute.status !== COMMUTE_STATUS.SCHEDULED
                  ? `This commute is ${commute.status.toLowerCase()} and not accepting bookings.`
                  : !isFuture
                  ? 'This commute has already departed.'
                  : 'No seats are currently available on this commute.'}
              </div>
            )}
          </section>
        )}

        {/* Driver: Seat Requests & Bookings Table */}
        {isDriver && (
          <section className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Seat Requests & Bookings ({bookings.length})
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Accept or decline incoming passenger requests for this commute
                </p>
              </div>
            </div>

            {bookings.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge status={b.status} />
                        <span className="text-sm font-semibold text-gray-900">
                          {b.seatsBooked} seat{b.seatsBooked === 1 ? '' : 's'} ·{' '}
                          {formatCurrency(b.agreedContribution)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Booking ID: <span className="font-mono">{b.id.slice(0, 8)}</span>
                      </p>
                      <PendingNegotiationNotice booking={b} className="mt-2" />
                      <NegotiationOutcomeNotice booking={b} className="mt-2" />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === BOOKING_STATUS.PENDING && (
                        <>
                          <button
                            type="button"
                            disabled={
                              actionBusyId === b.id || Boolean(getPendingProposal(b))
                            }
                            title={
                              getPendingProposal(b)
                                ? 'Respond to the pending negotiation first'
                                : undefined
                            }
                            onClick={() => handleBookingStatus(b.id, BOOKING_STATUS.ACCEPTED)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === b.id}
                            onClick={() => handleBookingStatus(b.id, BOOKING_STATUS.REJECTED)}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {b.status === BOOKING_STATUS.ACCEPTED && (
                        <button
                          type="button"
                          disabled={actionBusyId === b.id}
                          onClick={() => handleCompleteBooking(b.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition disabled:opacity-60"
                        >
                          Mark Completed
                        </button>
                      )}

                      <Link
                        to={`/bookings/${b.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-gray-400">
                No seat requests received for this commute yet.
              </div>
            )}
          </section>
        )}
      </div>

      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel this commute?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCancelModal(false)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Commute
            </button>
            <button
              type="button"
              onClick={handleCancelCommute}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
            </button>
          </>
        }
      >
        <p>
          Cancelling this commute will automatically cancel all pending and accepted bookings for
          this trip.
        </p>
      </Modal>
    </AppLayout>
  );
}
