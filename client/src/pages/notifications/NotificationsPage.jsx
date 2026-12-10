// client/src/pages/notifications/NotificationsPage.jsx
// Notification center with unread filter, mark-as-read actions, and deep links.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import FormError from '../../components/forms/FormError';
import { useNotifications } from '../../context/NotificationContext';
import { NOTIFICATION_TYPE } from '../../utils/constants';
import { timeAgo, getErrorMessage } from '../../utils/formatters';

const TYPE_ICONS = {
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

function getNotificationLink(notif) {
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

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    refreshUnread,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    refreshUnread(unreadOnly ? { unreadOnly: true } : {});
  }, [unreadOnly, refreshUnread]);

  const handleMarkRead = async (id) => {
    try {
      setError(null);
      await markAsRead(id);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark notification as read.'));
    }
  };

  const handleMarkAll = async () => {
    try {
      setMarkingAll(true);
      setError(null);
      await markAllAsRead();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark all notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  const displayed = unreadOnly ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <AppLayout maxWidth="max-w-4xl">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Notifications</h1>
            <p className="text-sm text-gray-500 mt-1">
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                : 'You are all caught up'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUnreadOnly((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                unreadOnly
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {unreadOnly ? 'Showing Unread' : 'Filter: Unread Only'}
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={handleMarkAll}
                className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition disabled:opacity-60"
              >
                {markingAll ? 'Updating...' : '✓ Mark All Read'}
              </button>
            )}
          </div>
        </div>

        <FormError message={error} />

        {loading && notifications.length === 0 ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : displayed.length > 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
            {displayed.map((notif) => {
              const linkInfo = getNotificationLink(notif);
              return (
                <article
                  key={notif.id}
                  className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition ${
                    notif.isRead ? 'bg-white' : 'bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-10 h-10 rounded-xl bg-white border border-gray-100 shadow-sm flex items-center justify-center text-lg shrink-0"
                    >
                      {TYPE_ICONS[notif.type] || '🔔'}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!notif.isRead && (
                          <span
                            className="w-2 h-2 rounded-full bg-indigo-600 inline-block"
                            aria-label="Unread"
                          />
                        )}
                        <h2 className="text-sm font-bold text-gray-900">{notif.title}</h2>
                        <span className="text-[11px] text-gray-400">
                          {timeAgo(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{notif.body}</p>
                      {linkInfo && (
                        <div className="pt-1">
                          <Link
                            to={linkInfo.to}
                            onClick={() => {
                              if (!notif.isRead) handleMarkRead(notif.id);
                            }}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                          >
                            {linkInfo.label}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notif.id)}
                      className="self-start px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-2">
            <div className="text-4xl" aria-hidden="true">🔔</div>
            <h2 className="text-lg font-bold text-gray-900">
              {unreadOnly ? 'No unread notifications' : 'No notifications yet'}
            </h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Updates about booking requests, ride offers, and contribution proposals will show up here.
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
