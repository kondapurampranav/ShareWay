// client/src/hooks/useRideRequests.js
// Custom hook for passenger ride requests and community discovery.

import { useState, useCallback } from 'react';
import * as rideRequestService from '../services/rideRequestService';
import { getErrorMessage } from '../utils/formatters';

export function useRideRequests() {
  const [rideRequests, setRideRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMyRequests = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await rideRequestService.list(params);
      const data = res.data?.data || [];
      setRideRequests(data);
      return data;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load ride requests.'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const discoverRequests = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await rideRequestService.discover(params);
      const data = res.data?.data || [];
      setRideRequests(data);
      return data;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to discover community ride requests.'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelRequest = useCallback(async (id) => {
    const res = await rideRequestService.cancel(id);
    const updated = res.data?.data;
    setRideRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: updated?.status || 'CANCELLED' } : r))
    );
    return updated;
  }, []);

  return {
    rideRequests,
    setRideRequests,
    loading,
    error,
    fetchMyRequests,
    discoverRequests,
    cancelRequest,
  };
}
