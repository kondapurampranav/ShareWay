// client/src/components/common/NegotiationOutcomeNotice.jsx
// Shows the result of the last contribution negotiation on booking screens so
// an accept/decline is visible to both participants, not just in notifications.

import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';
import { getResolvedProposal } from '../../utils/bookingProposals';
import { CONTRIBUTION_PROPOSAL_STATUS } from '../../utils/constants';

export default function NegotiationOutcomeNotice({ booking, className = '' }) {
  const { user } = useAuth();
  const proposal = getResolvedProposal(booking);
  if (!proposal) return null;

  const accepted = proposal.status === CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED;
  const isMine = proposal.proposedBy === user?.id;
  const proposer = proposal.proposedBy === booking.passengerId ? 'passenger' : 'driver';
  const amount = formatCurrency(proposal.amount);
  const agreed = formatCurrency(booking.agreedContribution);

  const tone = accepted
    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
    : 'border-rose-200 bg-rose-50 text-rose-900';
  const label = accepted
    ? isMine
      ? '💚 Negotiation accepted'
      : '💚 You accepted the proposal'
    : isMine
    ? '💔 Negotiation declined'
    : '💔 You declined the proposal';

  const message = accepted
    ? isMine
      ? `Your proposal of ${amount} was accepted. The agreed contribution is now ${agreed}.`
      : `You accepted the ${proposer}'s proposal of ${amount}. The agreed contribution is now ${agreed}.`
    : isMine
    ? `Your proposal of ${amount} was declined. The contribution stays at ${agreed}.`
    : `You declined the ${proposer}'s proposal of ${amount}. The contribution stays at ${agreed}.`;

  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${tone} ${className}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-bold">{label}</span>
        <span>{message}</span>
        <Link
          to={`/bookings/${booking.id}/negotiate`}
          className="ml-auto whitespace-nowrap font-bold underline hover:no-underline"
        >
          {accepted ? 'View →' : 'Propose again →'}
        </Link>
      </div>
    </div>
  );
}
