// client/src/components/common/PendingNegotiationNotice.jsx
// Shows a pending contribution negotiation directly on booking/seat-request
// cards so neither participant has to open the negotiation page to discover it.

import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';
import { getPendingProposal } from '../../utils/bookingProposals';

export default function PendingNegotiationNotice({ booking, className = '' }) {
  const { user } = useAuth();
  const proposal = getPendingProposal(booking);
  if (!proposal) return null;

  const isYours = proposal.proposedBy === user?.id;
  const isPassengerProposal = proposal.proposedBy === booking.passengerId;
  const author = isYours ? 'You' : isPassengerProposal ? 'Passenger' : 'Driver';
  const hint = isYours
    ? 'Waiting for the other participant to respond.'
    : 'Respond to this proposal before the booking can be accepted.';
  const query = proposal.id ? `?proposalId=${proposal.id}` : '';

  return (
    <div
      className={`rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-amber-900">
        <span className="font-bold">💬 Negotiation pending</span>
        <span>
          {author} proposed{' '}
          <span className="font-bold">{formatCurrency(proposal.amount)}</span>.
        </span>
        <Link
          to={`/bookings/${booking.id}/negotiate${query}`}
          className="ml-auto whitespace-nowrap font-bold text-amber-800 hover:text-amber-900 hover:underline"
        >
          Review →
        </Link>
      </div>
      <p className="mt-0.5 text-[11px] text-amber-800">{hint}</p>
    </div>
  );
}
