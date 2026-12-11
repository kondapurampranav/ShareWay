// client/src/pages/commutes/MyCommutesPage.jsx
// Driver's commutes list with status filters and quick management actions.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import CommuteCard from '../../components/cards/CommuteCard';
import FormError from '../../components/forms/FormError';
import { useCommutes } from '../../hooks/useCommutes';
import { COMMUTE_STATUS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Scheduled', value: COMMUTE_STATUS.SCHEDULED },
  { label: 'In Progress', value: COMMUTE_STATUS.IN_PROGRESS },
  { label: 'Completed', value: COMMUTE_STATUS.COMPLETED },
  { label: 'Cancelled', value: COMMUTE_STATUS.CANCELLED },
];

export default function MyCommutesPage() {
  const { commutes, loading, error, fetchDriverCommutes, cancelCommute } = useCommutes();
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchDriverCommutes(statusFilter ? { status: statusFilter } : {});
  }, [statusFilter, fetchDriverCommutes]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      setActionError(null);
      await cancelCommute(cancelTarget.id);
      setCancelTarget(null);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Failed to cancel commute.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Commutes</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage rides you are driving, review seat requests, and track upcoming trips
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/recurring"
              className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition shadow-sm"
            >
              🔁 Recurring Schedules
            </Link>
            <Link
              to="/commutes/new"
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
            >
              + Post Commute
            </Link>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <FormError message={error || actionError} />

        {/* Commutes Grid */}
        {loading ? (
          <LoadingSpinner label="Loading your commutes..." />
        ) : commutes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {commutes.map((commute) => (
              <CommuteCard
                key={commute.id}
                commute={commute}
                showDriver={false}
                actions={
                  <>
                    <Link
                      to={`/commutes/${commute.id}`}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                    >
                      View & Requests
                    </Link>
                    {commute.status === COMMUTE_STATUS.SCHEDULED && (
                      <>
                        <Link
                          to={`/commutes/${commute.id}/edit`}
                          className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(commute)}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">🚗</div>
            <h2 className="text-lg font-bold text-gray-900">No commutes found</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Share your daily drive or campus trip so verified community members can split travel costs with you.
            </p>
            <div className="pt-2">
              <Link
                to="/commutes/new"
                className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition shadow-sm"
              >
                Post Your First Commute
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Cancel confirmation modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Commute?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Commute
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Yes, Cancel Commute'}
            </button>
          </>
        }
      >
        <p className="text-gray-600">
          Are you sure you want to cancel your commute from{' '}
          <span className="font-semibold text-gray-900">{cancelTarget?.origin}</span> to{' '}
          <span className="font-semibold text-gray-900">{cancelTarget?.destination}</span>? Any
          pending or accepted bookings on this commute will also be cancelled.
        </p>
      </Modal>
    </AppLayout>
  );
}
