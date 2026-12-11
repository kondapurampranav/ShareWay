// client/src/services/rideOfferService.js
// OWNER: Member 3 — client API calls for driver ride offers.

import api from './api';

// List offers made by the current driver.
export const listMine = (params) => api.get('/ride-offers', { params });

// Passenger accepts or rejects an offer.
export const respond = (id, status) => api.patch(`/ride-offers/${id}/status`, { status });

// Driver withdraws a pending offer.
export const withdraw = (id) => api.delete(`/ride-offers/${id}`);
