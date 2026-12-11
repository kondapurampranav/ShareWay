// client/src/utils/bookingProposals.js
// Helpers for reading pending contribution negotiations from booking payloads.

import { CONTRIBUTION_PROPOSAL_STATUS } from './constants';

// Backend responses include only the latest pending proposal on each booking.
export function getPendingProposal(booking) {
  const proposals = booking?.contributionProposals || [];
  return (
    proposals.find(
      (proposal) => proposal.status === CONTRIBUTION_PROPOSAL_STATUS.PENDING
    ) || null
  );
}
