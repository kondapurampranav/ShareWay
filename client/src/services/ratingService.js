// client/src/services/ratingService.js
// OWNER: Member 4
// Client API service for post-ride user ratings and reviews.

import api from './api';

export const create = (data) => api.post('/ratings', data);

export const getUserRatings = (userId) => api.get(`/ratings/users/${userId}`);
