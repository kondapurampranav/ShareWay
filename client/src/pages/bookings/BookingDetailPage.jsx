// client/src/pages/bookings/BookingDetailPage.jsx
// Detailed booking view with participant info, status controls, negotiation, rating, and reporting.

import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import UserCard from '../../components/cards/UserCard';
import PendingNegotiationNotice from '../../components/common/PendingNegotiationNotice';
import NegotiationOutcomeNotice from '../../components/common/NegotiationOutcomeNotice';
import FormError from '../../components/forms/FormError';
import * as bookingService from '../../services/bookingService';
import * as ratingService from '../../services/ratingService';
import { BOOKING_STATUS } from '../../utils/constants';
import { getPendingProposal } from '../../utils/bookingProposals';
import { formatDateTime, formatCurrency, getErrorMessage } from '../../utils/formatters';

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [counterpartRating, setCounterpartRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingService.getById(id);
      const b = res.data?.data;
      setBooking(b);

      if (b && user) {
        const otherId = b.driverId === user.id ? b.passengerId : b.driverId;
        if (otherId) {
          ratingService
            .getUserRatings(otherId)
            .then((r) => setCounterpartRating(r.data?.data || null))
            .catch(() => {});
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load booking details.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleUpdateStatus = async (status) => {
    try {
      setBusy(true);
      setError(null);
      await bookingService.updateStatus(id, status);
      setShowCancelModal(false);
      await loadBooking();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update booking status.'));
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async () => {
    try {
      setBusy(true);
      setError(null);
      await bookingService.complete(id);
      await loadBooking();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to complete booking.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <LoadingSpinner label="Loading booking details..." />
      </AppLayout>
    );
  }

  if (!booking) {
    return (
      <AppLayout maxWidth="max-w-4xl">
        <FormError message={error || 'Booking not found.'} />
        <div className="mt-4">
          <Link to="/bookings" className="text-sm font-semibold text-indigo-600 hover:underline">
            ← Back to My Bookings
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isDriver = user?.id === booking.driverId;
  const counterpart = isDriver ? booking.passenger : booking.commute?.driver;
  const counterpartId = isDriver ? booking.passengerId : booking.driverId;
  const canNegotiate = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(booking.status);
  const hasPendingNegotiation = Boolean(getPendingProposal(booking));

  return (
    <AppLayout maxWidth="max-w-4xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/bookings"
            className="text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
          >
            ← Back to My Bookings
          </Link>

          {booking.commute?.id && (
            <Link
              to={`/commutes/${booking.commute.id}`}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View Commute Page →
            </Link>
          )}
        </div>

        <FormError message={error} />

        {/* Booking Summary */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge status={booking.status} />
                {booking.commute?.vehicleType && <Badge status={booking.commute.vehicleType} />}
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                  {isDriver ? 'You are the Driver' : 'You are the Passenger'}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2 flex-wrap">
                <span>{booking.commute?.origin || 'Origin'}</span>
                <span aria-hidden="true" className="text-indigo-500">→</span>
                <span>{booking.commute?.destination || 'Destination'}</span>
              </h1>
              {booking.commute?.departureTime && (
                <p className="text-sm text-gray-500 font-medium">
                  🕒 Departure: {formatDateTime(booking.commute.departureTime)}
                </p>
              )}
            </div>

            <div className="sm:text-right bg-indigo-50/70 border border-indigo-100 rounded-2xl px-5 py-3 shrink-0">
              <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider block">
                Agreed Contribution
              </span>
              <span className="text-2xl font-bold text-indigo-800">
                {formatCurrency(booking.agreedContribution)}
              </span>
              <span className="text-xs text-indigo-600 block">
                {booking.seatsBooked} seat{booking.seatsBooked === 1 ? '' : 's'} booked
              </span>
            </div>
          </div>

          {/* Meta timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                Booked On
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {formatDateTime(booking.createdAt)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                Seats Reserved
              </span>
              <span className="text-sm font-semibold text-gray-900">{booking.seatsBooked}</span>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-semibold text-gray-400 uppercase block mb-1">
                {booking.completedAt
                  ? 'Completed At'
                  : booking.cancelledAt
                  ? 'Cancelled At'
                  : 'Booking Reference'}
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {booking.completedAt
                  ? formatDateTime(booking.completedAt)
                  : booking.cancelledAt
                  ? formatDateTime(booking.cancelledAt)
                  : booking.id.slice(0, 8)}
              </span>
            </div>
          </div>

          <PendingNegotiationNotice booking={booking} />
          <NegotiationOutcomeNotice booking={booking} />

          {/* Action Bar */}
          <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center gap-3">
            {isDriver && booking.status === BOOKING_STATUS.PENDING && (
              <>
                <button
                  type="button"
                  disabled={busy || hasPendingNegotiation}
                  title={
                    hasPendingNegotiation
                      ? 'Respond to the pending negotiation first'
                      : undefined
                  }
                  onClick={() => handleUpdateStatus(BOOKING_STATUS.ACCEPTED)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Accept Booking
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUpdateStatus(BOOKING_STATUS.REJECTED)}
                  className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
                >
                  Reject Request
                </button>
              </>
            )}

            {booking.status === BOOKING_STATUS.ACCEPTED && (
              <button
                type="button"
                disabled={busy}
                onClick={handleComplete}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm disabled:opacity-60"
              >
                ✓ Mark Ride Completed
              </button>
            )}

            {canNegotiate && (
              <>
                <Link
                  to={`/bookings/${booking.id}/negotiate`}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
                >
                  💬 Negotiate Contribution
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowCancelModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition disabled:opacity-60"
                >
                  Cancel Booking
                </button>
              </>
            )}

            {booking.status === BOOKING_STATUS.COMPLETED && (
              <Link
                to={`/rate/${booking.id}`}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition shadow-sm"
              >
                ★ Rate {isDriver ? 'Passenger' : 'Driver'}
              </Link>
            )}

            {counterpartId && (
              <Link
                to={`/report/${counterpartId}`}
                className="ml-auto px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-semibold transition"
              >
                🛡️ Report Safety Issue
              </Link>
            )}
          </div>
        </section>

        {/* Counterpart Card */}
        {counterpart && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">
              {isDriver ? 'Passenger' : 'Driver'}
            </h2>
            <UserCard
              user={counterpart}
              subtitle={counterpart.email}
              averageRating={counterpartRating?.averageScore ?? undefined}
              ratingCount={counterpartRating?.totalRatings}
            />
          </section>
        )}
      </div>

      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel this booking?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCancelModal(false)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Booking
            </button>
            <button
              type="button"
              onClick={() => handleUpdateStatus(BOOKING_STATUS.CANCELLED)}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {busy ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </>
        }
      >
        <p>
          Are you sure you want to cancel this booking? Any reserved seats will be returned to the
          commute.
        </p>
      </Modal>
    </AppLayout>
  );
}
