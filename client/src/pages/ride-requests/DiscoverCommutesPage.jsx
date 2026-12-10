// client/src/pages/ride-requests/DiscoverCommutesPage.jsx
// OWNER: Member 3 — passenger commute discovery.

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as commuteService from '../../services/commuteService';
import * as bookingService from '../../services/bookingService';
import { BOOKING_STATUS, VEHICLE_LABELS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency } from '../../utils/formatters';

const ACTIVE_BOOKING_STATUSES = [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED];

const EMPTY_FILTERS = { origin: '', destination: '', date: '', seats: '1' };

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ' +
  'focus:border-transparent transition';

const labelClass = 'block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5';

function CommuteResultCard({ commute, isOwnRide, hasRequested, isRequesting, onRequest }) {
  const seatsLeft = commute.availableSeats;
  const isFull = seatsLeft <= 0;

  let buttonLabel = 'Request seat';
  let buttonDisabled = false;

  if (isOwnRide) {
    buttonLabel = 'Your ride';
    buttonDisabled = true;
  } else if (hasRequested) {
    buttonLabel = 'Requested';
    buttonDisabled = true;
  } else if (isFull) {
    buttonLabel = 'Fully booked';
    buttonDisabled = true;
  } else if (isRequesting) {
    buttonLabel = 'Requesting…';
    buttonDisabled = true;
  }

  return (
    <article className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-base font-bold text-gray-900">
            <span className="truncate">{commute.origin}</span>
            <span className="text-indigo-500">→</span>
            <span className="truncate">{commute.destination}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
            <span>🗓️ {formatDate(commute.departureTime)}</span>
            <span>🕒 {formatTime(commute.departureTime)}</span>
            <span>{VEHICLE_LABELS[commute.vehicleType] || commute.vehicleType}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                isFull
                  ? 'bg-red-100 text-red-700'
                  : seatsLeft === 1
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-green-100 text-green-700'
              }`}
            >
              {isFull ? 'Fully booked' : `${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`}
            </span>

            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">
              {formatCurrency(commute.contributionPerSeat)} / seat
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
              <span className="w-4 h-4 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[9px] font-bold">
                {(commute.driver?.name || 'D').charAt(0).toUpperCase()}
              </span>
              {commute.driver?.name || 'Driver'}
            </span>
          </div>

          {commute.notes && (
            <p className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">
              {commute.notes}
            </p>
          )}
        </div>

        <div className="sm:w-40 sm:flex sm:flex-col sm:items-end">
          <button
            type="button"
            onClick={() => onRequest(commute)}
            disabled={buttonDisabled}
            className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold transition ${
              buttonDisabled
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200'
            }`}
          >
            {buttonLabel}
          </button>
          {isOwnRide && (
            <p className="text-[10px] text-gray-400 mt-2 sm:text-right">
              You are driving this ride.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function DiscoverCommutesPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [commutes, setCommutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [myCommuteIds, setMyCommuteIds] = useState(() => new Set());
  const [requestingId, setRequestingId] = useState(null);

  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const buildParams = (source) => {
    const params = { seats: Number(source.seats) || 1 };
    if (source.origin.trim()) params.origin = source.origin.trim();
    if (source.destination.trim()) params.destination = source.destination.trim();
    if (source.date) params.date = source.date;
    return params;
  };

  const loadCommutes = async (source = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.search(buildParams(source));
      setCommutes(res.data.data || []);
    } catch (err) {
      setCommutes([]);
      setError(
        err.response?.data?.message ||
          (!err.response
            ? 'Cannot reach the server. Make sure the backend is running.'
            : 'Failed to load available commutes.')
      );
    } finally {
      setLoading(false);
    }
  };

  // Load rides and the user's active bookings in parallel on mount.
  useEffect(() => {
    loadCommutes(EMPTY_FILTERS);

    bookingService
      .list()
      .then((res) => {
        const ids = (res.data.data || [])
          .filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status))
          .map((b) => b.commuteId);
        setMyCommuteIds(new Set(ids));
      })
      .catch(() => {
        // Non-fatal: the server still rejects duplicate active bookings.
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setNotice(null);
    loadCommutes(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setNotice(null);
    loadCommutes(EMPTY_FILTERS);
  };

  const handleRequestSeat = async (commute) => {
    setRequestingId(commute.id);
    setNotice(null);
    try {
      await bookingService.create({ commuteId: commute.id, seatsBooked: 1 });
      setMyCommuteIds((prev) => new Set(prev).add(commute.id));
      setNotice({
        type: 'success',
        text: `Seat requested for ${commute.origin} → ${commute.destination}. The driver will review it.`,
      });
    } catch (err) {
      const status = err.response?.status;
      const message =
        err.response?.data?.message ||
        (!err.response
          ? 'Cannot reach the server. Make sure the backend is running.'
          : 'Could not request a seat.');

      // 409 means the user already has an active booking on this ride.
      if (status === 409) {
        setMyCommuteIds((prev) => new Set(prev).add(commute.id));
      }
      setNotice({ type: 'error', text: message });
    } finally {
      setRequestingId(null);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/discover" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-sm shadow-indigo-200">
              🚗
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-gray-900">ShareWay</span>
              <span className="block text-[10px] font-medium text-gray-400">Verified campus rides</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/profile"
              className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition"
            >
              <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:block text-xs font-semibold text-gray-700 max-w-[120px] truncate">
                {user?.name}
              </span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Hero */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Find your next ride
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Browse verified commutes shared by people in your community.
            </p>
          </div>
          {user?.memberships?.[0]?.community?.name && (
            <span className="self-start sm:self-auto text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full">
              🏛️ {user.memberships[0].community.name}
            </span>
          )}
        </div>

        {/* Search filters */}
        <form
          onSubmit={handleSearch}
          className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label htmlFor="origin" className={labelClass}>
                From
              </label>
              <input
                id="origin"
                name="origin"
                type="text"
                value={filters.origin}
                onChange={handleFilterChange}
                placeholder="e.g. Campus Gate"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="destination" className={labelClass}>
                To
              </label>
              <input
                id="destination"
                name="destination"
                type="text"
                value={filters.destination}
                onChange={handleFilterChange}
                placeholder="e.g. City Centre"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="date" className={labelClass}>
                Date
              </label>
              <input
                id="date"
                name="date"
                type="date"
                min={minDate}
                value={filters.date}
                onChange={handleFilterChange}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="seats" className={labelClass}>
                Seats needed
              </label>
              <select
                id="seats"
                name="seats"
                value={filters.seats}
                onChange={handleFilterChange}
                className={inputClass}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} seat{n === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200 transition"
              >
                Search
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
              >
                Reset
              </button>
            </div>
          </div>
        </form>

        {/* Action feedback */}
        {notice && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-sm ${
              notice.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Results */}
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Available rides
            </h2>
            {!loading && !error && (
              <span className="text-[11px] font-medium text-gray-400">
                {commutes.length} ride{commutes.length === 1 ? '' : 's'} found
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-36 rounded-3xl bg-white border border-gray-100 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-white rounded-3xl border border-red-100 p-8 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={() => loadCommutes(filters)}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
              >
                Try again
              </button>
            </div>
          ) : commutes.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
              <div className="text-4xl mb-2">🛣️</div>
              <h3 className="text-sm font-bold text-gray-900">No rides match your filters</h3>
              <p className="text-xs text-gray-500 mt-1">
                Try a different route, date, or clear the filters to see everything.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {commutes.map((commute) => (
                <CommuteResultCard
                  key={commute.id}
                  commute={commute}
                  isOwnRide={commute.driverId === user?.id}
                  hasRequested={myCommuteIds.has(commute.id)}
                  isRequesting={requestingId === commute.id}
                  onRequest={handleRequestSeat}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
