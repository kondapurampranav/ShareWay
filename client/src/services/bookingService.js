// client/src/services/bookingService.js
// OWNER: Member 3
// Client API service for bookings and contribution negotiation proposals.

import api from './api';

export const list = (params) => api.get('/bookings', { params });

export const getById = (id) => api.get(`/bookings/${id}`);

export const create = (commuteId, data) => api.post(`/commutes/${commuteId}/bookings`, data);

export const updateStatus = (id, status) => api.patch(`/bookings/${id}/status`, { status });

export const complete = (id) => api.patch(`/bookings/${id}/complete`);

export const cancel = (id) => api.delete(`/bookings/${id}`);

// Contribution negotiation proposals
export const proposeContribution = (bookingId, amount) =>
  api.post(`/contributions/bookings/${bookingId}/proposals`, { amount });

export const respondContribution = (bookingId, proposalId, status) =>
  api.patch(`/contributions/bookings/${bookingId}/proposals/${proposalId}`, { status });
