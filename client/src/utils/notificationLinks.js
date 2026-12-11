// client/src/utils/notificationLinks.js
// Shared notification icon + deep-link mapping used by the notification center
// and the home "needs your attention" panel.

import { NOTIFICATION_TYPE } from './constants';

export const NOTIFICATION_TYPE_ICONS = {
  [NOTIFICATION_TYPE.BOOKING_REQUEST]: '🎟️',
  [NOTIFICATION_TYPE.BOOKING_ACCEPTED]: '✅',
  [NOTIFICATION_TYPE.BOOKING_REJECTED]: '❌',
  [NOTIFICATION_TYPE.BOOKING_CANCELLED]: '🚫',
  [NOTIFICATION_TYPE.OFFER_RECEIVED]: '💬',
  [NOTIFICATION_TYPE.OFFER_ACCEPTED]: '🤝',
  [NOTIFICATION_TYPE.OFFER_REJECTED]: '↩️',
  [NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL]: '💰',
  [NOTIFICATION_TYPE.CONTRIBUTION_ACCEPTED]: '💚',
  [NOTIFICATION_TYPE.CONTRIBUTION_REJECTED]: '💔',
  [NOTIFICATION_TYPE.COMMUTE_REMINDER]: '⏰',
  [NOTIFICATION_TYPE.TRIP_STATUS_UPDATE]: '🚗',
};

// Returns { to, label } for a notification, or null when it has no destination.
export function getNotificationLink(notif) {
  const meta = notif.metadata || {};
  if (notif.type === NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL && meta.bookingId) {
    const query = meta.proposalId ? `?proposalId=${meta.proposalId}` : '';
    return { to: `/bookings/${meta.bookingId}/negotiate${query}`, label: 'Review Proposal →' };
  }
  if (meta.bookingId) {
    return { to: `/bookings/${meta.bookingId}`, label: 'View Booking →' };
  }
  if (meta.rideRequestId) {
    return { to: `/ride-requests/${meta.rideRequestId}`, label: 'View Ride Request →' };
  }
  if (meta.commuteId) {
    return { to: `/commutes/${meta.commuteId}`, label: 'View Commute →' };
  }
  return null;
}

// Notifications that expect the user to do something right away.
export const ACTIONABLE_NOTIFICATION_TYPES = [
  NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL,
  NOTIFICATION_TYPE.OFFER_RECEIVED,
  NOTIFICATION_TYPE.BOOKING_REQUEST,
];
