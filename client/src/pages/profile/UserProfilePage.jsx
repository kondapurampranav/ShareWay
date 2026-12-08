// client/src/pages/profile/UserProfilePage.jsx
// Public community member profile showing trust badge and received ratings/reviews.

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import StarRating from '../../components/common/StarRating';
import FormError from '../../components/forms/FormError';
import * as authService from '../../services/authService';
import * as ratingService from '../../services/ratingService';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function UserProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [ratingsData, setRatingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      authService.getUserById(id),
      ratingService.getUserRatings(id).catch(() => null),
    ])
      .then(([userRes, ratRes]) => {
        setProfile(userRes.data?.data || null);
        setRatingsData(ratRes?.data?.data || null);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load user profile.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-3xl">
        <LoadingSpinner label="Loading member profile..." />
      </AppLayout>
    );
  }

  if (!profile) {
    return (
      <AppLayout maxWidth="max-w-3xl">
        <FormError message={error || 'User not found.'} />
      </AppLayout>
    );
  }

  const ratings = ratingsData?.ratings || profile.ratingsReceived || [];
  const averageRating = ratingsData?.averageScore ?? profile.averageRating ?? 0;
  const ratingCount = ratingsData?.totalRatings ?? profile.ratingCount ?? ratings.length;
  const isSelf = currentUser?.id === profile.id;

  return (
    <AppLayout maxWidth="max-w-3xl">
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 font-bold text-2xl flex items-center justify-center shrink-0">
              {profile.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900">{profile.name}</h1>
                {profile.role && <Badge status={profile.role} />}
              </div>
              <p className="text-xs text-gray-500">
                Member since {formatDate(profile.createdAt)}
              </p>
              <StarRating
                readOnly
                size="md"
                value={averageRating || 0}
                showValue
                count={ratingCount}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isSelf ? (
              <Link
                to="/profile/edit"
                className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
              >
                Edit Profile
              </Link>
            ) : (
              <Link
                to={`/report/${profile.id}`}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
              >
                🛡️ Report User
              </Link>
            )}
          </div>
        </div>

        {/* Reviews list */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-base font-bold text-gray-900">
              Community Reviews ({ratingCount})
            </h2>
          </div>

          {ratings.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {ratings.map((r) => (
                <div key={r.id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs flex items-center justify-center">
                        {r.rater?.name?.charAt(0)?.toUpperCase() || 'M'}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-gray-900">
                          {r.rater?.name || 'Community Member'}
                        </div>
                        <div className="text-[11px] text-gray-400">{formatDate(r.createdAt)}</div>
                      </div>
                    </div>
                    <StarRating readOnly size="sm" value={r.score} />
                  </div>
                  {r.review && <p className="text-sm text-gray-700 pl-10">{r.review}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-gray-400">
              No reviews received yet.
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
