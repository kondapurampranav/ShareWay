// client/src/hooks/useBookings.js
// Custom hook for passenger and driver bookings.

import { useState, useCallback } from 'react';
import * as bookingService from '../services/bookingService';
import { getErrorMessage } from '../utils/formatters';

export function useBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchBookings = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingService.list(params);
      const data = res.data?.data || [];
      setBookings(data);
      return data;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load bookings.'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const updateStatus = useCallback(async (id, status) => {
    const res = await bookingService.updateStatus(id, status);
    const updated = res.data?.data;
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: updated?.status || status } : b))
    );
    return updated;
  }, []);

  const completeBooking = useCallback(async (id) => {
    const res = await bookingService.complete(id);
    const updated = res.data?.data;
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: updated?.status || 'COMPLETED' } : b))
    );
    return updated;
  }, []);

  return {
    bookings,
    setBookings,
    loading,
    error,
    fetchBookings,
    updateStatus,
    completeBooking,
  };
}
