// client/src/context/NotificationContext.jsx
// OWNER: Member 4

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { getToken } from '../utils/tokenStorage';
import * as notificationService from '../services/notificationService';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshUnread = useCallback(async (params = {}) => {
    if (!getToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return null;
    }
    try {
      setLoading(true);
      const res = await notificationService.list(params);
      const payload = res.data?.data || {};
      const list = Array.isArray(payload.notifications) ? payload.notifications : [];
      const count = typeof payload.unreadCount === 'number'
        ? payload.unreadCount
        : list.filter((n) => !n.isRead).length;
      setNotifications(list);
      setUnreadCount(count);
      return payload;
    } catch {
      // Keep UI resilient if notifications endpoint is temporarily unavailable
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = useCallback(async (id) => {
    await notificationService.markRead(id);
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    if (user) {
      refreshUnread();
      const interval = setInterval(() => {
        refreshUnread();
      }, 30000);
      return () => clearInterval(interval);
    }
    setNotifications([]);
    setUnreadCount(0);
    return undefined;
  }, [user, refreshUnread]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        setUnreadCount,
        refreshUnread,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};
