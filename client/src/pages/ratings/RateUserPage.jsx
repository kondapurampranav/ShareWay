// client/src/pages/ratings/RateUserPage.jsx
// Post-ride rating & review form for a completed booking.

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StarRating from '../../components/common/StarRating';
import Badge from '../../components/common/Badge';
import InputField from '../../components/forms/InputField';
import FormError from '../../components/forms/FormError';
import * as bookingService from '../../services/bookingService';
import * as ratingService from '../../services/ratingService';
import { BOOKING_STATUS } from '../../utils/constants';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function RateUserPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [score, setScore] = useState(5);
  const [review, setReview] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setLoading(true);
    bookingService
      .getById(bookingId)
      .then((res) => setBooking(res.data?.data || null))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load booking.')))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (score < 1 || score > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }

    try {
      setSubmitting(true);
      await ratingService.create({
        bookingId,
        score,
        review: review.trim() || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit rating.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-2xl">
        <LoadingSpinner label="Loading trip details..." />
      </AppLayout>
    );
  }

  if (!booking) {
    return (
      <AppLayout maxWidth="max-w-2xl">
        <FormError message={error || 'Booking not found.'} />
        <div className="mt-4">
          <Link to="/bookings" className="text-sm font-semibold text-indigo-600 hover:underline">
            ← Back to My Bookings
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isDriver = user?.id === booking.driverId;
  const counterpart = isDriver ? booking.passenger : booking.commute?.driver;
  const counterpartId = isDriver ? booking.passengerId : booking.driverId;
  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;

  return (
    <AppLayout maxWidth="max-w-2xl">
      <div className="space-y-6">
        <Link
          to={`/bookings/${bookingId}`}
          className="inline-block text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
        >
          ← Back to Booking
        </Link>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge status={booking.status} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Rate Your {isDriver ? 'Passenger' : 'Driver'}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {booking.commute?.origin} → {booking.commute?.destination}
              {booking.commute?.departureTime && (
                <> · {formatDateTime(booking.commute.departureTime)}</>
              )}
            </p>
          </div>

          {counterpart && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-base flex items-center justify-center">
                {counterpart.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <div className="text-sm font-bold text-gray-900">{counterpart.name}</div>
                <div className="text-xs text-gray-500">
                  {isDriver ? 'Passenger' : 'Driver'} on this trip
                </div>
              </div>
            </div>
          )}

          <FormError message={error} />

          {submitted ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="text-3xl" aria-hidden="true">🌟</div>
              <h2 className="text-lg font-bold text-emerald-950">Thank you for your feedback!</h2>
              <p className="text-xs text-emerald-800">
                Your rating helps keep the ShareWay community trustworthy and reliable.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {counterpartId && (
                  <Link
                    to={`/users/${counterpartId}`}
                    className="px-4 py-2 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
                  >
                    View Profile & Ratings
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/bookings')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                >
                  Back to Bookings
                </button>
              </div>
            </div>
          ) : !isCompleted ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              Ratings can only be submitted once a booking is marked as{' '}
              <span className="font-semibold">COMPLETED</span>.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <StarRating
                label="Your Rating"
                value={score}
                onChange={setScore}
                size="lg"
              />

              <InputField
                label="Review (Optional)"
                name="review"
                multiline
                rows={4}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Share punctuality, communication, or ride comfort..."
              />

              <div className="flex items-center justify-end gap-3">
                <Link
                  to={`/bookings/${bookingId}`}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Rating'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
