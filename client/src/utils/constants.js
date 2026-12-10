// client/src/utils/constants.js
// Keep in sync with server/src/config/constants.js
// OWNER: Member 1

export const ROLES = {
  MEMBER: 'MEMBER',
  COMMUNITY_ADMIN: 'COMMUNITY_ADMIN',
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
};

export const MEMBERSHIP_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export const BOOKING_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
  EXPIRED: 'EXPIRED',
};

export const COMMUTE_STATUS = {
  SCHEDULED: 'SCHEDULED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

export const RIDE_REQUEST_STATUS = {
  OPEN: 'OPEN',
  OFFER_RECEIVED: 'OFFER_RECEIVED',
  BOOKING_CONFIRMED: 'BOOKING_CONFIRMED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
};

export const RIDE_OFFER_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
};

export const CONTRIBUTION_PROPOSAL_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
};

export const REPORT_STATUS = {
  OPEN: 'OPEN',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED: 'RESOLVED',
  DISMISSED: 'DISMISSED',
};

export const NOTIFICATION_TYPE = {
  BOOKING_REQUEST: 'BOOKING_REQUEST',
  BOOKING_ACCEPTED: 'BOOKING_ACCEPTED',
  BOOKING_REJECTED: 'BOOKING_REJECTED',
  BOOKING_CANCELLED: 'BOOKING_CANCELLED',
  OFFER_RECEIVED: 'OFFER_RECEIVED',
  OFFER_ACCEPTED: 'OFFER_ACCEPTED',
  OFFER_REJECTED: 'OFFER_REJECTED',
  CONTRIBUTION_PROPOSAL: 'CONTRIBUTION_PROPOSAL',
  CONTRIBUTION_ACCEPTED: 'CONTRIBUTION_ACCEPTED',
  CONTRIBUTION_REJECTED: 'CONTRIBUTION_REJECTED',
  COMMUTE_REMINDER: 'COMMUTE_REMINDER',
  TRIP_STATUS_UPDATE: 'TRIP_STATUS_UPDATE',
};

export const VEHICLE_TYPE = {
  BIKE: 'BIKE',
  CAR: 'CAR',
};

export const VEHICLE_LABELS = {
  BIKE: '🏍️ Bike',
  CAR: '🚗 Car',
};

// Backend recurringSchedule.service.js normalizes Sunday 0 -> 7 (1=Mon .. 7=Sun)
export const WEEKDAYS = [
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
  { value: 7, short: 'Sun', label: 'Sunday' },
];
