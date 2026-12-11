// client/src/App.jsx
// Root component — React Router setup with route guards.

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import LoadingSpinner from './components/common/LoadingSpinner';
import { ROLES, MEMBERSHIP_STATUS } from './utils/constants';

// ── Member 1 ──────────────────────────────────────────────────────────────────
import LoginPage           from './pages/auth/LoginPage';
import RegisterPage        from './pages/auth/RegisterPage';
import PendingApprovalPage from './pages/auth/PendingApprovalPage';
import ProfilePage         from './pages/profile/ProfilePage';
import EditProfilePage     from './pages/profile/EditProfilePage';
import CommunityPage       from './pages/profile/CommunityPage';
import UserProfilePage     from './pages/profile/UserProfilePage';

// ── Member 2 ──────────────────────────────────────────────────────────────────
import MyCommutesPage        from './pages/commutes/MyCommutesPage';
import CreateCommutePage     from './pages/commutes/CreateCommutePage';
import EditCommutePage       from './pages/commutes/EditCommutePage';
import CommuteDetailPage     from './pages/commutes/CommuteDetailPage';
import RecurringSchedulePage from './pages/commutes/RecurringSchedulePage';

// ── Member 3 ──────────────────────────────────────────────────────────────────
import MyRideRequestsPage    from './pages/ride-requests/MyRideRequestsPage';
import CreateRideRequestPage from './pages/ride-requests/CreateRideRequestPage';
import RideRequestDetailPage from './pages/ride-requests/RideRequestDetailPage';
import DiscoverCommutesPage  from './pages/ride-requests/DiscoverCommutesPage';
import MyBookingsPage        from './pages/bookings/MyBookingsPage';
import BookingDetailPage     from './pages/bookings/BookingDetailPage';
import NegotiationPage       from './pages/bookings/NegotiationPage';

// ── Member 4 ──────────────────────────────────────────────────────────────────
import NotificationsPage  from './pages/notifications/NotificationsPage';
import RateUserPage       from './pages/ratings/RateUserPage';
import ReportUserPage     from './pages/reports/ReportUserPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminMembersPage   from './pages/admin/AdminMembersPage';
import AdminReportsPage   from './pages/admin/AdminReportsPage';
import AdminCommutesPage  from './pages/admin/AdminCommutesPage';

function ProtectedRoute({ children, allowPending = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading ShareWay..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isAdmin =
    user.role === ROLES.PLATFORM_ADMIN || user.role === ROLES.COMMUNITY_ADMIN;
  const memberships = user.memberships || [];
  const hasApproved = memberships.some((m) => m.status === MEMBERSHIP_STATUS.APPROVED);
  const onlyPending =
    memberships.length > 0 &&
    !hasApproved &&
    memberships.every((m) => m.status === MEMBERSHIP_STATUS.PENDING);

  if (!allowPending && !isAdmin && onlyPending) {
    return <Navigate to="/pending" replace />;
  }

  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying permissions..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isAdmin =
    user.role === ROLES.PLATFORM_ADMIN || user.role === ROLES.COMMUNITY_ADMIN;
  if (!isAdmin) {
    return <Navigate to="/discover" replace />;
  }

  return children;
}

// Sends an authenticated user to the right landing page based on role/status.
function HomeRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === ROLES.PLATFORM_ADMIN || user.role === ROLES.COMMUNITY_ADMIN) {
    return <Navigate to="/admin" replace />;
  }

  const primaryMembership = user.memberships?.[0];
  if (primaryMembership && primaryMembership.status === MEMBERSHIP_STATUS.PENDING) {
    return <Navigate to="/pending" replace />;
  }

  return <Navigate to="/discover" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          {/* Public */}
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/pending"
            element={
              <ProtectedRoute allowPending>
                <PendingApprovalPage />
              </ProtectedRoute>
            }
          />

          {/* Member 1 */}
          <Route path="/profile"       element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/profile/edit"  element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
          <Route path="/community"     element={<ProtectedRoute allowPending><CommunityPage /></ProtectedRoute>} />
          <Route path="/users/:id"     element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />

          {/* Member 2 */}
          <Route path="/commutes"              element={<ProtectedRoute><MyCommutesPage /></ProtectedRoute>} />
          <Route path="/commutes/new"          element={<ProtectedRoute><CreateCommutePage /></ProtectedRoute>} />
          <Route path="/commutes/:id"          element={<ProtectedRoute><CommuteDetailPage /></ProtectedRoute>} />
          <Route path="/commutes/:id/edit"     element={<ProtectedRoute><EditCommutePage /></ProtectedRoute>} />
          <Route path="/recurring"             element={<ProtectedRoute><RecurringSchedulePage /></ProtectedRoute>} />

          {/* Member 3 */}
          <Route path="/discover"               element={<ProtectedRoute><DiscoverCommutesPage /></ProtectedRoute>} />
          <Route path="/ride-requests"          element={<ProtectedRoute><MyRideRequestsPage /></ProtectedRoute>} />
          <Route path="/ride-requests/new"      element={<ProtectedRoute><CreateRideRequestPage /></ProtectedRoute>} />
          <Route path="/ride-requests/:id"      element={<ProtectedRoute><RideRequestDetailPage /></ProtectedRoute>} />
          <Route path="/bookings"               element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
          <Route path="/bookings/:id"           element={<ProtectedRoute><BookingDetailPage /></ProtectedRoute>} />
          <Route path="/bookings/:id/negotiate" element={<ProtectedRoute><NegotiationPage /></ProtectedRoute>} />

          {/* Member 4 */}
          <Route path="/notifications"          element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/rate/:bookingId"        element={<ProtectedRoute><RateUserPage /></ProtectedRoute>} />
          <Route path="/report/:userId"         element={<ProtectedRoute><ReportUserPage /></ProtectedRoute>} />
          <Route path="/admin"                  element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
          <Route path="/admin/members"          element={<AdminRoute><AdminMembersPage /></AdminRoute>} />
          <Route path="/admin/reports"          element={<AdminRoute><AdminReportsPage /></AdminRoute>} />
          <Route path="/admin/commutes"         element={<AdminRoute><AdminCommutesPage /></AdminRoute>} />

          {/* Default & Fallback */}
          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<Navigate to="/discover" replace />} />
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  );
}
