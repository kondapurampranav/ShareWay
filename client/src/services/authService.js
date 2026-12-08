// client/src/services/authService.js
// OWNER: Member 1
// Client API service for authentication, user profile, and community calls.

import api from './api';

export const login = (credentials) => api.post('/auth/login', credentials);

export const register = (userData) => api.post('/auth/register', userData);

export const logout = () => api.post('/auth/logout');

export const getMe = () => api.get('/users/me');

export const updateMe = (data) => api.put('/users/me', data);

export const getUserById = (id) => api.get(`/users/${id}`);

export const getCommunities = () => api.get('/communities');

export const createCommunity = (data) => api.post('/communities', data);

export const joinCommunity = (communityId) => api.post(`/communities/${communityId}/join`);

export const getCommunityMembers = (communityId, params) =>
  api.get(`/communities/${communityId}/members`, { params });

export const updateMembership = (membershipId, data) =>
  api.patch(`/communities/memberships/${membershipId}`, data);
