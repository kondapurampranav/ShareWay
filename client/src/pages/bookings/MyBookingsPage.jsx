// client/src/pages/bookings/MyBookingsPage.jsx
// OWNER: Member 3 — passenger bookings.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import * as bookingService from '../../services/bookingService';
import { BOOKING_STATUS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency } from '../../utils/formatters';

const statusStyle = {
  [BOOKING_STATUS.PENDING]: 'bg-amber-100 text-amber-700',
  [BOOKING_STATUS.ACCEPTED]: 'bg-green-100 text-green-700',
  [BOOKING_STATUS.REJECTED]: 'bg-red-100 text-red-700',
  [BOOKING_STATUS.CANCELLED]: 'bg-gray-100 text-gray-600',
  [BOOKING_STATUS.COMPLETED]: 'bg-blue-100 text-blue-700',
  [BOOKING_STATUS.EXPIRED]: 'bg-gray-100 text-gray-600',
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingService.list();
      setBookings(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking request?')) return;
    setActing(id);
    try {
      await bookingService.updateStatus(id, BOOKING_STATUS.CANCELLED);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel booking.');
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My bookings</h1>
            <p className="text-sm text-gray-500 mt-1">Seats you’ve requested or booked on commutes.</p>
          </div>
          <Link to="/discover" className="self-start px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200">
            Find a ride
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="h-28 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}</div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-100 p-8 text-center text-sm text-red-600">{error}</div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
            <div className="text-4xl mb-2">🎫</div>
            <h2 className="font-bold text-gray-900">No bookings yet</h2>
            <p className="text-sm text-gray-500 mt-1">When you request a seat on a commute, it will show up here.</p>
            <Link to="/discover" className="inline-block mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Browse commutes</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const commute = b.commute;
              const cancellable = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(b.status);
              return (
                <article key={b.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-bold text-gray-900">
                        <span>{commute?.origin || 'Commute'}</span><span className="text-indigo-500">→</span><span>{commute?.destination || ''}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
                        {commute?.departureTime && <span>🗓️ {formatDate(commute.departureTime)} · {formatTime(commute.departureTime)}</span>}
                        <span>{b.seatsBooked} seat{b.seatsBooked === 1 ? '' : 's'}</span>
                        <span>{formatCurrency(b.agreedContribution)}</span>
                        {commute?.driver?.name && <span>Driver: {commute.driver.name}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusStyle[b.status] || 'bg-gray-100 text-gray-700'}`}>{b.status}</span>
                      {cancellable && (
                        <button type="button" disabled={acting === b.id} onClick={() => handleCancel(b.id)} className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50">
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
