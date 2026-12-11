// client/src/components/common/Badge.jsx
// Reusable status, vehicle, and role badge with clear contrast and non-color icons.

const VARIANT_MAP = {
  // Membership & general
  APPROVED: { classes: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '✓', label: 'Approved' },
  PENDING: { classes: 'bg-amber-100 text-amber-800 border-amber-200', icon: '⏳', label: 'Pending' },
  REJECTED: { classes: 'bg-rose-100 text-rose-800 border-rose-200', icon: '✕', label: 'Rejected' },
  SUSPENDED: { classes: 'bg-rose-100 text-rose-800 border-rose-200', icon: '⊘', label: 'Suspended' },

  // Commute statuses
  SCHEDULED: { classes: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: '📅', label: 'Scheduled' },
  IN_PROGRESS: { classes: 'bg-amber-100 text-amber-800 border-amber-200', icon: '🚗', label: 'In Progress' },
  COMPLETED: { classes: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '✓', label: 'Completed' },
  CANCELLED: { classes: 'bg-gray-100 text-gray-700 border-gray-200', icon: '—', label: 'Cancelled' },

  // Booking & Offer statuses
  ACCEPTED: { classes: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '✓', label: 'Accepted' },
  EXPIRED: { classes: 'bg-gray-100 text-gray-600 border-gray-200', icon: '⌛', label: 'Expired' },
  WITHDRAWN: { classes: 'bg-gray-100 text-gray-600 border-gray-200', icon: '↩', label: 'Withdrawn' },

  // Ride request statuses
  OPEN: { classes: 'bg-sky-100 text-sky-800 border-sky-200', icon: '●', label: 'Open' },
  OFFER_RECEIVED: { classes: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: '★', label: 'Offer Received' },
  BOOKING_CONFIRMED: { classes: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '✓', label: 'Confirmed' },

  // Report statuses
  UNDER_REVIEW: { classes: 'bg-amber-100 text-amber-800 border-amber-200', icon: '🔍', label: 'Under Review' },
  RESOLVED: { classes: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '✓', label: 'Resolved' },
  DISMISSED: { classes: 'bg-gray-100 text-gray-600 border-gray-200', icon: '—', label: 'Dismissed' },

  // Vehicles
  CAR: { classes: 'bg-slate-100 text-slate-800 border-slate-200', icon: '🚗', label: 'Car' },
  BIKE: { classes: 'bg-slate-100 text-slate-800 border-slate-200', icon: '🏍️', label: 'Bike' },

  // Roles
  MEMBER: { classes: 'bg-gray-100 text-gray-700 border-gray-200', icon: '👤', label: 'Member' },
  COMMUNITY_ADMIN: { classes: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: '🛡️', label: 'Community Admin' },
  PLATFORM_ADMIN: { classes: 'bg-purple-100 text-purple-800 border-purple-200', icon: '👑', label: 'Platform Admin' },
};

export default function Badge({ status, label, className = '', showIcon = true }) {
  const key = String(status || '').toUpperCase();
  const config = VARIANT_MAP[key] || {
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
    icon: '•',
    label: status || 'Unknown',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${config.classes} ${className}`}
    >
      {showIcon && <span aria-hidden="true">{config.icon}</span>}
      <span>{label || config.label}</span>
    </span>
  );
}
