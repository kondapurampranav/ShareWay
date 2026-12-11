// client/src/services/rideRequestService.js
// OWNER: Member 3 — client API calls for passenger ride requests.

import api from './api';

// List the current passenger's own ride requests.
export const listMine = (params) => api.get('/ride-requests', { params });

// Discover active ride requests from the community (for drivers).
export const discover = (params) => api.get('/ride-requests/discover', { params });

// Create a new ride request.
export const create = (data) => api.post('/ride-requests', data);

// Get a single ride request.
export const getById = (id) => api.get(`/ride-requests/${id}`);

// Cancel a ride request.
export const cancel = (id) => api.delete(`/ride-requests/${id}`);

// List offers on a ride request (passenger view: all; driver view: own).
export const listOffers = (id) => api.get(`/ride-requests/${id}/offers`);

// Driver sends an offer on a ride request.
export const createOffer = (requestId, data) => api.post(`/ride-requests/${requestId}/offers`, data);
