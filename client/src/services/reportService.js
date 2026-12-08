// client/src/services/reportService.js
// OWNER: Member 4
// Client API service for safety & conduct reports.

import api from './api';

export const submit = (data) => api.post('/reports', data);

export const getMyReports = () => api.get('/reports/mine');
