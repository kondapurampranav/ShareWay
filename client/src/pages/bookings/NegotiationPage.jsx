// client/src/pages/bookings/NegotiationPage.jsx
// Propose and respond to contribution negotiation proposals on a booking.

import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import NegotiationOutcomeNotice from '../../components/common/NegotiationOutcomeNotice';
import InputField from '../../components/forms/InputField';
import FormError from '../../components/forms/FormError';
import * as bookingService from '../../services/bookingService';
import * as notificationService from '../../services/notificationService';
import {
  BOOKING_STATUS,
  CONTRIBUTION_PROPOSAL_STATUS,
  NOTIFICATION_TYPE,
} from '../../utils/constants';
import { getPendingProposal } from '../../utils/bookingProposals';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function NegotiationPage() {
  const { id: bookingId } = useParams();
  const [searchParams] = useSearchParams();
  const queryProposalId = searchParams.get('proposalId');
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [incomingProposal, setIncomingProposal] = useState(null);
  const [submittedProposal, setSubmittedProposal] = useState(null);
  const [proposalAmount, setProposalAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [responding, setResponding] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const loadNegotiationState = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingRes, notifRes] = await Promise.all([
        bookingService.getById(bookingId),
        notificationService.list().catch(() => null),
      ]);

      const b = bookingRes.data?.data;
      setBooking(b);
      setProposalAmount(String(Number(b?.agreedContribution ?? 0)));

      // 1. Backend attaches the most recent proposal (any status). If it is
      // still pending, show it as either "waiting" (proposer) or "act" (respondent).
      const embeddedLatest = (b?.contributionProposals || [])[0] || null;
      const embeddedPending =
        embeddedLatest?.status === CONTRIBUTION_PROPOSAL_STATUS.PENDING
          ? embeddedLatest
          : null;

      if (embeddedPending) {
        const proposalView = {
          id: embeddedPending.id,
          amount: embeddedPending.amount,
          proposedBy: embeddedPending.proposedBy,
          status: embeddedPending.status,
          createdAt: embeddedPending.createdAt,
        };
        if (embeddedPending.proposedBy === user?.id) {
          setSubmittedProposal(proposalView);
          setIncomingProposal(null);
        } else {
          setIncomingProposal(proposalView);
          setSubmittedProposal(null);
        }
        return;
      }

      // 2. Otherwise resolve latest CONTRIBUTION_PROPOSAL notification for this booking
      const notifs = notifRes?.data?.data?.notifications || [];
      const proposalNotifs = notifs.filter(
        (n) =>
          n.type === NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL &&
          n.metadata?.bookingId === bookingId
      );

      const resolvedIds = new Set(
        notifs
          .filter(
            (n) =>
              [
                NOTIFICATION_TYPE.CONTRIBUTION_ACCEPTED,
                NOTIFICATION_TYPE.CONTRIBUTION_REJECTED,
              ].includes(n.type) && n.metadata?.bookingId === bookingId
          )
          .map((n) => n.metadata?.proposalId)
          .filter(Boolean)
      );

      const activeFromQuery = queryProposalId
        ? proposalNotifs.find((n) => n.metadata?.proposalId === queryProposalId)
        : null;
      const latestUnresolved = proposalNotifs.find(
        (n) => n.metadata?.proposalId && !resolvedIds.has(n.metadata.proposalId)
      );

      const picked = activeFromQuery || latestUnresolved;
      if (picked?.metadata?.proposalId) {
        setIncomingProposal({
          id: picked.metadata.proposalId,
          amount: picked.metadata.amount,
          createdAt: picked.createdAt,
          fromNotification: true,
        });
      } else if (queryProposalId) {
        setIncomingProposal({
          id: queryProposalId,
          amount: null,
          fromNotification: true,
        });
      } else {
        setIncomingProposal(null);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load booking negotiation details.'));
    } finally {
      setLoading(false);
    }
  }, [bookingId, queryProposalId, user?.id]);

  useEffect(() => {
    loadNegotiationState();
  }, [loadNegotiationState]);

  const handlePropose = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const amount = Number(proposalAmount);
    if (Number.isNaN(amount) || amount < 0) {
      setError('Proposed contribution must be a non-negative number.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await bookingService.proposeContribution(bookingId, amount);
      const created = res.data?.data;
      setSubmittedProposal(created);
      setSuccessMsg(
        `Proposal for ${formatCurrency(amount)} sent! Waiting for the other participant to respond.`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit contribution proposal.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (status) => {
    if (!incomingProposal?.id) return;
    setError(null);
    setSuccessMsg(null);

    try {
      setResponding(true);
      await bookingService.respondContribution(bookingId, incomingProposal.id, status);
      setIncomingProposal(null);
      // Reload so the resolved proposal (and updated agreed contribution) is
      // reflected on both participants' screens.
      await loadNegotiationState();
      setSuccessMsg(
        status === CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED
          ? 'Proposal accepted! Agreed contribution has been updated.'
          : 'Proposal declined. Original contribution remains unchanged.'
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to respond to proposal.'));
    } finally {
      setResponding(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-2xl">
        <LoadingSpinner label="Loading negotiation details..." />
      </AppLayout>
    );
  }

  if (!booking) {
    return (
      <AppLayout maxWidth="max-w-2xl">
        <FormError message={error || 'Booking not found.'} />
      </AppLayout>
    );
  }

  const canNegotiate = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(booking.status);
  const hasPendingProposal = Boolean(getPendingProposal(booking));
  const canRespondIncoming =
    Boolean(incomingProposal) &&
    (!incomingProposal.proposedBy || incomingProposal.proposedBy !== user?.id);

  return (
    <AppLayout maxWidth="max-w-2xl">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to={`/bookings/${bookingId}`}
            className="text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
          >
            ← Back to Booking Details
          </Link>
        </div>

        {/* Summary Card */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge status={booking.status} />
              <h1 className="text-xl font-bold text-gray-900 mt-2">
                Negotiate Cost Contribution
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {booking.commute?.origin} → {booking.commute?.destination}
              </p>
              {booking.commute?.departureTime && (
                <p className="text-xs text-gray-400 mt-1">
                  🕒 {formatDateTime(booking.commute.departureTime)}
                </p>
              )}
            </div>
            <div className="text-right bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-3 shrink-0">
              <span className="text-[11px] font-semibold text-indigo-600 uppercase block">
                Current Agreed
              </span>
              <span className="text-xl font-bold text-indigo-800">
                {formatCurrency(booking.agreedContribution)}
              </span>
            </div>
          </div>
        </section>

        <FormError message={error} />

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium"
          >
            ✓ {successMsg}
          </div>
        )}

        {/* Result of the proposer's last negotiation */}
        <NegotiationOutcomeNotice booking={booking} />

        {/* Incoming Proposal to Respond To */}
        {canRespondIncoming && canNegotiate && (
          <section className="bg-amber-50/70 rounded-3xl border border-amber-200 p-6 sm:p-8 space-y-4">
            <div>
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                Incoming Proposal
              </span>
              <h2 className="text-lg font-bold text-gray-900 mt-1">
                {incomingProposal.amount !== null && incomingProposal.amount !== undefined
                  ? `Proposed Amount: ${formatCurrency(incomingProposal.amount)}`
                  : 'Counter-proposal awaiting your response'}
              </h2>
              <p className="text-xs text-amber-800 mt-1">
                Accepting updates the booking's agreed contribution immediately.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={responding}
                onClick={() => handleRespond(CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-sm disabled:opacity-60"
              >
                {responding ? 'Processing...' : '✓ Accept Proposal'}
              </button>
              <button
                type="button"
                disabled={responding}
                onClick={() => handleRespond(CONTRIBUTION_PROPOSAL_STATUS.REJECTED)}
                className="px-5 py-2.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition disabled:opacity-60"
              >
                ✕ Decline Proposal
              </button>
            </div>
          </section>
        )}

        {/* Submitted Pending Proposal Notice */}
        {submittedProposal && (
          <section className="bg-indigo-50/70 rounded-3xl border border-indigo-100 p-6 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                Your Active Proposal
              </span>
              <Badge status={submittedProposal.status} />
            </div>
            <p className="text-sm font-semibold text-indigo-950">
              Proposed {formatCurrency(submittedProposal.amount)}
            </p>
            <p className="text-xs text-indigo-700">
              The other participant has been notified and can accept or decline this amount.
            </p>
          </section>
        )}

        {/* Propose New Amount Form */}
        {!canNegotiate ? (
          <div className="p-5 rounded-2xl bg-gray-100 border border-gray-200 text-sm text-gray-600">
            Contribution negotiation is closed because this booking is{' '}
            <span className="font-semibold">{booking.status}</span>.
          </div>
        ) : hasPendingProposal ? (
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
            A negotiation is already in progress. Resolve the current proposal before proposing a
            new amount.
          </div>
        ) : (
          <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Propose a Contribution</h2>
            <p className="text-xs text-gray-500 mb-5">
              Suggest a fair shared fuel/travel contribution. Only one pending proposal can be
              active at a time.
            </p>

            <form onSubmit={handlePropose} className="space-y-4">
              <InputField
                label="Proposed Contribution Amount (₹)"
                name="proposalAmount"
                type="number"
                min={0}
                step="1"
                value={proposalAmount}
                onChange={(e) => setProposalAmount(e.target.value)}
                required
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link
                  to={`/bookings/${bookingId}`}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send Proposal'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </AppLayout>
  );
}
