// client/src/utils/bookingProposals.js
// Helpers for reading contribution negotiations from booking payloads.
// Backend responses attach the single most recent proposal (any status).

import { BOOKING_STATUS, CONTRIBUTION_PROPOSAL_STATUS } from './constants';

const NEGOTIABLE_BOOKING_STATUSES = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED];

// Latest proposal regardless of status, only while the booking can still be negotiated.
export function getLatestProposal(booking) {
  if (!NEGOTIABLE_BOOKING_STATUSES.includes(booking?.status)) {
    return null;
  }

  const proposals = booking?.contributionProposals || [];
  return (
    proposals.find((proposal) => proposal?.status) || null
  );
}

export function getPendingProposal(booking) {
  const latest = getLatestProposal(booking);
  return latest?.status === CONTRIBUTION_PROPOSAL_STATUS.PENDING ? latest : null;
}

export function getResolvedProposal(booking) {
  const latest = getLatestProposal(booking);
  if (!latest) return null;

  const resolved = [
    CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED,
    CONTRIBUTION_PROPOSAL_STATUS.REJECTED,
  ].includes(latest.status);

  return resolved ? latest : null;
}
