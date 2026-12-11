// client/src/pages/commutes/MyCommutesPage.jsx
// OWNER: Member 2 — driver's own commutes + incoming seat requests.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import * as commuteService from '../../services/commuteService';
import * as bookingService from '../../services/bookingService';
import { BOOKING_STATUS, COMMUTE_STATUS, VEHICLE_LABELS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency } from '../../utils/formatters';

const statusStyle = {
  [COMMUTE_STATUS.SCHEDULED]: 'bg-blue-100 text-blue-700',
  [COMMUTE_STATUS.IN_PROGRESS]: 'bg-amber-100 text-amber-700',
  [COMMUTE_STATUS.COMPLETED]: 'bg-green-100 text-green-700',
  [COMMUTE_STATUS.CANCELLED]: 'bg-red-100 text-red-700',
};

export default function MyCommutesPage() {
  const [commutes, setCommutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.listMine();
      setCommutes(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your commutes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleBooking = async (bookingId, status) => {
    setActing(bookingId + status);
    try {
      await bookingService.updateStatus(bookingId, status);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${status.toLowerCase()} booking.`);
    } finally {
      setActing(null);
    }
  };

  const handleCancelCommute = async (id) => {
    if (!window.confirm('Cancel this commute? Active bookings will be cancelled.')) return;
    setActing(id);
    try {
      await commuteService.cancel(id);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel commute.');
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
            <h1 className="text-2xl font-bold text-gray-900">My commutes</h1>
            <p className="text-sm text-gray-500 mt-1">Rides you’re offering. Accept or reject seat requests here.</p>
          </div>
          <Link to="/commutes/new" className="self-start px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200">
            + Offer a ride
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="h-32 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}</div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-100 p-8 text-center text-sm text-red-600">{error}</div>
        ) : commutes.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
            <div className="text-4xl mb-2">🚘</div>
            <h2 className="font-bold text-gray-900">No commutes yet</h2>
            <p className="text-sm text-gray-500 mt-1">Publish your planned commute so passengers can find it.</p>
            <Link to="/commutes/new" className="inline-block mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Create a commute</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {commutes.map((c) => {
              const pending = (c.bookings || []).filter((b) => b.status === BOOKING_STATUS.PENDING);
              const accepted = (c.bookings || []).filter((b) => b.status === BOOKING_STATUS.ACCEPTED);
              return (
                <article key={c.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-bold text-gray-900">
                        <span>{c.origin}</span><span className="text-indigo-500">→</span><span>{c.destination}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
                        <span>🗓️ {formatDate(c.departureTime)}</span>
                        <span>🕒 {formatTime(c.departureTime)}</span>
                        <span>{VEHICLE_LABELS[c.vehicleType] || c.vehicleType}</span>
                        <span>{c.availableSeats}/{c.totalSeats} seats free</span>
                        <span>{formatCurrency(c.contributionPerSeat)}/seat</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusStyle[c.status] || 'bg-gray-100 text-gray-700'}`}>{c.status}</span>
                      {c.status === COMMUTE_STATUS.SCHEDULED && (
                        <button type="button" onClick={() => handleCancelCommute(c.id)} disabled={acting === c.id} className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50">
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {pending.length > 0 && (
                    <div className="mt-4 border-t border-gray-100 pt-4">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-2">Pending requests ({pending.length})</h3>
                      <div className="space-y-2">
                        {pending.map((b) => (
                          <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                            <span className="text-xs text-amber-900">
                              <span className="font-semibold">{b.passenger?.name || 'Passenger'}</span>
                              {' · '}{b.seatsBooked} seat{b.seatsBooked === 1 ? '' : 's'} · {formatCurrency(b.agreedContribution)}
                            </span>
                            <div className="flex gap-2">
                              <button type="button" disabled={acting === b.id + 'ACCEPTED'} onClick={() => handleBooking(b.id, BOOKING_STATUS.ACCEPTED)} className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-[11px] font-semibold disabled:opacity-50">Accept</button>
                              <button type="button" disabled={acting === b.id + 'REJECTED'} onClick={() => handleBooking(b.id, BOOKING_STATUS.REJECTED)} className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-semibold disabled:opacity-50">Reject</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {accepted.length > 0 && (
                    <div className="mt-3 border-t border-gray-100 pt-3">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-green-700 mb-2">Confirmed passengers ({accepted.length})</h3>
                      <div className="flex flex-wrap gap-2">
                        {accepted.map((b) => (
                          <span key={b.id} className="px-2.5 py-1 rounded-lg bg-green-50 border border-green-100 text-[11px] text-green-800">
                            {b.passenger?.name || 'Passenger'} · {b.seatsBooked} seat{b.seatsBooked === 1 ? '' : 's'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
