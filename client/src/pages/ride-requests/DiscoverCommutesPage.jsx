// client/src/pages/ride-requests/DiscoverCommutesPage.jsx
// Community discovery hub: search driver commutes and browse passenger ride requests.

import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AttentionPanel from '../../components/common/AttentionPanel';
import Modal from '../../components/common/Modal';
import CommuteCard from '../../components/cards/CommuteCard';
import RideRequestCard from '../../components/cards/RideRequestCard';
import InputField from '../../components/forms/InputField';
import SelectField from '../../components/forms/SelectField';
import DateTimePicker from '../../components/forms/DateTimePicker';
import FormError from '../../components/forms/FormError';
import { useCommutes } from '../../hooks/useCommutes';
import { useRideRequests } from '../../hooks/useRideRequests';
import * as bookingService from '../../services/bookingService';
import { formatDateTime, formatCurrency, getErrorMessage } from '../../utils/formatters';

export default function DiscoverCommutesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('commutes');

  // Search filters
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [seats, setSeats] = useState('1');

  const {
    commutes,
    loading: loadingCommutes,
    error: commuteError,
    searchCommutes,
  } = useCommutes();

  const {
    rideRequests,
    loading: loadingRequests,
    error: requestError,
    discoverRequests,
  } = useRideRequests();

  // Quick booking modal state
  const [bookingCommute, setBookingCommute] = useState(null);
  const [bookSeats, setBookSeats] = useState('1');
  const [bookSubmitting, setBookSubmitting] = useState(false);
  const [bookError, setBookError] = useState(null);

  const runSearch = useCallback(() => {
    const baseFilters = {};
    if (origin.trim()) baseFilters.origin = origin.trim();
    if (destination.trim()) baseFilters.destination = destination.trim();
    if (date) baseFilters.date = date;

    if (activeTab === 'commutes') {
      searchCommutes({ ...baseFilters, seats: Number(seats) || 1 });
    } else {
      discoverRequests(baseFilters);
    }
  }, [activeTab, origin, destination, date, seats, searchCommutes, discoverRequests]);

  useEffect(() => {
    runSearch();
  }, [activeTab]); // Initial load & tab switch

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch();
  };

  const handleResetFilters = () => {
    setOrigin('');
    setDestination('');
    setDate('');
    setSeats('1');
    if (activeTab === 'commutes') {
      searchCommutes({ seats: 1 });
    } else {
      discoverRequests({});
    }
  };

  const handleQuickBook = async (e) => {
    e.preventDefault();
    if (!bookingCommute) return;
    setBookError(null);
    try {
      setBookSubmitting(true);
      const res = await bookingService.create(bookingCommute.id, {
        seatsBooked: Number(bookSeats) || 1,
        agreedContribution: Number(bookingCommute.contributionPerSeat),
      });
      const created = res.data?.data;
      setBookingCommute(null);
      navigate(created?.id ? `/bookings/${created.id}` : '/bookings');
    } catch (err) {
      setBookError(getErrorMessage(err, 'Failed to request seat.'));
    } finally {
      setBookSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Hero / Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Discover Community Rides
            </h1>
            <p className="text-sm text-indigo-100">
              Find verified campus & workplace carpools matching your route, or offer a seat to fellow members.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/ride-requests/new"
              className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-bold transition shadow-sm"
            >
              + Request a Ride
            </Link>
            <Link
              to="/commutes/new"
              className="px-4 py-2.5 rounded-xl bg-indigo-500/40 hover:bg-indigo-500/60 border border-white/30 text-white text-xs font-bold transition"
            >
              + Post Commute
            </Link>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <AttentionPanel />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('commutes')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === 'commutes'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🚗 Available Commutes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === 'requests'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🙋 Passenger Ride Requests
          </button>
        </div>

        {/* Search Landmark */}
        <search className="block bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <InputField
              label="Origin"
              name="origin"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="From location..."
            />
            <InputField
              label="Destination"
              name="destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="To location..."
            />
            <DateTimePicker
              label="Date"
              name="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            {activeTab === 'commutes' && (
              <SelectField
                label="Min Seats"
                name="seats"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                options={[
                  { value: '1', label: '1+ seat' },
                  { value: '2', label: '2+ seats' },
                  { value: '3', label: '3+ seats' },
                  { value: '4', label: '4+ seats' },
                ]}
              />
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
              >
                Search
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
              >
                Reset
              </button>
            </div>
          </form>
        </search>

        <FormError message={activeTab === 'commutes' ? commuteError : requestError} />

        {/* Results */}
        {activeTab === 'commutes' ? (
          loadingCommutes ? (
            <LoadingSpinner label="Searching available commutes..." />
          ) : commutes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {commutes.map((c) => (
                <CommuteCard
                  key={c.id}
                  commute={c}
                  actions={
                    <>
                      <Link
                        to={`/commutes/${c.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingCommute(c);
                          setBookSeats('1');
                          setBookError(null);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                      >
                        Request Seat
                      </button>
                    </>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
              <div className="text-4xl" aria-hidden="true">🗺️</div>
              <h2 className="text-lg font-bold text-gray-900">No matching commutes found</h2>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                Try broadening your search filters, or publish a ride request so community drivers can offer you a lift.
              </p>
              <Link
                to="/ride-requests/new"
                className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
              >
                Publish a Ride Request
              </Link>
            </div>
          )
        ) : loadingRequests ? (
          <LoadingSpinner label="Discovering passenger requests..." />
        ) : rideRequests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rideRequests.map((req) => (
              <RideRequestCard
                key={req.id}
                rideRequest={req}
                actions={
                  <Link
                    to={`/ride-requests/${req.id}`}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
                  >
                    View & Make Offer
                  </Link>
                }
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">🙋</div>
            <h2 className="text-lg font-bold text-gray-900">No open ride requests right now</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Community passengers haven't posted matching requests yet. You can still post your commute directly!
            </p>
            <Link
              to="/commutes/new"
              className="inline-flex px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
            >
              Post a Commute
            </Link>
          </div>
        )}
      </div>

      {/* Quick Seat Request Modal */}
      <Modal
        isOpen={Boolean(bookingCommute)}
        onClose={() => setBookingCommute(null)}
        title="Request Seat on Commute"
      >
        {bookingCommute && (
          <form onSubmit={handleQuickBook} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <div className="font-bold text-gray-900">
                {bookingCommute.origin} → {bookingCommute.destination}
              </div>
              <div className="text-xs text-gray-500">
                🕒 {formatDateTime(bookingCommute.departureTime)} ·{' '}
                {formatCurrency(bookingCommute.contributionPerSeat)} / seat
              </div>
            </div>

            <FormError message={bookError} />

            <SelectField
              label="Number of Seats"
              name="bookSeats"
              value={bookSeats}
              onChange={(e) => setBookSeats(e.target.value)}
              options={Array.from(
                { length: Math.max(1, bookingCommute.availableSeats) },
                (_, i) => ({
                  value: String(i + 1),
                  label: `${i + 1} seat${i === 0 ? '' : 's'}`,
                })
              )}
              required
            />

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBookingCommute(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookSubmitting}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition disabled:opacity-60"
              >
                {bookSubmitting ? 'Sending...' : 'Confirm Seat Request'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
