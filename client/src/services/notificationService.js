// client/src/services/notificationService.js
// OWNER: Member 4
// Client API service for notifications.

import api from './api';

export const list = (params) => api.get('/notifications', { params });

export const markRead = (id) => api.patch(`/notifications/${id}/read`);

export const markAllRead = () => api.patch('/notifications/read-all');
