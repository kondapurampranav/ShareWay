// client/src/hooks/useCommutes.js
// Custom hook for driver commutes & passenger commute search.

import { useState, useCallback } from 'react';
import * as commuteService from '../services/commuteService';
import { getErrorMessage } from '../utils/formatters';

export function useCommutes() {
  const [commutes, setCommutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDriverCommutes = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.list(params);
      const data = res.data?.data || [];
      setCommutes(data);
      return data;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load commutes.'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const searchCommutes = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.search(params);
      const data = res.data?.data || [];
      setCommutes(data);
      return data;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to search commutes.'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelCommute = useCallback(async (id) => {
    const res = await commuteService.cancel(id);
    const updated = res.data?.data;
    setCommutes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: updated?.status || 'CANCELLED' } : c))
    );
    return updated;
  }, []);

  return {
    commutes,
    setCommutes,
    loading,
    error,
    fetchDriverCommutes,
    searchCommutes,
    cancelCommute,
  };
}
