// client/src/services/bookingService.js
// OWNER: Member 3 — client API calls for bookings.

import api from './api';

// List the current user's bookings. Use { as: 'driver' } for driver view.
export const list = (params) => api.get('/bookings', { params });

// Request a seat on a commute.
export const create = (data) => api.post('/bookings', data);

// Retrieve a single booking by ID.
export const getById = (id) => api.get(`/bookings/${id}`);

// Update a booking's status (ACCEPTED / REJECTED / CANCELLED).
export const updateStatus = (id, status) => api.patch(`/bookings/${id}/status`, { status });
