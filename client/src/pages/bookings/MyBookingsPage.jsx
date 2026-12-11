// client/src/pages/bookings/MyBookingsPage.jsx
// Lists user's bookings as passenger or driver with status filters and actions.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import BookingCard from '../../components/cards/BookingCard';
import FormError from '../../components/forms/FormError';
import { useBookings } from '../../hooks/useBookings';
import { BOOKING_STATUS } from '../../utils/constants';
import { getPendingProposal } from '../../utils/bookingProposals';
import { getErrorMessage } from '../../utils/formatters';

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: BOOKING_STATUS.PENDING },
  { label: 'Accepted', value: BOOKING_STATUS.ACCEPTED },
  { label: 'Completed', value: BOOKING_STATUS.COMPLETED },
  { label: 'Rejected', value: BOOKING_STATUS.REJECTED },
  { label: 'Cancelled', value: BOOKING_STATUS.CANCELLED },
];

export default function MyBookingsPage() {
  const [roleTab, setRoleTab] = useState('passenger'); // 'passenger' | 'driver'
  const [statusFilter, setStatusFilter] = useState('');
  const { bookings, loading, error, fetchBookings, updateStatus, completeBooking } = useBookings();

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  useEffect(() => {
    const params = { as: roleTab };
    if (statusFilter) params.status = statusFilter;
    fetchBookings(params);
  }, [roleTab, statusFilter, fetchBookings]);

  const handleStatusUpdate = async (id, status) => {
    try {
      setBusyId(id);
      setActionError(null);
      await updateStatus(id, status);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Failed to update booking status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (id) => {
    try {
      setBusyId(id);
      setActionError(null);
      await completeBooking(id);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Failed to mark booking as completed.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await handleStatusUpdate(cancelTarget.id, BOOKING_STATUS.CANCELLED);
    setCancelTarget(null);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Bookings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your booked seats, incoming passenger requests, and trip completions
            </p>
          </div>
          <Link
            to="/discover"
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
          >
            🔍 Find More Rides
          </Link>
        </div>

        {/* Role Switcher */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRoleTab('passenger')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              roleTab === 'passenger'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🎒 As Passenger
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('driver')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              roleTab === 'driver'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🚗 As Driver
          </button>
        </div>

        {/* Status Filter Pills */}
        <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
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

        <FormError message={error || actionError} />

        {loading ? (
          <LoadingSpinner label="Loading bookings..." />
        ) : bookings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bookings.map((b) => {
              const canNegotiate = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(
                b.status
              );
              const hasPendingNegotiation = Boolean(getPendingProposal(b));
              return (
                <BookingCard
                  key={b.id}
                  booking={b}
                  role={roleTab}
                  actions={
                    <>
                      {roleTab === 'driver' && b.status === BOOKING_STATUS.PENDING && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === b.id || hasPendingNegotiation}
                            title={
                              hasPendingNegotiation
                                ? 'Respond to the pending negotiation first'
                                : undefined
                            }
                            onClick={() => handleStatusUpdate(b.id, BOOKING_STATUS.ACCEPTED)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleStatusUpdate(b.id, BOOKING_STATUS.REJECTED)}
                            className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {b.status === BOOKING_STATUS.ACCEPTED && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handleComplete(b.id)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition disabled:opacity-60"
                        >
                          Complete
                        </button>
                      )}

                      {canNegotiate && (
                        <>
                          <Link
                            to={`/bookings/${b.id}/negotiate`}
                            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
                          >
                            Negotiate
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => setCancelTarget(b)}
                            className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {b.status === BOOKING_STATUS.COMPLETED && (
                        <Link
                          to={`/rate/${b.id}`}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition"
                        >
                          ★ Rate
                        </Link>
                      )}

                      <Link
                        to={`/bookings/${b.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                      >
                        Details
                      </Link>
                    </>
                  }
                />
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">🎟️</div>
            <h2 className="text-lg font-bold text-gray-900">No bookings found</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              {roleTab === 'passenger'
                ? 'Explore available community commutes and request a seat to get started.'
                : 'When passengers request seats on your commutes, they will appear here.'}
            </p>
            <Link
              to={roleTab === 'passenger' ? '/discover' : '/commutes'}
              className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
            >
              {roleTab === 'passenger' ? 'Discover Rides' : 'View My Commutes'}
            </Link>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booking?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Booking
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={busyId === cancelTarget?.id}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {busyId === cancelTarget?.id ? 'Cancelling...' : 'Confirm Cancel'}
            </button>
          </>
        }
      >
        <p>
          Are you sure you want to cancel this booking? If seats were already reserved, they will be
          released back to the commute.
        </p>
      </Modal>
    </AppLayout>
  );
}
