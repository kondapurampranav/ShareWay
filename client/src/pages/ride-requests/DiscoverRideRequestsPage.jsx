// client/src/pages/ride-requests/DiscoverRideRequestsPage.jsx
// OWNER: Member 3 — driver view: discover passengers' ride requests and send offers.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/common/Navbar';
import * as rideRequestService from '../../services/rideRequestService';
import * as rideOfferService from '../../services/rideOfferService';
import * as commuteService from '../../services/commuteService';
import { RIDE_OFFER_STATUS, VEHICLE_LABELS } from '../../utils/constants';
import { formatDate, formatTime, formatCurrency, timeAgo } from '../../utils/formatters';

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ' +
  'focus:border-transparent transition';

const labelClass = 'block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5';

function RideRequestCard({ request, myOffer, onOffer }) {
  const [open, setOpen] = useState(false);
  const [proposedContrib, setProposedContrib] = useState(request.maxContribution ?? '');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (proposedContrib === '' || Number(proposedContrib) < 0) {
      setError('Enter a valid contribution.');
      return;
    }
    setSaving(true);
    try {
      await onOffer(request.id, {
        proposedContrib: Number(proposedContrib),
        message: message.trim() || undefined,
      });
      setOpen(false);
      setMessage('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send offer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-base font-bold text-gray-900">
            <span className="truncate">{request.origin}</span>
            <span className="text-indigo-500">→</span>
            <span className="truncate">{request.destination}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
            <span>🗓️ {formatDate(request.desiredDeparture)}</span>
            <span>🕒 {formatTime(request.desiredDeparture)}</span>
            <span>Max {formatCurrency(request.maxContribution)}</span>
            {request.vehiclePreference && (
              <span>{VEHICLE_LABELS[request.vehiclePreference] || request.vehiclePreference}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
              <span className="w-4 h-4 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[9px] font-bold">
                {(request.passenger?.name || 'P').charAt(0).toUpperCase()}
              </span>
              {request.passenger?.name || 'Passenger'}
            </span>
            <span className="text-[11px] text-gray-400">posted {timeAgo(request.createdAt)}</span>
          </div>
          {request.notes && (
            <p className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">{request.notes}</p>
          )}
        </div>

        <div className="sm:w-40 sm:flex sm:flex-col sm:items-end">
          {myOffer ? (
            <span
              className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold ${
                myOffer.status === RIDE_OFFER_STATUS.PENDING
                  ? 'bg-amber-100 text-amber-700'
                  : myOffer.status === RIDE_OFFER_STATUS.ACCEPTED
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              Offer {myOffer.status.toLowerCase()}
            </span>
          ) : open ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold"
            >
              Close
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200 transition"
            >
              Offer a ride
            </button>
          )}
        </div>
      </div>

      {open && !myOffer && (
        <form onSubmit={submit} className="mt-4 border-t border-gray-100 pt-4 space-y-3">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Your contribution (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={proposedContrib}
                onChange={(e) => setProposedContrib(e.target.value)}
                className={inputClass}
                placeholder={request.maxContribution}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Message (optional)</label>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={inputClass}
                placeholder="e.g. I can pick you up at the gate"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
          >
            {saving ? 'Sending…' : 'Send offer'}
          </button>
        </form>
      )}
    </article>
  );
}

export default function DiscoverRideRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [offers, setOffers] = useState([]);
  const [commutes, setCommutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [acting, setActing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, offerRes, commuteRes] = await Promise.all([
        rideRequestService.discover(),
        rideOfferService.listMine(),
        commuteService.listMine(),
      ]);
      setRequests(reqRes.data.data || []);
      setOffers(offerRes.data.data || []);
      setCommutes(
        (commuteRes.data.data || []).filter((c) => c.status === 'SCHEDULED' && c.availableSeats > 0)
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ride requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Only a pending or accepted offer should block sending another one.
  const offersByRequest = offers.reduce((map, offer) => {
    if (offer.status !== RIDE_OFFER_STATUS.PENDING && offer.status !== RIDE_OFFER_STATUS.ACCEPTED) {
      return map;
    }
    if (!map[offer.rideRequestId] || offer.status === RIDE_OFFER_STATUS.PENDING) {
      map[offer.rideRequestId] = offer;
    }
    return map;
  }, {});

  const handleOffer = async (requestId, data) => {
    await rideRequestService.createOffer(requestId, data);
    setNotice({ type: 'success', text: 'Offer sent. The passenger will be able to accept it.' });
    await load();
  };

  const handleWithdraw = async (offerId) => {
    if (!window.confirm('Withdraw this offer?')) return;
    setActing(offerId);
    try {
      await rideOfferService.withdraw(offerId);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to withdraw offer.');
    } finally {
      setActing(null);
    }
  };

  const pendingOffers = offers.filter((o) => o.status === RIDE_OFFER_STATUS.PENDING);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">Ride requests</h1>
            <p className="text-sm text-gray-500 mt-1">
              Passengers in your community need a ride. Send an offer if your route matches.
            </p>
          </div>
          <Link
            to="/commutes/new"
            className="self-start px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-semibold transition"
          >
            + Offer a commute
          </Link>
        </div>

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

        {pendingOffers.length > 0 && (
          <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-3">
              My pending offers ({pendingOffers.length})
            </h2>
            <div className="space-y-2">
              {pendingOffers.map((offer) => {
                const req = offer.rideRequest;
                return (
                  <div
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs text-amber-900">
                      {req?.origin || 'Ride'} → {req?.destination || ''} · {formatCurrency(offer.proposedContrib)} ·{' '}
                      {req?.passenger?.name || 'Passenger'}
                    </span>
                    <button
                      type="button"
                      disabled={acting === offer.id}
                      onClick={() => handleWithdraw(offer.id)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-200 text-amber-800 text-[11px] font-semibold hover:bg-amber-100 disabled:opacity-50"
                    >
                      Withdraw
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Open requests
            </h2>
            {!loading && !error && (
              <span className="text-[11px] font-medium text-gray-400">
                {requests.length} request{requests.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-32 rounded-3xl bg-white border border-gray-100 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="bg-white rounded-3xl border border-red-100 p-8 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
              >
                Try again
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
              <div className="text-4xl mb-2">🙋</div>
              <h3 className="text-sm font-bold text-gray-900">No open ride requests</h3>
              <p className="text-xs text-gray-500 mt-1">
                When a passenger posts a request in your community, it will appear here.
              </p>
              <Link
                to="/commutes/new"
                className="inline-block mt-4 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
              >
                Publish a commute instead
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((request) => (
                <RideRequestCard
                  key={request.id}
                  request={request}
                  myOffer={offersByRequest[request.id]}
                  onOffer={handleOffer}
                />
              ))}
            </div>
          )}
        </section>

        {/* Available commutes hint (kept minimal; offers do not require a linked commute) */}
        {commutes.length > 0 && (
          <p className="text-[11px] text-gray-400">
            You have {commutes.length} scheduled commute{commutes.length === 1 ? '' : 's'} passengers can also book from{' '}
            <Link to="/discover" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Find rides
            </Link>
            .
          </p>
        )}
      </main>
    </div>
  );
}
