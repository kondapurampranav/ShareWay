// client/src/services/rideRequestService.js
// OWNER: Member 3
// Client API service for passenger ride requests, matching, and driver ride offers.

import api from './api';

// Passenger ride requests
export const list = (params) => api.get('/ride-requests', { params });

export const discover = (params) => api.get('/ride-requests/discover', { params });

export const getById = (id) => api.get(`/ride-requests/${id}`);

export const create = (data) => api.post('/ride-requests', data);

export const cancel = (id) => api.delete(`/ride-requests/${id}`);

export const getMatches = (id) => api.get(`/ride-requests/${id}/matches`);

// Ride offers
export const getOffersForRequest = (requestId) => api.get(`/ride-requests/${requestId}/offers`);

export const createOffer = (requestId, data) =>
  api.post(`/ride-requests/${requestId}/offers`, data);

export const listMyOffers = (params) => api.get('/ride-offers', { params });

export const getOfferById = (id) => api.get(`/ride-offers/${id}`);

export const respondToOffer = (id, status) => api.patch(`/ride-offers/${id}/status`, { status });

export const withdrawOffer = (id) => api.delete(`/ride-offers/${id}`);
