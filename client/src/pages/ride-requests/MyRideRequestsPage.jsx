// client/src/pages/ride-requests/MyRideRequestsPage.jsx
// OWNER: Member 3 — passenger's ride requests.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import * as rideRequestService from '../../services/rideRequestService';
import { RIDE_REQUEST_STATUS, VEHICLE_LABELS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency } from '../../utils/formatters';

const statusStyle = {
  [RIDE_REQUEST_STATUS.OPEN]: 'bg-blue-100 text-blue-700',
  [RIDE_REQUEST_STATUS.OFFER_RECEIVED]: 'bg-amber-100 text-amber-700',
  [RIDE_REQUEST_STATUS.BOOKING_CONFIRMED]: 'bg-green-100 text-green-700',
  [RIDE_REQUEST_STATUS.CANCELLED]: 'bg-red-100 text-red-700',
  [RIDE_REQUEST_STATUS.EXPIRED]: 'bg-gray-100 text-gray-600',
};

export default function MyRideRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rideRequestService.listMine();
      setRequests(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your ride requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this ride request?')) return;
    setActing(id);
    try {
      await rideRequestService.cancel(id);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel ride request.');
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
            <h1 className="text-2xl font-bold text-gray-900">My ride requests</h1>
            <p className="text-sm text-gray-500 mt-1">Rides you’ve asked for. Drivers can send offers to open requests.</p>
          </div>
          <Link to="/ride-requests/new" className="self-start px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200">
            + Request a ride
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="h-28 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}</div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-100 p-8 text-center text-sm text-red-600">{error}</div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
            <div className="text-4xl mb-2">🙋</div>
            <h2 className="font-bold text-gray-900">No ride requests yet</h2>
            <p className="text-sm text-gray-500 mt-1">Post a request so drivers in your community can offer you a ride.</p>
            <Link to="/ride-requests/new" className="inline-block mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Post a request</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => {
              const cancellable = [RIDE_REQUEST_STATUS.OPEN, RIDE_REQUEST_STATUS.OFFER_RECEIVED].includes(r.status);
              return (
                <article key={r.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-bold text-gray-900">
                        <span>{r.origin}</span><span className="text-indigo-500">→</span><span>{r.destination}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
                        <span>🗓️ {formatDate(r.desiredDeparture)}</span>
                        <span>🕒 {formatTime(r.desiredDeparture)}</span>
                        <span>Max {formatCurrency(r.maxContribution)}</span>
                        {r.vehiclePreference && <span>{VEHICLE_LABELS[r.vehiclePreference] || r.vehiclePreference}</span>}
                        {r.rideOffers?.length > 0 && <span className="text-amber-700 font-medium">{r.rideOffers.length} offer{r.rideOffers.length === 1 ? '' : 's'}</span>}
                      </div>
                      {r.notes && <p className="mt-2 text-xs text-gray-500">{r.notes}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusStyle[r.status] || 'bg-gray-100 text-gray-700'}`}>{r.status.replace('_', ' ')}</span>
                      <Link to={`/ride-requests/${r.id}`} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                        {r.rideOffers?.length > 0 ? 'View offers →' : 'View →'}
                      </Link>
                      {cancellable && (
                        <button type="button" disabled={acting === r.id} onClick={() => handleCancel(r.id)} className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50">
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  {r.rideOffers?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.rideOffers.map((o) => (
                        <span key={o.id} className="px-2 py-1 rounded-lg bg-gray-50 border border-gray-100 text-[10px] text-gray-600">
                          {o.driver?.name || 'Driver'} · {formatCurrency(o.proposedContrib)} · {o.status}
                        </span>
                      ))}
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
