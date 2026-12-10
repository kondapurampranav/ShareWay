// client/src/services/commuteService.js
// OWNER: Member 2 — client API calls for commutes.

import api from './api';

// Search available scheduled commutes (passenger discovery).
export const search = (params) => api.get('/commutes/search', { params });

// Retrieve a single commute by ID.
export const getById = (id) => api.get(`/commutes/${id}`);
