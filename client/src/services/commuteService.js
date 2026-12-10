// client/src/services/commuteService.js
// OWNER: Member 2
// Client API service for driver commutes and recurring schedules.

import api from './api';

// Driver commutes & passenger commute search
export const list = (params) => api.get('/commutes', { params });

export const search = (params) => api.get('/commutes/search', { params });

export const getById = (id) => api.get(`/commutes/${id}`);

export const create = (data) => api.post('/commutes', data);

export const update = (id, data) => api.put(`/commutes/${id}`, data);

export const cancel = (id) => api.delete(`/commutes/${id}`);

export const getRequests = (id) => api.get(`/commutes/${id}/requests`);

export const getBookings = (id) => api.get(`/commutes/${id}/bookings`);

// Recurring schedules
export const listRecurring = () => api.get('/recurring-schedules');

export const createRecurring = (data) => api.post('/recurring-schedules', data);

export const getRecurringById = (id) => api.get(`/recurring-schedules/${id}`);

export const cancelRecurring = (id) => api.delete(`/recurring-schedules/${id}`);

export const cancelRecurringInstance = (id, date) =>
  api.delete(`/recurring-schedules/${id}/instances/${date}`);
