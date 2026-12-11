// client/src/services/commuteService.js
// OWNER: Member 2 — client API calls for commutes.

import api from './api';

// Search available scheduled commutes (passenger discovery).
export const search = (params) => api.get('/commutes/search', { params });

// List the authenticated driver's own commutes.
export const listMine = (params) => api.get('/commutes', { params });

// Create a new commute as a driver.
export const create = (data) => api.post('/commutes', data);

// Retrieve a single commute by ID.
export const getById = (id) => api.get(`/commutes/${id}`);

// Cancel a driver's own commute.
export const cancel = (id) => api.delete(`/commutes/${id}`);
