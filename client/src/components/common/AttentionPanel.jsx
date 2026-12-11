// client/src/components/common/AttentionPanel.jsx
// Home-screen widget that surfaces unread negotiations, offers, and seat
// requests so users do not have to hunt through detail pages to find them.

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { NOTIFICATION_TYPE } from '../../utils/constants';
import {
  ACTIONABLE_NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_ICONS,
  getNotificationLink,
} from '../../utils/notificationLinks';
import { timeAgo } from '../../utils/formatters';

const isActionable = (type) => ACTIONABLE_NOTIFICATION_TYPES.includes(type);

export default function AttentionPanel() {
  const {
    notifications,
    unreadCount,
    refreshUnread,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  // Refresh whenever the home screen mounts so a negotiation that just happened
  // is visible immediately (the provider also refreshes every 30s).
  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return null;

  // Actionable items (negotiations, offers, seat requests) float to the top.
  const ordered = [...unread].sort((a, b) => {
    const rank = Number(isActionable(b.type)) - Number(isActionable(a.type));
    if (rank !== 0) return rank;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  const visible = ordered.slice(0, 5);

  return (
    <section
      aria-label="Needs your attention"
      className="bg-white rounded-3xl border border-amber-100 shadow-sm overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-amber-50/70 border-b border-amber-100">
        <div className="flex items-center gap-2">
          <span className="text-base" aria-hidden="true">🔔</span>
          <h2 className="text-sm font-bold text-amber-900">
            Needs your attention
            <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[11px] font-bold">
              {unreadCount > 0 ? unreadCount : unread.length}
            </span>
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {unread.length > 1 && (
            <button
              type="button"
              onClick={() => markAllAsRead().catch(() => {})}
              className="text-[11px] font-semibold text-amber-800 hover:text-amber-900"
            >
              Mark all read
            </button>
          )}
          <Link
            to="/notifications"
            className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-800"
          >
            View all →
          </Link>
        </div>
      </div>

      <ul className="divide-y divide-gray-100">
        {visible.map((notif) => {
          const linkInfo = getNotificationLink(notif);
          const negotiation = notif.type === NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL;
          return (
            <li
              key={notif.id}
              className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                isActionable(notif.type) ? 'bg-white' : 'bg-gray-50/40'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-xl bg-white border border-gray-100 shadow-sm flex items-center justify-center text-base shrink-0"
                >
                  {NOTIFICATION_TYPE_ICONS[notif.type] || '🔔'}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-gray-900">{notif.title}</h3>
                    {negotiation && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wide">
                        Negotiation
                      </span>
                    )}
                    <span className="text-[11px] text-gray-400">{timeAgo(notif.createdAt)}</span>
                  </div>
                  <p className="text-xs text-gray-600">{notif.body}</p>
                  {linkInfo && (
                    <Link
                      to={linkInfo.to}
                      onClick={() => markAsRead(notif.id).catch(() => {})}
                      className="inline-block pt-0.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      {linkInfo.label}
                    </Link>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => markAsRead(notif.id).catch(() => {})}
                className="self-start px-2.5 py-1 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-[11px] font-semibold transition shrink-0"
              >
                Dismiss
              </button>
            </li>
          );
        })}
      </ul>

      {unread.length > visible.length && (
        <div className="px-5 py-2.5 bg-gray-50 border-t border-gray-100 text-[11px] text-gray-500">
          +{unread.length - visible.length} more update
          {unread.length - visible.length === 1 ? '' : 's'} in{' '}
          <Link to="/notifications" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Notifications
          </Link>
        </div>
      )}
    </section>
  );
}
